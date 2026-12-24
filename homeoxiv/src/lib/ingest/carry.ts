import type { Paper } from "../types";

/**
 * Gives each new record the id it already has here. A preprint or PMC record can gain a PMID later, and its address,
 * stars and comments must survive that. An id once given is never changed.
 */
export function keepIds(previous: Paper[], next: Paper[]): Paper[] {
  const ids = new Map<Paper, string>(), taken = new Set<string>();
  for (const key of ["id", "pmid", "pmcid", "doi"] as const) {
    const once = (list: Paper[]) => { // a DOI shared by several records identifies none of them
      const seen = new Map<string, Paper | null>();
      for (const p of list) { const v = p[key]?.toLowerCase(); if (v) seen.set(v, seen.has(v) ? null : p); }
      return seen;
    };
    const old = once(previous);
    for (const [v, p] of once(next)) {
      const was = old.get(v);
      if (p && was && !ids.has(p) && !taken.has(was.id)) { ids.set(p, was.id); taken.add(was.id); }
    }
  }
  return next.map((p) => ({ ...p, id: ids.get(p) ?? p.id }));
}
