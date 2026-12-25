import { desc } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { join } from "node:path";
import { answers, db, lostConnection, type Db } from "../../db";
import { loads } from "../../db/schema";
import { readPapers, readSources } from "../store";
import { memoryCatalog } from "./memory";
import { postgresCatalog } from "./postgres";
import type { Catalog, ListQuery } from "./types";

export * from "./types";

const CHECK_EVERY = 30_000, SEARCH_FOR = 60_000, SEARCHES = 200;
/** Found nothing. Thrown inside the store, which keeps no failure, so that made-up addresses and filters leave nothing behind. */
class Nothing extends Error { constructor(readonly found: unknown) { super("nothing found"); } }
const isNothing = (r: unknown) => r == null || (typeof r === "object" && "items" in r && Array.isArray(r.items) && !r.items.length);

/** Kept until the next load, for a minute in this server's own memory, or not at all. */
type Keep = "load" | "minute" | "no";
/**
 * Every mix of filters is an address of its own, and there are millions. So a list is kept only when it is one that many people open:
 * with two choices at most, one person's or one place's papers with none, and never a range of years, which people type by hand.
 */
export function keepList(q: ListQuery): Keep {
  if (q.follows || q.discussed || q.sort === "starred" || q.sort === "discussed" || q.sort === "trending" || (q.pageSize ?? 0) > 50) return "no";
  if (q.q) return "minute";
  const choices = [...(q.topic ?? []), ...(q.study ?? []), q.outcome, q.journal, q.company, q.with, q.partner, q.by, q.openAccess, q.pdf, q.figures, q.fullText].filter(Boolean).length;
  return q.from || q.to || choices > (q.author || q.institution ? 0 : 2) ? "no" : "load";
}
/** What people type into a search box is held for a minute, so that a second page or a step back is quick. It is written nowhere. */
const keepSearch = (o: { q?: string; ids?: string[] }): Keep => (o.ids ? "no" : o.q ? "minute" : "load");

/**
 * Keeps what the catalogue answers, for every visitor and every server, until the next load. The number of the last load is
 * part of each key and is looked up at most twice a minute, so new papers show within half a minute and nothing has to be
 * cleared by hand. Stars and comments are never kept, nor lists sorted by them.
 */
export function kept(c: Catalog, on: Db): Catalog {
  let last: { at: number; load: Promise<number | null> } | undefined;
  const load = () => {
    if (!last || Date.now() - last.at > CHECK_EVERY) last = { at: Date.now(), load: on.select({ id: loads.id }).from(loads).orderBy(desc(loads.id)).limit(1).then(([r]) => r?.id ?? null, () => null) };
    return last.load;
  };
  // Every search looks at the words, so a server holds them itself as well.
  let words: { load: number | null; list: Promise<[string, number][]> } | undefined;
  const searches = new Map<string, { at: number; found: Promise<unknown> }>();
  const forMinute = <R>(key: string, run: () => Promise<R>): Promise<R> => {
    const there = searches.get(key);
    if (there && Date.now() - there.at < SEARCH_FOR) return there.found as Promise<R>;
    const found = run();
    searches.delete(key); searches.set(key, { at: Date.now(), found });
    // The oldest goes first, because a map remembers the order in which it was filled.
    if (searches.size > SEARCHES) searches.delete(searches.keys().next().value!);
    found.catch(() => searches.delete(key));
    return found;
  };
  const keep = <A extends unknown[], R>(name: string, run: (...a: A) => Promise<R>, how: (...a: A) => Keep | Promise<Keep> = () => "load", key: (...a: A) => unknown = (...a) => a) => async (...a: A): Promise<R> => {
    const wanted = await how(...a), n = wanted === "no" ? null : await load();
    if (n === null) return run(...a);
    const as = [String(n), name, JSON.stringify(key(...a))];
    if (wanted === "minute") return forMinute(as.join(" "), () => run(...a));
    // The build is part of the key too, because a new version may want other fields.
    return unstable_cache(async () => { const r = await run(...a); if (isNothing(r)) throw new Nothing(r); return r; }, ["catalogue", process.env.BUILD_STAMP ?? "", ...as], { revalidate: 86_400 })().catch((e) => { if (e instanceof Nothing) return e.found as R; throw e; });
  };
  const author = keep("author", c.author), institution = keep("institution", c.institution);
  /** An address can name a person or place that does not exist, and its list still has counts for the other filters. */
  const list = async (q: ListQuery): Promise<Keep> => { const how = keepList(q); return how === "load" && ((q.institution && !(await institution(q.institution))) || (q.author && !(await author(q.author)))) ? "no" : how; };
  const vocabulary = keep("vocabulary", c.vocabulary);
  return {
    ...c, author, institution,
    // A list for a reference manager is longer than a page, and is kept when that list would be. What was typed is not: 200 of those would be heavy.
    references: keep("references", c.references, async (of) => (!Array.isArray(of) && (await list({ ...of, pageSize: undefined })) === "load" ? "load" : "no")),
    vocabulary: async () => {
      const n = await load();
      if (n === null || words?.load !== n) { const at = words = { load: n, list: vocabulary() }; at.list.catch(() => { if (words === at) words = undefined; }); }
      return words!.list;
    },
    list: keep("list", c.list, list), facets: keep("facets", c.facets, list), get: keep("get", c.get), related: keep("related", c.related, undefined, (p, n) => [p.id, n]),
    partners: keep("partners", c.partners), years: keep("years", c.years, list), counts: keep("counts", c.counts), journals: keep("journals", c.journals), authorsAt: keep("authorsAt", c.authorsAt),
    authors: keep("authors", c.authors, keepSearch), institutions: keep("institutions", c.institutions, keepSearch),
    stats: keep("stats", c.stats), ids: keep("ids", c.ids),
  };
}

/** Every question goes to the database while it answers, and otherwise to the file, which can always be read. */
export const steady = (live: Catalog, file: () => Catalog, up: () => Promise<boolean>): Catalog => Object.fromEntries(Object.entries(live).map(([name, ask]) => [name, async (...a: unknown[]) => {
  const from = (c: Catalog) => (c[name as keyof Catalog] as (...a: unknown[]) => Promise<unknown>)(...a);
  if (!(await up())) return from(file());
  return (ask as (...a: unknown[]) => Promise<unknown>)(...a).catch((e: unknown) => { if (!lostConnection(e)) throw e; return from(file()); });
}])) as unknown as Catalog;

let shipped: Catalog | undefined;
/** The papers as they were when this version of the site was built. Read once, when first needed. */
const file = () => (shipped ??= memoryCatalog(readPapers(join(process.cwd(), "data/papers.ndjson")), readSources(join(process.cwd(), "data/sources.json"))));
export const catalog: Catalog = db ? steady(kept(postgresCatalog(db), db), file, answers) : file();
