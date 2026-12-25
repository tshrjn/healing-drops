import { sql, type SQL } from "drizzle-orm";
import { atomically, type Db } from "../db";
import { loads } from "../db/schema";
import { cardOf } from "./card";
import { acronym } from "./find";
import { matches } from "./follows";
import { directory, idsOf, nameSearch, placeSearch, renamedAuthors, renamedPlaces, resolveAuthors, searchable, type Stored } from "./people";
import { resultOf, TOPIC_BY_ID } from "./taxonomy";
import type { Paper, Sources } from "./types";

/*
 * The database can be far away, so one statement can cost a quarter of a second. Everything here works on whole lists, and the
 * number of statements does not grow with them. A test counts them.
 */
const chunks = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Old id, and the id that stands for it now. */
type Moves = [old: string, now: string][];
const pairs = (m: Moves) => sql`unnest(${sql.param(m.map(([old]) => old))}::text[], ${sql.param(m.map(([, now]) => now))}::text[]) as m(old, now)`;

/** Leaves the old addresses behind, and takes along those that led to them. */
async function leaveAddresses(tx: Tx, m: Moves, table: SQL, target: SQL, kind?: string) {
  const of = kind ? sql`a.kind = ${kind} and` : sql``, k = kind ? sql`kind, ` : sql``;
  await tx.execute(sql`update ${table} a set ${target} = m.now from ${pairs(m)} where ${of} a.${target} = m.old`);
  await tx.execute(sql`insert into ${table} (${k}id, ${target}) select ${kind ? sql`${kind}, ` : sql``}m.old, m.now from ${pairs(m)} on conflict (${k}id) do update set ${target} = excluded.${target}`);
}
/** One follow is left for a reader who followed several pages that are now one. */
const moveFollows = (tx: Tx, kind: "author" | "institution", m: Moves) => tx.execute(sql`
  with gone as (delete from follows f using ${pairs(m)} where f.kind = ${kind} and f.target_id = m.old returning f.user_id, m.now, f.created_at)
  insert into follows (user_id, kind, target_id, created_at) select distinct on (user_id, now) user_id, ${kind}, now, created_at from gone order by user_id, now, created_at on conflict do nothing`);

/** Moves what readers did with one record of a paper to the record that stays. */
async function joinPapers(tx: Tx, m: Moves) {
  await tx.execute(sql`insert into stars (user_id, paper_id, created_at) select s.user_id, m.now, s.created_at from stars s join ${pairs(m)} on s.paper_id = m.old order by s.created_at on conflict do nothing`);
  await tx.execute(sql`update comments c set paper_id = m.now from ${pairs(m)} where c.paper_id = m.old`);
  await tx.execute(sql`update highlights h set paper_id = m.now from ${pairs(m)} where h.paper_id = m.old`);
  await tx.execute(sql`delete from notifications n using ${pairs(m)} where n.paper_id = m.old and n.kind = 'paper' and exists (select 1 from notifications o where o.user_id = n.user_id and o.kind = 'paper' and o.paper_id = m.now)`);
  await tx.execute(sql`update notifications n set paper_id = m.now from ${pairs(m)} where n.paper_id = m.old`);
  await tx.execute(sql`delete from papers p using ${pairs(m)} where p.id = m.old`); // with the stars that are on both
  await tx.execute(sql`update papers p set star_count = (select count(*) from stars s join users u on u.id = s.user_id where s.paper_id = p.id and u.suspended_at is null),
    comment_count = (select count(*) from comments c where c.paper_id = p.id and c.deleted_at is null and c.hidden_at is null) where p.id = any(${sql.param(m.map(([, now]) => now))}::text[])`);
}

/** The columns a load fills, and their types when they arrive as JSON. Stars, comments and the date of the first load are not among them. */
const COLUMNS = {
  data: "jsonb", card: "jsonb", ids: "text", published_at: "date", study_type: "text", about_homeopathy: "boolean", topics: "text[]", author_ids: "text[]",
  institution_ids: "text[]", cited_by: "integer", is_open_access: "boolean", is_retracted: "boolean", reported_result: "text",
};
const filled = [...Object.keys(COLUMNS), "search"];
const names = (from = "") => sql.raw(filled.map((c) => from + c).join(", "));
const rowOf = (p: Paper) => ({
  id: p.id, data: p, card: cardOf(p), ids: idsOf(p), published_at: p.publishedAt, study_type: p.studyType, about_homeopathy: p.aboutHomeopathy, topics: p.topics, author_ids: p.authors.map((a) => a.id),
  institution_ids: p.institutions.map((i) => i.id), cited_by: p.citedBy, is_open_access: p.isOpenAccess, is_retracted: p.isRetracted, reported_result: resultOf(p),
  a: searchable(p.title), b: searchable([...p.authors.map((a) => a.name), ...p.topics.map((t) => TOPIC_BY_ID.get(t)?.name ?? "")].join(" ")),
  c: searchable([p.journal, ...p.institutions.map((i) => `${i.name} ${acronym(i.name)}`), p.doi ?? "", p.id, p.publishedAt.slice(0, 4)].join(" ")), d: searchable([p.summary?.tldr ?? "", ...p.abstract.map((s) => s.text)].join(" ")),
});

/**
 * Makes the site show what the file holds. A paper that has left the file is hidden and not deleted, so its stars and comments
 * come back with it. Losing many at once is more likely a broken file than a decision, so that needs `allowRemovals`.
 */
