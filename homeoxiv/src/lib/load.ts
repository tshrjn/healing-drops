import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { Db } from "../db";
import { authorAliases, authors, institutions, loads, pageAliases, papers } from "../db/schema";
import { cardOf } from "./card";
import { acronym } from "./find";
import { directory, idsOf, nameSearch, placeSearch, renamedAuthors, renamedPlaces, resolveAuthors, searchable } from "./people";
import { resultOf, TOPIC_BY_ID } from "./taxonomy";
import type { Paper } from "./types";

const chunks = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Moves what readers did with one record of a paper to the record that stays, and leaves its address behind. */
async function joinPaper(tx: Tx, old: string, id: string) {
  await tx.execute(sql`insert into stars (user_id, paper_id, created_at) select user_id, ${id}, created_at from stars where paper_id = ${old} on conflict do nothing`);
  await tx.execute(sql`update comments set paper_id = ${id} where paper_id = ${old}`);
  await tx.execute(sql`delete from notifications n where n.paper_id = ${old} and n.kind = 'paper' and exists (select 1 from notifications o where o.user_id = n.user_id and o.kind = 'paper' and o.paper_id = ${id})`);
  await tx.execute(sql`update notifications set paper_id = ${id} where paper_id = ${old}`);
  await tx.delete(papers).where(eq(papers.id, old)); // with the stars that are on both
  await tx.update(papers).set({
    starCount: sql`(select count(*) from stars s where s.paper_id = ${id})`,
    commentCount: sql`(select count(*) from comments c where c.paper_id = ${id} and c.deleted_at is null and c.hidden_at is null)`,
  }).where(eq(papers.id, id));
}

/**
 * Makes the site show what the file holds. A paper that has left the file is hidden and not deleted, so its stars and comments
 * come back with it. Losing many at once is more likely a broken file than a decision, so that needs `allowRemovals`.
 */
