import { and, arrayContains, arrayOverlaps, asc, count, desc, eq, getTableColumns, gt, gte, inArray, isNotNull, like, lte, or, sql, type SQL } from "drizzle-orm";
import type { Db } from "../../db";
import { authorAliases, authors, institutions, loads, pageAliases, papers } from "../../db/schema";
import { cardOf, type Card } from "../card";
import { CITED, type Reference } from "../cite";
import { citation, CLOSE, identifier, LIFT, loose, plainly, vocabulary, weigh, wordsOf } from "../find";
import { withheld } from "../store";
import { underRetraction } from "../taxonomy";
import { searchable } from "../text";
import type { Paper } from "../types";
import { explain, type Unseen } from "./memory";
import { PAGE_SIZE, POPULAR, TRENDING, type Catalog, type Facets, type ListQuery } from "./types";

// Before the first load after an update a paper has no card yet, so the whole record is read and the card made here.
const cols = { id: papers.id, card: papers.card, data: sql<Paper | null>`case when ${papers.card} is null then ${papers.data} end` };
const read = (r: { card: Card | null; data: Paper | null }): Card => r.card ?? cardOf(withheld(r.data!));

const reference = sql<Reference>`jsonb_build_object(${sql.join(CITED.map((k) => sql`${k}::text, ${papers.data}->${k}::text`), sql`, `)}, 'authors',
  (select coalesce(jsonb_agg(a - array['id', 'orcid', 'institutionIds'] order by i), '[]') from jsonb_array_elements(${papers.data}->'authors') with ordinality x(a, i)))`;

/** Read in a query of its own, so that it is read for the papers of the page and not for every paper that was found. */
const unseen = sql<Unseen>`(select jsonb_build_object('abstract', jsonb_path_query_array(d, '$.abstract[*].text'), 'names', jsonb_path_query_array(d, '$.authors[*].name'),
  'summary', jsonb_path_query_array(d, '$.summary.findings') || jsonb_path_query_array(d, '$.summary.methods') || jsonb_path_query_array(d, '$.summary.limitations[*]'), 'funding', d->'funding', 'conflicts', d->'conflicts') from (select ${papers.data} as d offset 0) x)`;

const escape = (s: string) => s.replace(/[\\%_]/g, "\\$&");
/** Every word of the query has to begin a word of the name. */
const named = (col: typeof authors.search | typeof institutions.search, q?: string) => (q?.trim() ? and(...(wordsOf(q).length ? wordsOf(q).map((w) => like(col, `% ${escape(w)}%`)) : [sql`false`])) : undefined);

/** Accounts younger than a day are left out of the lists of popular papers, so new ones cannot be made to push a paper up. Suspended ones are too. */
export const settled = sql`u.created_at < now() - make_interval(hours => ${TRENDING.accountHours}::int) and u.suspended_at is null`;
/** Who did what in the last 30 days. */
const recent = sql`(select e.paper_id, e.user_id, max(e.created_at) as at from (
    select paper_id, user_id, created_at from stars union all select paper_id, user_id, created_at from comments where deleted_at is null and hidden_at is null
  ) e join users u on u.id = e.user_id where e.created_at > now() - make_interval(days => ${TRENDING.windowDays}::int) and ${settled} group by 1, 2)`;
const activity = sql`(select sum(exp(-extract(epoch from now() - a.at) / 86400 / ${TRENDING.decayDays}::float)) from ${recent} a where a.paper_id = ${papers}.id)`;

/** Different readers, so that one who writes much does not push a paper up alone. */
const readersWhoWrote = sql`(select count(distinct c.user_id) from comments c join users u on u.id = c.user_id where c.paper_id = ${papers}.id and c.deleted_at is null and c.hidden_at is null and ${settled})`;
/** The same as `shortJournal`. */
const printed = sql`coalesce(${papers.card}->>'journal', ${papers.data}->>'journal')`, journal = sql`coalesce(nullif(regexp_replace(regexp_replace(${printed}, ${"\\s*\\(.*$"}, ''), ${"\\s*[:=]\\s.*$"}, ''), ''), ${printed})`;
const maker = sql`coalesce((${papers.card}->>'company')::boolean, false)`;
const starsThatCount = sql`(select count(*) from stars s join users u on u.id = s.user_id where s.paper_id = ${papers}.id and ${settled})`;