export async function loadCatalogue(db: Db, input: Paper[], { allowRemovals = false, sources = null }: { allowRemovals?: boolean; sources?: Sources | null } = {}): Promise<{ added: number; total: number; hidden: number; joined: number }> {
  const list = resolveAuthors(input), { authors, institutions } = directory(list);
  return atomically(db, async (tx) => {
    const before = (await tx.execute<Stored & { listed: boolean }>(sql`select id, listed, data->>'publishedAt' as "publishedAt", data->'authors' as authors, data->'institutions' as institutions from papers`)).rows;
    const existing = new Set(before.map((p) => p.id));
    const also: Moves = list.flatMap((p) => (p.also ?? []).map((old): Moves[number] => [old, p.id])), joined = also.filter(([old]) => existing.has(old));
    const kept = new Set([...list.map((p) => p.id), ...also.map(([old]) => old)]);
    const leaving = before.filter((p) => p.listed && !kept.has(p.id)).length;
    if (!allowRemovals && leaving > Math.max(10, existing.size / 50)) throw new Error(`${leaving} of ${existing.size} papers are no longer in the file, so nothing was loaded. If that is right, run it again with --allow-removals.`);

    // The papers travel to a table of this load's own. That is the slow part, and no reader waits for it.
    await tx.execute(sql`create temp table incoming on commit drop as select id, ${names()} from papers limit 0`);
    for (const part of chunks(list, 400)) await tx.execute(sql`
      insert into incoming select id, ${sql.raw(Object.keys(COLUMNS).join(", "))}, setweight(to_tsvector('english', a), 'A') || setweight(to_tsvector('english', b), 'B') || setweight(to_tsvector('english', c), 'C') || setweight(to_tsvector('english', d), 'D')
      from jsonb_to_recordset(${JSON.stringify(part.map(rowOf))}::jsonb) as x(id text, ${sql.raw(Object.entries(COLUMNS).map(([c, type]) => `${c} ${type}`).join(", "))}, a text, b text, c text, d text)`);

    await tx.execute(sql`delete from authors`);
    for (const part of chunks([...authors.values()], 3000)) await tx.execute(sql`
      insert into authors (id, name, orcid, institution_ids, paper_count, search, recent_count, topics) select * from jsonb_to_recordset(${JSON.stringify(part.map((a) => ({ ...a, search: nameSearch(a.name) })))}::jsonb)
      as x(id text, name text, orcid text, "institutionIds" text[], "paperCount" integer, search text, "recentCount" integer, topics text[])`);
    await tx.execute(sql`delete from institutions`);
    for (const part of chunks([...institutions.values()], 3000)) await tx.execute(sql`
      insert into institutions (id, name, country, paper_count, search) select * from jsonb_to_recordset(${JSON.stringify(part.map((i) => ({ ...i, search: placeSearch(i) })))}::jsonb) as x(id text, name text, country text, "paperCount" integer, search text)`);

    // An author's id can change when an ORCID is added or two records are joined, and an institution's when its name is tidied. Old links and follows go along.
    const people: Moves = [...renamedAuthors(before, list)].filter(([old]) => !authors.has(old)), places: Moves = [...renamedPlaces(before, list)];
    if (people.length) { await moveFollows(tx, "author", people); await leaveAddresses(tx, people, sql`author_aliases`, sql`author_id`); }
    if (places.length) { await moveFollows(tx, "institution", places); await leaveAddresses(tx, places, sql`page_aliases`, sql`target_id`, "institution"); }
    if (also.length) await leaveAddresses(tx, also, sql`page_aliases`, sql`target_id`, "paper");
    // An id that is in use again, for example after two people were told apart, leads to its own page.
    await tx.execute(sql`with a as (delete from author_aliases where id in (select id from authors))
      delete from page_aliases where (kind = 'institution' and id in (select id from institutions)) or (kind = 'paper' and id in (select id from incoming))`);

    // From here on, a reader who stars one of these papers or comments on it waits for the end. Only what has changed is touched, in the order that social.ts uses.
    const differs = sql`(${names("p.")}) is distinct from (${names("n.")})`;
    await tx.execute(sql`select count(*) from (select p.id from papers p left join incoming n on n.id = p.id where n.id is null or not p.listed or ${differs} order by p.id for no key update of p) x`);
    if (joined.length) await joinPapers(tx, joined);
    await tx.execute(sql`update papers p set listed = true, ${sql.raw(filled.map((c) => `${c} = n.${c}`).join(", "))} from incoming n where n.id = p.id and (not p.listed or ${differs})`);
    await tx.execute(sql`insert into papers (id, ${names()}) select id, ${names()} from incoming n where not exists (select 1 from papers p where p.id = n.id)`);
    await tx.execute(sql`update papers p set listed = false where p.listed and not exists (select 1 from incoming n where n.id = p.id)`);

    const added = list.filter((p) => ![p.id, ...(p.also ?? [])].some((id) => existing.has(id))).map((p) => p.id);
    // Not on the first load, and not for old papers that have only just been indexed.
    if (existing.size && added.length) await tx.execute(sql`
      insert into notifications (user_id, kind, paper_id)
      select distinct f.user_id, 'paper', p.id from papers p join follows f on ${matches(sql`p`)}
      where p.id = any(${sql.param(added)}::text[]) and p.published_at > current_date - 90`);
    await tx.insert(loads).values({ sources }); // tells the site that what it has cached is out of date
    return { added: added.length, total: list.length, hidden: leaving, joined: joined.length };
  });
}
