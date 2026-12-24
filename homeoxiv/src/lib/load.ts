import { sql } from "drizzle-orm";
import type { Db } from "../db";
import { authors, institutions, papers } from "../db/schema";
import { directory, searchable, resolveAuthors } from "./people";
import { resultOf, TOPIC_BY_ID } from "./taxonomy";
import type { Paper } from "./types";

const chunks = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

/** Upserts the catalogue. Papers are never deleted, so stars and comments always survive a refresh. */
export async function loadCatalogue(db: Db, input: Paper[]): Promise<{ added: number; total: number }> {
  const list = resolveAuthors(input);
  return db.transaction(async (tx) => {
    const existing = new Set((await tx.select({ id: papers.id }).from(papers)).map((r) => r.id));
    for (const part of chunks(list, 200)) {
      await tx.insert(papers).values(part.map((p) => {
        const w = (text: string, weight: string) => sql`setweight(to_tsvector('english', ${searchable(text)}), ${sql.raw(`'${weight}'`)})`;
        return {
          id: p.id, data: p, publishedAt: p.publishedAt, studyType: p.studyType, topics: p.topics,
          authorIds: p.authors.map((a) => a.id), institutionIds: p.institutions.map((i) => i.id),
          citedBy: p.citedBy, isOpenAccess: p.isOpenAccess, reportedResult: resultOf(p),
          search: sql`${w(p.title, "A")} || ${w([...p.authors.map((a) => a.name), ...p.topics.map((t) => TOPIC_BY_ID.get(t)?.name ?? "")].join(" "), "B")} || ${w([p.journal, ...p.institutions.map((i) => i.name), p.doi ?? "", p.id].join(" "), "C")} || ${w([p.summary?.tldr ?? "", ...p.abstract.map((s) => s.text)].join(" "), "D")}`,
        };
      })).onConflictDoUpdate({
        target: papers.id,
        set: Object.fromEntries((["data", "publishedAt", "studyType", "topics", "authorIds", "institutionIds", "citedBy", "isOpenAccess", "reportedResult", "search"] as const).map((k) => [k, sql.raw(`excluded."${papers[k].name}"`)])),
      });
    }

    // The directory covers everything in the database, including papers no longer in the file.
    const { authors: a, institutions: i } = directory((await tx.select({ data: papers.data }).from(papers)).map((r) => r.data));
    await tx.delete(authors);
    await tx.delete(institutions);
    for (const part of chunks([...a.values()], 1000)) await tx.insert(authors).values(part.map((e) => ({ ...e, search: searchable(e.name) })));
    for (const part of chunks([...i.values()], 1000)) await tx.insert(institutions).values(part.map((e) => ({ ...e, search: searchable(`${e.name} ${e.country ?? ""}`) })));

    const added = list.filter((p) => !existing.has(p.id)).map((p) => p.id);
    // Not on the first load, and not for old papers that have only just been indexed.
    if (existing.size && added.length) {
      await tx.execute(sql`
        insert into notifications (user_id, kind, paper_id)
        select distinct f.user_id, 'paper', p.id from papers p
        join follows f on (f.kind = 'author' and f.target_id = any(p.author_ids)) or (f.kind = 'institution' and f.target_id = any(p.institution_ids))
        where p.id in ${added} and p.published_at > current_date - 90`);
    }
    return { added: added.length, total: list.length };
  });
}
