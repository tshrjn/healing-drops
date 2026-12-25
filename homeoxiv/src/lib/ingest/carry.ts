import type { Paper } from "../types";

const letters = (s: string) => s.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
/** How much a record tells, to choose between two of the same paper. */
const detail = (p: Paper) => Number(p.institutions.length > 0) * 4 + Number(p.abstract.length > 0) * 2 + Number(p.abstract.length > 1) + Number(!!p.funding || !!p.conflicts);

/**
 * Two records of one paper become one: the same DOI and the same title, spacing and hyphens aside. A DOI alone is not enough,
 * because an erratum or a whole issue can share it. The fuller record stays, except that one chosen before is kept for good
 * (`before`), so an address never moves twice. If either record says the paper is retracted, it is.
 */
export function joinRecords(papers: Paper[], before: Paper[] = []): Paper[] {
  const chosen = new Map(before.flatMap((p) => (p.also ? [[p.id, p.also] as const] : [])));
  const groups = new Map<string, Paper[]>();
  for (const p of papers) { const key = p.doi ? `${p.doi.toLowerCase()} ${letters(p.title)}` : p.id; groups.set(key, [...(groups.get(key) ?? []), p]); }
  return [...groups.values()].map((list) => {
    const first = (p: Paper) => Number(chosen.has(p.id) || !!p.also);
    const [main, ...rest] = [...list].sort((a, b) => first(b) - first(a) || detail(b) - detail(a) || a.id.localeCompare(b.id));
    const also = [...new Set([...(main.also ?? []), ...(chosen.get(main.id) ?? []), ...rest.flatMap((p) => [p.id, ...(p.also ?? [])])])].filter((id) => id !== main.id);
    if (!also.length) return main;
    return { ...main, also, pmcid: main.pmcid ?? rest.find((p) => p.pmcid)?.pmcid ?? null, citedBy: Math.max(...list.map((p) => p.citedBy)), isRetracted: list.some((p) => p.isRetracted), retractionNotice: list.find((p) => p.retractionNotice)?.retractionNotice ?? main.retractionNotice };
  });
}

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
