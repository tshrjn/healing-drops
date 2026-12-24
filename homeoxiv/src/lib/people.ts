import { slug } from "./text";
import type { Paper } from "./types";

export type AuthorEntry = { id: string; name: string; orcid: string | null; institutionIds: string[]; paperCount: number };
export type InstitutionEntry = { id: string; name: string; country: string | null; paperCount: number };

/**
 * Works out which records with the same name are the same person.
 *
 * Two records are joined only when they share an ORCID, an institution or a co-author. A matching name alone is never
 * enough, and two different ORCIDs are never joined. Everyone else gets a page of their own, so work is not credited
 * to the wrong person. The cost is that some people are split across pages, and the author page says so.
 */
export function resolveAuthors(papers: Paper[]): Paper[] {
  type Rec = { paper: string; orcid: string | null; date: string; keys: string[]; group: number };
  const byName = new Map<string, Rec[]>();
  const at = (paper: string, name: string) => `${paper} ${name}`;
  const recs = new Map<string, Rec>();
  for (const p of papers) {
    const names = p.authors.map((a) => slug(a.name));
    p.authors.forEach((a, i) => {
      const keys = [...a.institutionIds.map((x) => `i:${x}`), ...names.filter((n) => n !== names[i]).map((n) => `c:${n}`), ...(a.orcid ? [`o:${a.orcid}`] : [])];
      const list = byName.get(names[i]) ?? byName.set(names[i], []).get(names[i])!;
      const rec: Rec = { paper: p.id, orcid: a.orcid, date: p.publishedAt, keys, group: list.length };
      list.push(rec);
      recs.set(at(p.id, a.id), rec);
    });
  }
  const ids = new Map<Rec, { id: string; orcid: string | null }>();
  for (const [name, list] of byName) {
    const orcids = new Map(list.map((r) => [r.group, r.orcid]));
    const join = (a: number, b: number) => {
      const x = orcids.get(a), y = orcids.get(b);
      if (a === b || (x && y && x !== y)) return;
      for (const r of list) if (r.group === b) r.group = a;
      orcids.set(a, x ?? y ?? null);
    };
    // ORCID first, so a weaker link can never pull a record towards the wrong ORCID holder.
    for (const prefix of ["o:", "i:", "c:"]) {
      const seen = new Map<string, Rec>();
      for (const r of list) for (const k of r.keys) if (k.startsWith(prefix)) { const s = seen.get(k); if (s) join(s.group, r.group); else seen.set(k, r); }
    }
    for (const r of list) {
      const orcid = orcids.get(r.group) ?? null;
      const first = list.filter((x) => x.group === r.group).sort((x, y) => x.date.localeCompare(y.date) || x.paper.localeCompare(y.paper))[0];
      ids.set(r, { id: orcid ?? `${name}-${first.paper.toLowerCase()}`, orcid });
    }
  }
  return papers.map((p) => ({ ...p, authors: p.authors.map((a) => ({ ...a, ...ids.get(recs.get(at(p.id, a.id))!)! })) }));
}

/** Old id to new id, for everyone whose id differs between two versions of the catalogue. The earliest paper decides. */
export function renamedAuthors(before: Paper[], after: Paper[]): Map<string, string> {
  const now = new Map(after.map((p) => [p.id, new Map(p.authors.map((a) => [slug(a.name), a.id]))]));
  const out = new Map<string, string>();
  for (const p of [...before].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))) for (const a of p.authors) {
    const id = now.get(p.id)?.get(slug(a.name));
    if (id && !out.has(a.id)) out.set(a.id, id);
  }
  for (const [old, id] of out) if (old === id) out.delete(old);
  return out;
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
