import { and, arrayContains, arrayOverlaps, asc, count, desc, eq, getTableColumns, gt, gte, ilike, inArray, isNotNull, lte, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "../../db";
import { authorAliases, authors, institutions, papers } from "../../db/schema";
import { searchable } from "../people";
import { withheld } from "../store";
import { PAGE_SIZE, TRENDING, type Catalog, type Listed, type ListQuery, type Stats } from "./types";

const cols = { data: papers.data, stars: papers.starCount, comments: papers.commentCount };
const listed = (r: { data: Listed | object; stars: number; comments: number }) => withheld({ ...r.data, stars: r.stars, comments: r.comments } as Listed);
const like = (q: string) => `%${searchable(q).trim().replace(/[\\%_]/g, "\\$&")}%`;

const activity = sql`(select sum(exp(-extract(epoch from now() - a.at) / 86400 / ${TRENDING.decayDays}::float)) from (
  select user_id, max(created_at) as at from (
    select user_id, created_at from stars where paper_id = ${papers}.id
    union all select user_id, created_at from comments where paper_id = ${papers}.id and deleted_at is null and hidden_at is null
  ) e where created_at > now() - make_interval(days => ${TRENDING.windowDays}::int) group by user_id) a)`;

export function postgresCatalog(db: Db): Catalog {
  const cache = new Map<boolean, { at: number; stats: Stats }>();
  const about = eq(papers.aboutHomeopathy, true);

  const list = async (q: ListQuery) => {
    const query = q.q?.trim() ? sql`websearch_to_tsquery('english', ${searchable(q.q)})` : null;
    const where: (SQL | undefined)[] = [
      q.topic ? arrayContains(papers.topics, [q.topic]) : undefined,
      q.study ? eq(papers.studyType, q.study) : undefined,
      q.about ? about : undefined,
      q.author ? arrayContains(papers.authorIds, [q.author]) : undefined,
      q.institution ? arrayContains(papers.institutionIds, [q.institution]) : undefined,
      q.outcome ? eq(papers.reportedResult, q.outcome) : undefined,
      q.from ? gte(papers.publishedAt, `${q.from}-01-01`) : undefined,
      q.to ? lte(papers.publishedAt, `${q.to}-12-31`) : undefined,
      q.openAccess ? eq(papers.isOpenAccess, true) : undefined,
      q.sort === "starred" ? gt(papers.starCount, 0) : undefined,
      q.sort === "trending" ? sql`${activity} is not null` : undefined,
      query ? sql`${papers.search} @@ ${query}` : undefined,
    ];
    if (q.follows) {
      const any = [
        q.follows.author.length ? arrayOverlaps(papers.authorIds, q.follows.author) : undefined,
        q.follows.institution.length ? arrayOverlaps(papers.institutionIds, q.follows.institution) : undefined,
        q.follows.topic.length ? and(arrayOverlaps(papers.topics, q.follows.topic), about) : undefined, // a topic page leaves out passing mentions too
      ].filter((x) => x !== undefined);
      if (!any.length) return { items: [], total: 0 };
      where.push(or(...any));
    }
    const lead = q.sort === "trending" ? desc(activity) : q.sort === "cited" ? desc(papers.citedBy) : q.sort === "starred" ? desc(papers.starCount)
      : q.sort === "relevance" && query ? desc(sql`ts_rank(${papers.search}, ${query})`) : null;
    const size = q.pageSize ?? PAGE_SIZE;
    const [rows, [{ n }]] = await Promise.all([
      db.select(cols).from(papers).where(and(...where)).orderBy(...(lead ? [lead] : []), desc(papers.publishedAt), asc(papers.id)).limit(size).offset(((q.page ?? 1) - 1) * size),
      db.select({ n: count() }).from(papers).where(and(...where)),
    ]);
    return { items: rows.map(listed), total: n };
  };

  const many = async (ids: string[]) => {
    if (!ids.length) return [];
    const byId = new Map((await db.select(cols).from(papers).where(inArray(papers.id, ids))).map((r) => [r.data.id, listed(r)]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  };

  return {
    list, many,
    get: async (id) => (await many([id]))[0] ?? null,
    related: async (p, n) => {
      const mine = p.authors.map((a) => a.id);
      if (!p.topics.length && !mine.length) return [];
      const overlap = (col: typeof papers.topics | typeof papers.authorIds, ids: string[]) =>
        ids.length ? sql`cardinality(array(select unnest(${col}) intersect select unnest(${sql.param(ids)}::text[])))` : sql`0`;
      const score = sql`${overlap(papers.topics, p.topics)} * 2 + ${overlap(papers.authorIds, mine)} * 3 + case when ${papers.studyType} = ${p.studyType} then 0.5 else 0 end`;
      const rows = await db.select(cols).from(papers).where(and(
        sql`${papers.id} <> ${p.id}`,
        or(p.topics.length ? arrayOverlaps(papers.topics, p.topics) : undefined, mine.length ? arrayOverlaps(papers.authorIds, mine) : undefined),
      )).orderBy(desc(papers.aboutHomeopathy), desc(score), desc(papers.publishedAt)).limit(n);
      return rows.map(listed);
    },
    author: async (id) => (await db.select(getTableColumns(authors)).from(authors).leftJoin(authorAliases, eq(authorAliases.authorId, authors.id)).where(or(eq(authors.id, id), eq(authorAliases.id, id))).limit(1))[0] ?? null,
    institution: async (id) => (await db.select().from(institutions).where(eq(institutions.id, id)))[0] ?? null,
    authors: (o) => db.select().from(authors).where(and(
      o.q?.trim() ? ilike(authors.search, like(o.q)) : undefined, o.ids ? inArray(authors.id, o.ids) : undefined,
      o.institution ? arrayContains(authors.institutionIds, [o.institution]) : undefined,
    )).orderBy(desc(authors.paperCount), asc(authors.name)).limit(o.limit),
    institutions: (o) => db.select().from(institutions).where(and(
      o.q?.trim() ? ilike(institutions.search, like(o.q)) : undefined, o.ids ? inArray(institutions.id, o.ids) : undefined,
    )).orderBy(desc(institutions.paperCount), asc(institutions.name)).limit(o.limit),
    stats: async (all = false) => {
      const cached = cache.get(all), only = all ? undefined : about;
      if (cached && Date.now() - cached.at < 300_000) return cached.stats;
      const [[p], [a], [i], topics, types, outcomes] = await Promise.all([
        db.select({ n: count(), about: sql<number>`(count(*) filter (where ${about}))::int`, newest: sql<string | null>`max(${papers.publishedAt})::text` }).from(papers),
        db.select({ n: count() }).from(authors), db.select({ n: count() }).from(institutions),
        db.execute<{ k: string; n: number }>(sql`select t as k, count(*)::int as n from ${papers}, unnest(${papers.topics}) t where ${only ?? sql`true`} group by t`),
        db.select({ k: papers.studyType, n: count() }).from(papers).where(only).groupBy(papers.studyType),
        db.select({ k: sql<string>`${papers.reportedResult}`, n: count() }).from(papers).where(and(isNotNull(papers.reportedResult), only)).groupBy(papers.reportedResult),
      ]);
      const rec = (rows: { k: string; n: number }[]) => Object.fromEntries(rows.map((r) => [r.k, r.n]));
      const stats = { papers: all ? p.n : p.about, mentions: p.n - p.about, newest: p.newest, authors: a.n, institutions: i.n, topics: rec(topics.rows), studyTypes: rec(types), outcomes: rec(outcomes) };
      cache.set(all, { at: Date.now(), stats });
      return stats;
    },
    ids: () => db.select({ id: papers.id, publishedAt: papers.publishedAt }).from(papers).orderBy(desc(papers.publishedAt), asc(papers.id)).limit(45_000),
  };
}