/** The words of a search, where the last one may still be half typed. Quotes, "or" and a minus sign work as in other search engines. */
function wanted(q: string): SQL {
  const s = searchable(plainly(q)).trim(), last = s.match(/(?:^|\s)([\p{L}\p{N}]{2,})$/u)?.[1];
  const whole = sql`websearch_to_tsquery('english', ${s})`;
  if (!last || last === "or" || (s.split('"').length % 2 === 0)) return whole;
  const before = s.slice(0, -last.length).trim(), head = before.replace(/(^|\s)or$/, "").trim(), open = sql`to_tsquery('english', ${`${last}:*`})`;
  // "migraine or homeop" asks for either.
  return head && head === before ? sql`(${whole} || (websearch_to_tsquery('english', ${head}) && ${open}))` : sql`(${whole} || ${open})`;
}
/** Papers with the words, with the number, or by the author and from the year that were typed. */
export function matching(q: string) {
  const query = wanted(q), number = identifier(q), ref = citation(q);
  const byNumber = number ? like(papers.ids, /^(pmc)?\d+$/.test(number) ? `% ${number}%` : `%${escape(number)}%`) : undefined;
  // Someone who types a surname and a year has one paper in mind.
  const cited = ref ? and(gte(papers.publishedAt, `${ref.year}-01-01`), lte(papers.publishedAt, `${ref.year}-12-31`), ...ref.names.map((n) => sql`${papers.authorIds} && array(select ${authors.id} from ${authors} where ${authors.search} || ' ' like ${`% ${n} %`})`)) : undefined;
  return { query, byNumber, cited, any: or(sql`${papers.search} @@ ${query}`, byNumber, cited)! };
}
/** Not retracted, and no other report of the same trial was. Papers loaded before that was known have no mark. */
export const stands = sql`(not ${papers.isRetracted} and ${papers.card}->>'retractedTrial' is null)`;
/** The same as `liftOf`. */
const lifted = (n: SQL) => sql`(${n} * case when ${papers.studyType} = 'rct' and ((${papers.card}->>'alone')::boolean or coalesce(${papers.card}->'caveats', ${papers.card}->'caveat') is not null) then 1 ${sql.join(Object.entries(LIFT).map(([k, by]) => sql`when ${papers.studyType} = ${k} then ${by}::float`), sql` `)} else 1 end)`;

