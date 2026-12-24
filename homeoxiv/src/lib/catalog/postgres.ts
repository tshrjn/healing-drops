import { and, arrayContains, arrayOverlaps, asc, count, desc, eq, gt, gte, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "../../db";
import { authors, institutions, papers } from "../../db/schema";
import { searchable } from "../people";
import { HOT, PAGE_SIZE, type Catalog, type Listed, type ListQuery, type Stats } from "./types";

const cols = { data: papers.data, votes: papers.voteCount, comments: papers.commentCount };
const listed = (r: { data: Listed | object; votes: number; comments: number }) => ({ ...r.data, votes: r.votes, comments: r.comments }) as Listed;
const like = (q: string) => `%${searchable(q).trim().replace(/[\\%_]/g, "\\$&")}%`;

const hot = sql`ln(1 + ${papers.voteCount} * ${HOT.vote}::float + ${papers.commentCount} * ${HOT.comment}::float + ${papers.viewCount} * ${HOT.view}::float)
  + ${HOT.cited}::float * ln(1 + ${papers.citedBy}) - (current_date - ${papers.publishedAt}) / ${HOT.ageDays}::float`;

export function postgresCatalog(db: Db): Catalog {
  let cached: { at: number; stats: Stats } | null = null;

  const list = async (q: ListQuery) => {
    const query = q.q?.trim() ? sql`websearch_to_tsquery('english', ${searchable(q.q)})` : null;
    const where: (SQL | undefined)[] = [
      q.topic ? arrayContains(papers.topics, [q.topic]) : undefined,
      q.study ? eq(papers.studyType, q.study) : undefined,
      q.author ? arrayContains(papers.authorIds, [q.author]) : undefined,
      q.institution ? arrayContains(papers.institutionIds, [q.institution]) : undefined,
      q.from ? gte(papers.publishedAt, q.from) : undefined,
      q.openAccess ? eq(papers.isOpenAccess, true) : undefined,
      q.sort === "liked" ? gt(papers.voteCount, 0) : undefined,
      query ? sql`${papers.search} @@ ${query}` : undefined,
    ];
    if (q.follows) {
      const any = [
        q.follows.author.length ? arrayOverlaps(papers.authorIds, q.follows.author) : undefined,
        q.follows.institution.length ? arrayOverlaps(papers.institutionIds, q.follows.institution) : undefined,
        q.follows.topic.length ? arrayOverlaps(papers.topics, q.follows.topic) : undefined,
      ].filter((x) => x !== undefined);
      if (!any.length) return { items: [], total: 0 };
      where.push(or(...any));
    }
    const lead = q.sort === "hot" ? desc(hot) : q.sort === "cited" ? desc(papers.citedBy) : q.sort === "liked" ? desc(papers.voteCount)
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
      )).orderBy(desc(score), desc(papers.publishedAt)).limit(n);
      return rows.map(listed);
    },
    author: async (id) => (await db.select().from(authors).where(eq(authors.id, id)))[0] ?? null,
    institution: async (id) => (await db.select().from(institutions).where(eq(institutions.id, id)))[0] ?? null,
    authors: (o) => db.select().from(authors).where(and(
      o.q?.trim() ? ilike(authors.search, like(o.q)) : undefined, o.ids ? inArray(authors.id, o.ids) : undefined,
      o.institution ? arrayContains(authors.institutionIds, [o.institution]) : undefined,
    )).orderBy(desc(authors.paperCount), asc(authors.name)).limit(o.limit),
    institutions: (o) => db.select().from(institutions).where(and(
      o.q?.trim() ? ilike(institutions.search, like(o.q)) : undefined, o.ids ? inArray(institutions.id, o.ids) : undefined,
    )).orderBy(desc(institutions.paperCount), asc(institutions.name)).limit(o.limit),
    stats: async () => {
      if (cached && Date.now() - cached.at < 300_000) return cached.stats;
      const [[p], [a], [i], topics, types] = await Promise.all([
        db.select({ n: count(), newest: sql<string | null>`max(${papers.publishedAt})::text` }).from(papers),
        db.select({ n: count() }).from(authors), db.select({ n: count() }).from(institutions),
        db.execute<{ k: string; n: number }>(sql`select t as k, count(*)::int as n from ${papers}, unnest(${papers.topics}) t group by t`),
        db.select({ k: papers.studyType, n: count() }).from(papers).groupBy(papers.studyType),
      ]);
      const rec = (rows: { k: string; n: number }[]) => Object.fromEntries(rows.map((r) => [r.k, r.n]));
      cached = { at: Date.now(), stats: { papers: p.n, newest: p.newest, authors: a.n, institutions: i.n, topics: rec(topics.rows), studyTypes: rec(types) } };
      return cached.stats;
    },
  };
}
