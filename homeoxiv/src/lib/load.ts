import { eq, sql } from "drizzle-orm";
import type { Db } from "../db";
import { authorAliases, authors, institutions, loads, papers } from "../db/schema";
import { cardOf } from "./card";
import { acronym } from "./find";
import { institution } from "./institutions";
import { directory, idsOf, nameSearch, placeSearch, renamedAuthors, resolveAuthors, searchable } from "./people";
import { resultOf, TOPIC_BY_ID } from "./taxonomy";
import type { Paper } from "./types";

const chunks = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** Upserts the catalogue. Papers are never deleted, so stars and comments always survive a refresh. */
export async function loadCatalogue(db: Db, input: Paper[]): Promise<{ added: number; total: number }> {
  const list = resolveAuthors(input);
  return db.transaction(async (tx) => {
    const before = (await tx.select({ data: papers.data }).from(papers)).map((r) => r.data);
    const existing = new Set(before.map((p) => p.id));
    for (const part of chunks(list, 200)) {
      await tx.insert(papers).values(part.map((p) => {
        const w = (text: string, weight: string) => sql`setweight(to_tsvector('english', ${searchable(text)}), ${sql.raw(`'${weight}'`)})`;
        return {
          id: p.id, data: p, card: cardOf(p), ids: idsOf(p), isRetracted: p.isRetracted, publishedAt: p.publishedAt, studyType: p.studyType, aboutHomeopathy: p.aboutHomeopathy, topics: p.topics,
          authorIds: p.authors.map((a) => a.id), institutionIds: p.institutions.map((i) => i.id),
          citedBy: p.citedBy, isOpenAccess: p.isOpenAccess, reportedResult: resultOf(p),
          search: sql`${w(p.title, "A")} || ${w([...p.authors.map((a) => a.name), ...p.topics.map((t) => TOPIC_BY_ID.get(t)?.name ?? "")].join(" "), "B")} || ${w([p.journal, ...p.institutions.map((i) => `${i.name} ${acronym(i.name)}`), p.doi ?? "", p.id].join(" "), "C")} || ${w([p.summary?.tldr ?? "", ...p.abstract.map((s) => s.text)].join(" "), "D")}`,
        };
      })).onConflictDoUpdate({
        target: papers.id,
        set: Object.fromEntries((["data", "card", "ids", "isRetracted", "publishedAt", "studyType", "aboutHomeopathy", "topics", "authorIds", "institutionIds", "citedBy", "isOpenAccess", "reportedResult", "search"] as const).map((k) => [k, sql.raw(`excluded."${papers[k].name}"`)])),
      });
    }

    // The directory covers everything in the database, including papers no longer in the file.
    const { authors: a, institutions: i } = directory((await tx.select({ data: papers.data }).from(papers)).map((r) => r.data));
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

    // The same for an institution whose spellings have been joined since.
    const places = new Map(before.flatMap((p) => p.institutions).map((x) => [x.id, institution(x.name, x.country)?.id]));
    for (const [old, now] of places) if (now && now !== old && !i.has(old)) {
      await tx.execute(sql`insert into follows (user_id, kind, target_id, created_at) select user_id, kind, ${now}, created_at from follows where kind = 'institution' and target_id = ${old} on conflict do nothing`);
      await tx.execute(sql`delete from follows where kind = 'institution' and target_id = ${old}`);
    }

    const added = list.filter((p) => !existing.has(p.id)).map((p) => p.id);
    // Not on the first load, and not for old papers that have only just been indexed.
    if (existing.size && added.length) {
      await tx.execute(sql`
        insert into notifications (user_id, kind, paper_id)
        select distinct f.user_id, 'paper', p.id from papers p
        join follows f on (f.kind = 'author' and f.target_id = any(p.author_ids)) or (f.kind = 'institution' and f.target_id = any(p.institution_ids))
        where p.id in ${added} and p.published_at > current_date - 90`);
    }
    await tx.insert(loads).values({}); // tells the site that what it has cached is out of date
    return { added: added.length, total: list.length };
  });
}