export function postgresCatalog(db: Db): Catalog {
  const about = eq(papers.aboutHomeopathy, true), listed = eq(papers.listed, true), readable = sql`(${papers.card}->>'hasPdf')::boolean`, pictured = sql`coalesce(${papers.card}->>'pictured', ${papers.card}->>'figure') is not null`, whole = sql`(${papers.card}->>'fullText')::boolean`;
  /** The page with this id, or the one it became part of. */
  const at = (kind: "paper" | "institution", col: typeof papers.id | typeof institutions.id, id: string) => or(eq(col, id), eq(col, sql`(select ${pageAliases.targetId} from ${pageAliases} where ${pageAliases.kind} = ${kind} and ${pageAliases.id} = ${id})`));

  /** What each word of the search says about a paper that has it, added up. */
  const closeness = async (q: ListQuery) => {
    const list = loose(q.q!), each = list.map(wanted), had = each.map((w) => sql`${papers.search} @@ ${w}`);
    if (!each.length) return null;
    const { rows: [n] } = await db.execute<Record<string, number>>(sql`select count(*)::int as n, ${sql.join(had.map((h, i) => sql`(count(*) filter (where ${h}))::int as ${sql.raw(`w${i}`)}`), sql`, `)} from ${papers} where ${listed}`);
    const weights = weigh(list, list.map((_, i) => n[`w${i}`]), n.n), telling = each.filter((_, i) => weights[i].tells), any = sql`(${sql.join(telling, sql` || `)})`;
    return {
      sum: sql`(case when ${papers.search} @@ ${any} then ${sql.join(had.map((h, i) => sql`case when ${h} then ${weights[i].weight}::float else 0 end`), sql` + `)} else 0 end)`,
      // Words in the title count a little more than the same words further down.
      place: sql`ts_rank(${papers.search}, ${any})`,
    };
  };

  /** Each filter apart, so that the counts beside one filter can leave that one out. */
  const conditions = async (q: ListQuery) => {
    const near = q.q?.trim() && q.any ? await closeness(q) : null;
    const { query, byNumber, cited, any } = q.q?.trim() ? matching(q.q) : { query: null };
    const follows = q.follows && [
      q.follows.author.length ? arrayOverlaps(papers.authorIds, q.follows.author) : undefined,
      q.follows.institution.length ? arrayOverlaps(papers.institutionIds, q.follows.institution) : undefined,
      q.follows.topic.length ? and(arrayOverlaps(papers.topics, q.follows.topic), about) : undefined, // a topic page leaves out passing mentions too
    ].filter((x) => x !== undefined);
    const parts = {
      topic: q.topic?.length ? arrayOverlaps(papers.topics, q.topic) : undefined,
      study: q.study?.length ? inArray(papers.studyType, q.study) : undefined,
      about: q.about ? or(about, byNumber) : undefined,
      author: q.author ? arrayContains(papers.authorIds, [q.author]) : undefined,
      institution: q.institution ? arrayContains(papers.institutionIds, [q.institution]) : undefined,
      journal: q.journal ? sql`${journal} = ${q.journal}` : undefined,
      company: q.company ? (q.company === "yes" ? maker : sql`not ${maker}`) : undefined,
      with: q.with ? arrayContains(papers.authorIds, [q.with]) : undefined,
      partner: q.partner ? arrayContains(papers.institutionIds, [q.partner]) : undefined,
      by: q.by ? and(arrayContains(papers.authorIds, [q.by]), q.institution ? sql`${papers.data}->'authors' @> ${JSON.stringify([{ id: q.by, institutionIds: [q.institution] }])}::jsonb` : undefined) : undefined,
      outcome: q.outcome ? eq(papers.reportedResult, q.outcome) : undefined,
      openAccess: q.openAccess ? eq(papers.isOpenAccess, true) : undefined,
      pdf: q.pdf ? readable : undefined,
      figures: q.figures ? pictured : undefined,
      fullText: q.fullText ? whole : undefined,
      discussed: q.discussed ? gt(papers.commentCount, 0) : undefined,
      years: and(q.from ? gte(papers.publishedAt, `${q.from}-01-01`) : undefined, q.to ? lte(papers.publishedAt, `${q.to}-12-31`) : undefined),
      stands: q.sound || POPULAR.includes(q.sort) ? stands : undefined,
      sound: q.sound ? sql`(${papers.studyType} <> 'case-report' and coalesce((${papers.card}->>'alone')::boolean, false) = false)` : undefined,
      sort: q.sort === "starred" ? and(gt(papers.starCount, 0), sql`${starsThatCount} > 0`) : q.sort === "discussed" ? and(gt(papers.commentCount, 0), sql`${readersWhoWrote} > 0`) : q.sort === "trending" ? sql`${papers.id} in (select paper_id from ${recent} r)` : undefined,
      words: near ? undefined : any,
      follows: follows && (follows.length ? or(...follows) : sql`false`),
    };
    /** Every filter but one, and one more. Without how close the words come. */
    const others = (but?: keyof typeof parts, plus?: SQL) => and(listed, ...Object.entries(parts).filter(([k]) => k !== but).map(([, v]) => v), plus)!;
    /** The same, and close enough to the best paper that passes these very filters. A better one that they leave out must not hide those that are left. */
    const where = (but?: keyof typeof parts, plus?: SQL) => { const w = others(but, plus); return near ? and(w, sql`${near.sum} > 0 and ${near.sum} >= ${CLOSE} * (select max(${near.sum}) from ${papers} where ${w})`)! : w; };
    // The paper whose number was typed, then those by the author and from the year that were, then papers on homeopathy, then retracted ones and passing mentions. What a study found is never part of this.
    const rank = sql`(case ${byNumber ? sql`when ${byNumber} then 0` : sql``} when not ${stands} or not ${papers.aboutHomeopathy} then 3 ${cited ? sql`when ${cited} then 1` : sql``} else 2 end)`;
    return { where, others, near, last: sql`${rank} = 3`, match: query && [asc(rank), desc(lifted(near ? sql`(${near.sum} + ${near.place})` : sql`ts_rank(${papers.search}, ${query})`))] };
  };

  /** What a list holds and in which order, for its cards and for its references. */
  const ordered = async (q: ListQuery) => {
    const { where, match, last } = await conditions(q), size = q.pageSize ?? PAGE_SIZE, best = q.sort === "relevance" ? match : null;
    const lead = q.sort === "trending" ? [desc(activity)] : q.sort === "cited" ? [desc(papers.citedBy)] : q.sort === "starred" ? [desc(starsThatCount)] : q.sort === "discussed" ? [desc(readersWhoWrote), desc(papers.commentCount)] : best ?? [];
    return { where, last, best, order: [...lead, desc(papers.publishedAt), asc(papers.id)], size, from: ((q.page ?? 1) - 1) * size };
  };

  const cards = async (ids: string[]) => {
    if (!ids.length) return [];
    const byId = new Map((await db.select(cols).from(papers).where(and(listed, inArray(papers.id, ids)))).map((r) => [r.id, read(r)]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  };
  /** Citations of the papers on homeopathy of each author or institution, to join to their list. */
  const citations = sql<number>`coalesce(c.n, 0)::int`;
  const cited = (col: typeof papers.authorIds | typeof papers.institutionIds) => sql`(select x as id, sum(${papers.citedBy}) as n from ${papers}, unnest(${col}) x where ${listed} and ${about} and ${stands} group by x) c`;
  const paged = async <T,>(rows: Promise<T[]>, total: Promise<{ n: number }[]>) => { const [items, [{ n }]] = await Promise.all([rows, total]); return { items, total: n }; };

  return {
    cards,
    full: async (ids) => {
      const byId = new Map((ids.length ? await db.select({ id: papers.id, data: papers.data }).from(papers).where(and(listed, inArray(papers.id, ids))) : []).map((r) => [r.id, withheld(r.data)]));
      return ids.flatMap((id) => byId.get(id) ?? []);
    },
    references: async (of) => {
      if (Array.isArray(of)) {
        const byId = new Map((of.length ? await db.select({ id: papers.id, r: reference }).from(papers).where(and(listed, inArray(papers.id, of))) : []).map((x) => [x.id, x.r]));
        return of.flatMap((id) => byId.get(id) ?? []);
      }
      const { where, order, size, from } = await ordered(of);
      return (await db.select({ r: reference }).from(papers).where(where()).orderBy(...order).limit(size).offset(from)).map((x) => x.r);
    },
    list: async (q) => {
      const { where, order, size, from, best, last } = await ordered(q);
      const [rows, [{ n, low }]] = await Promise.all([
        db.select({ ...cols, unseen: q.q ? unseen : sql<null>`null` }).from(papers).where(where()).orderBy(...order).limit(size).offset(from),
        db.select({ n: count(), low: best ? sql<number>`(count(*) filter (where ${last}))::int` : sql<number>`0` }).from(papers).where(where()),
      ]);
      return { items: rows.map((r) => (r.unseen ? explain(read(r), r.unseen, q.q!) : read(r))), total: n, last: low };
    },
    facets: async (q) => {
      const { others, near } = await conditions(q), all = sql`${papers}`;
      // Each number is that of the list the choice leads to. For the closest papers that list has a best paper of its own, among those with
      // this choice and, where several can be chosen, with the ones chosen already. How close each paper comes is worked out once.
      const each = (kind: keyof Facets, key: SQL, from: SQL, w: SQL, chosen?: SQL) => near
        ? sql`(select ${kind}::text as kind, x.key, count(*)::int as n from (select ${key}::text as key, close.n, greatest(max(close.n) over (partition by ${key}), ${chosen ? sql`max(close.n) filter (where ${chosen}) over ()` : sql`0`}) as best from ${from}, close where close.id = ${papers.id} and ${w}) x where x.n >= ${CLOSE} * x.best group by 2)`
        : sql`(select ${kind}::text as kind, ${key}::text as key, count(*)::int as n from ${from} where ${w} group by 2)`;
      const { rows } = await db.execute<{ kind: keyof Facets; key: string; n: number }>(sql`${near ? sql`with close as materialized (select * from (select ${papers.id}, ${near.sum} as n from ${papers} where ${listed}) c where c.n > 0) ` : sql``}${sql.join([
        each("study", sql`${papers.studyType}`, all, others("study"), q.study?.length ? inArray(papers.studyType, q.study) : undefined),
        each("outcome", sql`${papers.reportedResult}`, all, others("outcome", isNotNull(papers.reportedResult))),
        each("topic", sql`t`, sql`${papers}, unnest(${papers.topics}) t`, others("topic"), q.topic?.length ? inArray(sql`t`, q.topic) : undefined),
        each("institution", sql`i`, sql`${papers}, unnest(${papers.institutionIds}) i`, others("institution")),
        each("journal", journal, all, others("journal")),
        each("company", sql`case when ${maker} then 'yes' else 'no' end`, all, others("company")),
        each("openAccess", sql`'1'`, all, others("openAccess", eq(papers.isOpenAccess, true))),
        each("pdf", sql`'1'`, all, others("pdf", readable)),
        each("figures", sql`'1'`, all, others("figures", pictured)),
        each("fullText", sql`'1'`, all, others("fullText", whole)),
        // This choice adds the mentions to the papers about homeopathy.
        each("mentions", sql`case when ${papers.aboutHomeopathy} then '0' else '1' end`, all, others("about"), sql`true`),
      ], sql` union all `)}`);
      const of = (kind: keyof Facets) => Object.fromEntries(rows.filter((r) => r.kind === kind).map((r) => [r.key, r.n]));
      const most = (kind: keyof Facets) => rows.filter((r) => r.kind === kind).sort((a, b) => b.n - a.n || a.key.localeCompare(b.key)).slice(0, 40), places = most("institution"), made = of("company");
      const names = new Map(places.length ? (await db.select({ id: institutions.id, name: institutions.name }).from(institutions).where(inArray(institutions.id, places.map((p) => p.key)))).map((i) => [i.id, i.name]) : []);
      return { study: of("study"), outcome: of("outcome"), topic: of("topic"), openAccess: of("openAccess")["1"] ?? 0, pdf: of("pdf")["1"] ?? 0, figures: of("figures")["1"] ?? 0, fullText: of("fullText")["1"] ?? 0, mentions: of("mentions")["1"] ?? 0, institution: places.map((p) => ({ id: p.key, name: names.get(p.key) ?? p.key, n: p.n })), journal: most("journal").map((j) => ({ id: j.key, name: j.key, n: j.n })), company: { yes: made.yes ?? 0, no: made.no ?? 0 } };
    },
    discussed: async (q) => (await db.select({ n: count() }).from(papers).where((await conditions(q)).where("discussed", gt(papers.commentCount, 0))))[0].n,
    get: async (id) => { const [r] = await db.select({ data: papers.data }).from(papers).where(and(listed, at("paper", papers.id, id))); return r ? withheld(r.data) : null; },
    related: async (p, n) => {
      // Other work of the same authors is not put forward beside a paper that a retraction touches. What is about the same thing still is.
      const mine = underRetraction(p) ? [] : p.authors.map((a) => a.id);
      if (!p.topics.length && !mine.length) return [];
      const overlap = (col: typeof papers.topics | typeof papers.authorIds, ids: string[]) =>
        ids.length ? sql`cardinality(array(select unnest(${col}) intersect select unnest(${sql.param(ids)}::text[])))` : sql`0`;
      const score = sql`${overlap(papers.topics, p.topics)} * 2 + ${overlap(papers.authorIds, mine)} * 3 + case when ${papers.studyType} = ${p.studyType} then 0.5 else 0 end`;
      const rows = await db.select(cols).from(papers).where(and(
        listed, sql`${papers.id} <> ${p.id}`, stands,
        or(p.topics.length ? arrayOverlaps(papers.topics, p.topics) : undefined, mine.length ? arrayOverlaps(papers.authorIds, mine) : undefined),
      )).orderBy(desc(papers.aboutHomeopathy), desc(score), desc(papers.publishedAt)).limit(n);
      return rows.map(read);
    },
    author: async (id) => (await db.select(getTableColumns(authors)).from(authors).leftJoin(authorAliases, eq(authorAliases.authorId, authors.id)).where(or(eq(authors.id, id), eq(authorAliases.id, id))).limit(1))[0] ?? null,
    institution: async (id) => (await db.select().from(institutions).where(at("institution", institutions.id, id)))[0] ?? null,
    authors: (o) => {
      const where = and(named(authors.search, o.q), o.ids ? inArray(authors.id, o.ids) : undefined, o.institution ? arrayContains(authors.institutionIds, [o.institution]) : undefined, o.topic ? arrayContains(authors.topics, [o.topic]) : undefined);
      if (o.sort === "cited") return paged(db.select({ ...getTableColumns(authors), citations }).from(authors).leftJoin(cited(papers.authorIds), sql`c.id = ${authors.id}`).where(where).orderBy(desc(citations), desc(authors.paperCount), asc(authors.name), asc(authors.id)).limit(o.limit).offset(o.offset ?? 0), db.select({ n: count() }).from(authors).where(where));
      const order = o.sort === "name" ? [] : [...(o.sort === "recent" ? [desc(authors.recentCount)] : []), desc(authors.paperCount)];
      return paged(db.select().from(authors).where(where).orderBy(...order, asc(authors.name), asc(authors.id)).limit(o.limit).offset(o.offset ?? 0), db.select({ n: count() }).from(authors).where(where));
    },
    institutions: (o) => {
      const where = and(named(institutions.search, o.q), o.ids ? inArray(institutions.id, o.ids) : undefined, o.country ? eq(institutions.country, o.country) : undefined);
      if (o.sort === "cited") return paged(db.select({ ...getTableColumns(institutions), citations }).from(institutions).leftJoin(cited(papers.institutionIds), sql`c.id = ${institutions.id}`).where(where).orderBy(desc(citations), desc(institutions.paperCount), asc(institutions.name), asc(institutions.id)).limit(o.limit).offset(o.offset ?? 0), db.select({ n: count() }).from(institutions).where(where));
      return paged(db.select().from(institutions).where(where).orderBy(...(o.sort === "name" ? [] : [desc(institutions.paperCount)]), asc(institutions.name), asc(institutions.id)).limit(o.limit).offset(o.offset ?? 0), db.select({ n: count() }).from(institutions).where(where));
    },
    authorsAt: async (id, limit) => (await db.execute<{ id: string; name: string; n: number }>(sql`
      select a.id, a.name, count(distinct p.id)::int as n from ${papers} p, jsonb_array_elements(p.data->'authors') x join ${authors} a on a.id = x->>'id'
      where p.listed and p.institution_ids @> array[${id}]::text[] and x->'institutionIds' ? ${id} group by a.id, a.name order by 3 desc, a.name, a.id limit ${limit}`)).rows,
    journals: async () => (await db.execute<{ name: string; n: number }>(sql`select ${journal} as name, count(*)::int as n from ${papers} where ${listed} group by 1`)).rows.sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)),
    countries: async () => (await db.select({ name: institutions.country, n: count() }).from(institutions).where(isNotNull(institutions.country)).groupBy(institutions.country)).map((c) => ({ name: c.name!, n: c.n })).sort((a, b) => a.name.localeCompare(b.name)),
    years: async (q) => {
      const year = sql<string>`extract(year from ${papers.publishedAt})::text`, { where } = await conditions(q);
      return Object.fromEntries((await db.select({ year, n: count() }).from(papers).where(where("years")).groupBy(sql`1`).orderBy(sql`1`)).map((r) => [r.year, r.n]));
    },
    counts: async (kind, id) => {
      const mine = and(listed, arrayContains(kind === "author" ? papers.authorIds : papers.institutionIds, [id]));
      const many = (which: SQL) => sql<number>`(count(*) filter (where ${which}))::int`;
      const rows = await db.select({ study: papers.studyType, n: count(), retracted: many(sql`${papers.isRetracted}`), trials: many(sql`not ${papers.isRetracted} and not ${stands}`), notices: many(sql`${papers.card}->>'notice' is not null`), citations: sql<number>`coalesce(sum(${papers.citedBy}) filter (where ${about} and ${stands}), 0)::int` }).from(papers).where(mine).groupBy(papers.studyType);
      const sum = (k: "retracted" | "trials" | "notices" | "citations") => rows.reduce((n, r) => n + r[k], 0);
      return { retracted: sum("retracted"), trials: sum("trials"), notices: sum("notices"), citations: sum("citations"), study: Object.fromEntries(rows.map((r) => [r.study, r.n])) };
    },
    partners: async (kind, id, limit) => {
      const [col, table] = kind === "author" ? [papers.authorIds, authors] as const : [papers.institutionIds, institutions] as const;
      return (await db.execute<{ id: string; name: string; shared: number }>(sql`select t.id, t.name, count(*)::int as shared from ${papers}, unnest(${col}) x join ${table} t on t.id = x where ${listed} and ${arrayContains(col, [id])} and x <> ${id} group by t.id, t.name order by 3 desc, t.name limit ${limit}`)).rows;
    },
    stats: async () => {
      const [[p], [a], [i], topics, [last]] = await Promise.all([
        db.select({ n: count(), about: sql<number>`(count(*) filter (where ${about}))::int`, newest: sql<string | null>`max(${papers.publishedAt})::text`, unchecked: sql<number>`(count(*) filter (where ${papers.data}->>'summary' is not null and ${papers.data}->'summary'->>'check' is null))::int` }).from(papers).where(listed),
        db.select({ n: count() }).from(authors), db.select({ n: count() }).from(institutions),
        db.execute<{ k: string; n: number }>(sql`select t as k, count(*)::int as n from ${papers}, unnest(${papers.topics}) t where ${listed} and ${about} group by t`),
        db.select({ sources: loads.sources }).from(loads).orderBy(desc(loads.id)).limit(1).catch(() => []), // a database from before that column
      ]);
      return { about: p.about, mentions: p.n - p.about, newest: p.newest, authors: a.n, institutions: i.n, topics: Object.fromEntries(topics.rows.map((r) => [r.k, r.n])), unchecked: p.unchecked, sources: last?.sources ?? null };
    },
    vocabulary: async () => {
      const [t, a, i] = await Promise.all([db.select({ s: sql<string>`${papers.data}->>'title'`, abstract: sql<Paper["abstract"]>`${papers.data}->'abstract'` }).from(papers).where(listed), db.select({ s: authors.name }).from(authors), db.select({ s: institutions.name }).from(institutions)]);
      return vocabulary([...t, ...a, ...i].map((r) => r.s), t.map((p) => p.abstract.map((s) => s.text).join(" ")));
    },
    ready: async () => { await db.execute(sql`select 1`); },
    ids: () => db.select({ id: papers.id, publishedAt: papers.publishedAt }).from(papers).where(listed).orderBy(desc(papers.publishedAt), asc(papers.id)).limit(45_000),
  };
}
