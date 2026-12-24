import { slug } from "./text";
import type { Paper } from "./types";

export type AuthorEntry = { id: string; name: string; orcid: string | null; institutionIds: string[]; paperCount: number };
export type InstitutionEntry = { id: string; name: string; country: string | null; paperCount: number };

/**
 * A person often has an ORCID on one paper and only a name on another. The two are joined only when
 * the full name matches, exactly one ORCID holder has that name, and they share an institution.
 * A name alone is not enough: many researchers share common names.
 */
export function unifyAuthors(papers: Paper[]): Paper[] {
  const holders = new Map<string, Map<string, Set<string>>>();
  for (const p of papers) for (const a of p.authors) {
    if (!a.orcid) continue;
    const byOrcid = holders.get(slug(a.name)) ?? holders.set(slug(a.name), new Map()).get(slug(a.name))!;
    const places = byOrcid.get(a.orcid) ?? byOrcid.set(a.orcid, new Set()).get(a.orcid)!;
    a.institutionIds.forEach((i) => places.add(i));
  }
  return papers.map((p) => ({
    ...p,
    authors: p.authors.map((a) => {
      const match = a.orcid ? undefined : holders.get(slug(a.name));
      if (match?.size !== 1) return a;
      const [orcid, places] = [...match][0];
      if (!a.institutionIds.some((i) => places.has(i)) || p.authors.some((b) => b.id === orcid)) return a;
      return { ...a, id: orcid, orcid };
    }),
  }));
}

export function directory(papers: Paper[]) {
  const authors = new Map<string, AuthorEntry>();
  const institutions = new Map<string, InstitutionEntry>();
  for (const p of papers) {
    for (const a of p.authors) {
      const e = authors.get(a.id) ?? authors.set(a.id, { id: a.id, name: a.name, orcid: a.orcid, institutionIds: [], paperCount: 0 }).get(a.id)!;
      e.paperCount++;
      for (const i of a.institutionIds) if (!e.institutionIds.includes(i)) e.institutionIds.push(i);
    }
    for (const i of p.institutions) {
      const e = institutions.get(i.id) ?? institutions.set(i.id, { ...i, paperCount: 0 }).get(i.id)!;
      e.paperCount++;
      e.country ??= i.country;
    }
  }
  return { authors, institutions };
}

/** Lower case, no accents, and one spelling for homeopathy, homoeopathy and homœopathy. */
export function searchable(s: string): string {
  return s.replace(/œ/gi, "oe").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/homoeo/g, "homeo");
}