export async function loadCatalogue(db: Db, input: Paper[], { allowRemovals = false } = {}): Promise<{ added: number; total: number; hidden: number; joined: number }> {
  const list = resolveAuthors(input);
  return db.transaction(async (tx) => {
    const rows = await tx.select({ data: papers.data, listed: papers.listed }).from(papers), before = rows.map((r) => r.data);
    const existing = new Set(before.map((p) => p.id));
    const joined = list.flatMap((p) => (p.also ?? []).map((old) => [old, p.id] as const));
    const kept = new Set([...list.map((p) => p.id), ...joined.map(([old]) => old)]);
    const leaving = rows.filter((r) => r.listed && !kept.has(r.data.id)).map((r) => r.data.id);
    if (!allowRemovals && leaving.length > Math.max(10, existing.size / 50)) throw new Error(`${leaving.length} of ${existing.size} papers are no longer in the file, so nothing was loaded. If that is right, run it again with --allow-removals.`);
    for (const part of chunks(list, 200)) {
      await tx.insert(papers).values(part.map((p) => {
        const w = (text: string, weight: string) => sql`setweight(to_tsvector('english', ${searchable(text)}), ${sql.raw(`'${weight}'`)})`;
        return {
          id: p.id, data: p, listed: true, card: cardOf(p), ids: idsOf(p), isRetracted: p.isRetracted, publishedAt: p.publishedAt, studyType: p.studyType, aboutHomeopathy: p.aboutHomeopathy, topics: p.topics,
          authorIds: p.authors.map((a) => a.id), institutionIds: p.institutions.map((i) => i.id),
          citedBy: p.citedBy, isOpenAccess: p.isOpenAccess, reportedResult: resultOf(p),
          search: sql`${w(p.title, "A")} || ${w([...p.authors.map((a) => a.name), ...p.topics.map((t) => TOPIC_BY_ID.get(t)?.name ?? "")].join(" "), "B")} || ${w([p.journal, ...p.institutions.map((i) => `${i.name} ${acronym(i.name)}`), p.doi ?? "", p.id].join(" "), "C")} || ${w([p.summary?.tldr ?? "", ...p.abstract.map((s) => s.text)].join(" "), "D")}`,
        };
      })).onConflictDoUpdate({
        target: papers.id,
        set: Object.fromEntries((["data", "listed", "card", "ids", "isRetracted", "publishedAt", "studyType", "aboutHomeopathy", "topics", "authorIds", "institutionIds", "citedBy", "isOpenAccess", "reportedResult", "search"] as const).map((k) => [k, sql.raw(`excluded."${papers[k].name}"`)])),
      });
    }

    for (const [old, id] of joined) {
      if (existing.has(old)) await joinPaper(tx, old, id);
      await tx.update(pageAliases).set({ targetId: id }).where(and(eq(pageAliases.kind, "paper"), eq(pageAliases.targetId, old)));
      await tx.insert(pageAliases).values({ kind: "paper", id: old, targetId: id }).onConflictDoUpdate({ target: [pageAliases.kind, pageAliases.id], set: { targetId: id } });
    }
    await tx.update(papers).set({ listed: false }).where(notInArray(papers.id, list.map((p) => p.id)));

    const { authors: a, institutions: i } = directory(list);
    const moved = [...renamedAuthors(before, list)].filter(([old]) => !a.has(old));
    await tx.delete(authors);
    await tx.delete(institutions);
    for (const part of chunks([...a.values()], 1000)) await tx.insert(authors).values(part.map((e) => ({ ...e, search: nameSearch(e.name) })));
    for (const part of chunks([...i.values()], 1000)) await tx.insert(institutions).values(part.map((e) => ({ ...e, search: placeSearch(e) })));

    // Links and follows made under an author's old id carry over to the new one.
    for (const [old, now] of moved) {
      await tx.execute(sql`insert into follows (user_id, kind, target_id, created_at) select user_id, kind, ${now}, created_at from follows where kind = 'author' and target_id = ${old} on conflict do nothing`);
      await tx.execute(sql`delete from follows where kind = 'author' and target_id = ${old}`);
      await tx.update(authorAliases).set({ authorId: now }).where(eq(authorAliases.authorId, old));
      await tx.insert(authorAliases).values({ id: old, authorId: now }).onConflictDoUpdate({ target: authorAliases.id, set: { authorId: now } });
    }

    // The same for an institution whose name has been tidied or joined with another since.
    for (const [old, now] of renamedPlaces(before, list)) {
      await tx.execute(sql`insert into follows (user_id, kind, target_id, created_at) select user_id, kind, ${now}, created_at from follows where kind = 'institution' and target_id = ${old} on conflict do nothing`);
      await tx.execute(sql`delete from follows where kind = 'institution' and target_id = ${old}`);
      await tx.update(pageAliases).set({ targetId: now }).where(and(eq(pageAliases.kind, "institution"), eq(pageAliases.targetId, old)));
      await tx.insert(pageAliases).values({ kind: "institution", id: old, targetId: now }).onConflictDoUpdate({ target: [pageAliases.kind, pageAliases.id], set: { targetId: now } });
    }
    // An id that is in use again, for example after two people were told apart, leads to its own page.
    await tx.delete(authorAliases).where(inArray(authorAliases.id, tx.select({ id: authors.id }).from(authors)));
    await tx.delete(pageAliases).where(and(eq(pageAliases.kind, "institution"), inArray(pageAliases.id, tx.select({ id: institutions.id }).from(institutions))));
    await tx.delete(pageAliases).where(and(eq(pageAliases.kind, "paper"), inArray(pageAliases.id, tx.select({ id: papers.id }).from(papers))));

    const added = list.filter((p) => ![p.id, ...(p.also ?? [])].some((id) => existing.has(id))).map((p) => p.id);
    // Not on the first load, and not for old papers that have only just been indexed.
    if (existing.size && added.length) {
      await tx.execute(sql`
        insert into notifications (user_id, kind, paper_id)
        select distinct f.user_id, 'paper', p.id from papers p
        join follows f on (f.kind = 'author' and f.target_id = any(p.author_ids)) or (f.kind = 'institution' and f.target_id = any(p.institution_ids))
        where p.id in ${added} and p.published_at > current_date - 90`);
    }
    await tx.insert(loads).values({}); // tells the site that what it has cached is out of date
    return { added: added.length, total: list.length, hidden: leaving.length, joined: joined.filter(([old]) => existing.has(old)).length };
  });
}
