import { desc } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { join } from "node:path";
import { db, type Db } from "../../db";
import { loads } from "../../db/schema";
import { readPapers } from "../store";
import { memoryCatalog } from "./memory";
import { postgresCatalog } from "./postgres";
import type { Catalog } from "./types";

export * from "./types";

const CHECK_EVERY = 30_000;
/**
 * Keeps what the catalogue answers, for every visitor and every server, until the next load. The number of the last load is
 * part of each key and is looked up at most twice a minute, so new papers show within half a minute and nothing has to be
 * cleared by hand. Stars and comments are never kept, nor lists sorted by them, nor what people type into the search box.
 */
function kept(c: Catalog, on: Db): Catalog {
  let last: { at: number; load: Promise<number | null> } | undefined;
  const load = () => {
    if (!last || Date.now() - last.at > CHECK_EVERY) last = { at: Date.now(), load: on.select({ id: loads.id }).from(loads).orderBy(desc(loads.id)).limit(1).then(([r]) => r?.id ?? null, () => null) };
    return last.load;
  };
  const keep = <A extends unknown[], R>(name: string, run: (...a: A) => Promise<R>, unless?: (...a: A) => unknown, key: (...a: A) => unknown = (...a) => a) => async (...a: A): Promise<R> => {
    const n = unless?.(...a) ? null : await load();
    // The build is part of the key too, because a new version may want other fields.
    return n === null ? run(...a) : unstable_cache(() => run(...a), ["catalogue", process.env.BUILD_STAMP ?? "", String(n), name, JSON.stringify(key(...a))], { revalidate: 86_400 })();
  };
  const live = (q: Parameters<Catalog["list"]>[0]) => q.q || q.follows || q.discussed || q.sort === "starred" || q.sort === "trending";
  return {
    ...c,
    list: keep("list", c.list, live), facets: keep("facets", c.facets, live), get: keep("get", c.get), related: keep("related", c.related, undefined, (p, n) => [p.id, n]),
    author: keep("author", c.author), institution: keep("institution", c.institution), partners: keep("partners", c.partners), years: keep("years", c.years), retracted: keep("retracted", c.retracted), authorsAt: keep("authorsAt", c.authorsAt),
    authors: keep("authors", c.authors, (o) => o.q || o.ids), institutions: keep("institutions", c.institutions, (o) => o.q || o.ids),
    stats: keep("stats", c.stats), vocabulary: keep("vocabulary", c.vocabulary), ids: keep("ids", c.ids),
  };
}

export const catalog: Catalog = db ? kept(postgresCatalog(db), db) : memoryCatalog(readPapers(join(process.cwd(), "data/papers.ndjson")));
