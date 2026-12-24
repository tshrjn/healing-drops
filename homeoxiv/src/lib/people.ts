import { joinInstitutions } from "./institutions";
import { slug } from "./text";
import type { Paper } from "./types";

export type AuthorEntry = { id: string; name: string; orcid: string | null; institutionIds: string[]; paperCount: number };
export type InstitutionEntry = { id: string; name: string; country: string | null; paperCount: number };

/** Whether two printed names can be one person: "R van Haselen" and "Robbert van Haselen", but not "Subhas Singh" and "Navin Singh". */
export function sameName(a: string, b: string): boolean {
  const x = slug(a).split("-"), y = slug(b).split("-");
  const shared = x.filter((w) => w.length > 2 && y.includes(w));
  if (shared.length !== 1) return shared.length > 1;
  // Only one word in common, usually the surname. The rest must fit too, as an initial or a short form ("Lex", "Alexander").
  const [p, q] = [x, y].map((l) => l.filter((w) => w !== shared[0]));
  return !p.length || !q.length || x[0] === y[0] || q.some((w) => w[0] === p[0][0]) || p.some((w) => w[0] === q[0][0]) || q[0].includes(p[0]) || p[0].includes(q[0]);
}

/**
 * Repairs two mistakes that publishers make, before anyone is matched.
 *
 * An ORCID printed beside the wrong person would put two people's work on one page. It stays with the name that uses it
 * most and is ignored elsewhere, or everywhere if no name leads. An author with two identifiers is also sometimes listed
 * twice in a row. That is one person, who keeps the ORCID used most under that name.
 */
function repairByline(papers: Paper[]): Paper[] {
  const uses = new Map<string, { name: string; n: number }[]>();
  for (const p of papers) for (const a of p.authors) if (a.orcid) {
    const groups = uses.get(a.orcid) ?? uses.set(a.orcid, []).get(a.orcid)!;
    const g = groups.find((x) => sameName(x.name, a.name));
    if (g) g.n++; else groups.push({ name: a.name, n: 1 });
  }
  const owner = new Map([...uses].map(([orcid, groups]) => {
    const [first, second] = groups.sort((x, y) => y.n - x.n);
    return [orcid, second?.n === first.n ? null : first] as const;
  }));
  const weight = (orcid: string | null) => (orcid ? owner.get(orcid)?.n ?? 0 : -1);
  return papers.map((p) => {
    const authors: Paper["authors"] = [];
    for (const a of p.authors) {
      const own = a.orcid && owner.get(a.orcid), orcid = own && sameName(own.name, a.name) ? a.orcid : null;
      const now = { ...a, orcid, id: orcid ?? slug(a.name) }, last = authors.at(-1);
      if (last && slug(last.name) === slug(a.name) && last.institutionIds.join() === a.institutionIds.join()) { if (weight(now.orcid) > weight(last.orcid)) authors[authors.length - 1] = now; } else authors.push(now);
    }
    return { ...p, authors };
  });
}

/**
 * Works out which records with the same name are the same person.
 *
 * Two records are joined only when they share an ORCID, an institution or a co-author. Editorials and letters often print
 * no affiliation, so those are also joined within one journal, unless the journal has two possible people of that name.
 * A matching name alone is never enough, and two different ORCIDs are never joined. Everyone else gets a page of their
 * own, so work is not credited to the wrong person. The cost is that some people are split across pages, and the author
 * page says so.
 */
export function resolveAuthors(input: Paper[]): Paper[] {
  const papers = repairByline(joinInstitutions(input)); // a shared institution is evidence, so its spellings are joined first
  type Rec = { paper: string; journal: string; placed: boolean; orcid: string | null; date: string; keys: string[]; group: number };
  const byName = new Map<string, Rec[]>();
  const at = (paper: string, name: string) => `${paper} ${name}`;
  const recs = new Map<string, Rec>();
  for (const p of papers) {
    const names = p.authors.map((a) => slug(a.name));
    p.authors.forEach((a, i) => {
      const keys = [...a.institutionIds.map((x) => `i:${x}`), ...names.filter((n) => n !== names[i]).map((n) => `c:${n}`), ...(a.orcid ? [`o:${a.orcid}`] : [])];
      const list = byName.get(names[i]) ?? byName.set(names[i], []).get(names[i])!;
      const rec: Rec = { paper: p.id, journal: p.journal, placed: a.institutionIds.length > 0, orcid: a.orcid, date: p.publishedAt, keys, group: list.length };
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
    if (name.split("-")[0].length > 2) for (const journal of new Set(list.map((r) => r.journal))) {
      const here = new Set(list.filter((r) => r.journal === journal).map((r) => r.group));
      const known = [...here].filter((g) => orcids.get(g) || list.some((r) => r.group === g && r.placed)), loose = [...here].filter((g) => !known.includes(g));
      if (known.length < 2) for (const g of loose) join(known[0] ?? loose[0], g);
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
  const names = new Map<string, Map<string, number>>();
  for (const p of papers) {
    for (const a of p.authors) {
      const printed = names.get(a.id) ?? names.set(a.id, new Map()).get(a.id)!;
      printed.set(a.name, (printed.get(a.name) ?? 0) + 1);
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
  // Shown under the name most papers print, or the fullest of them.
  for (const [id, printed] of names) authors.get(id)!.name = [...printed].sort((x, y) => y[1] - x[1] || y[0].length - x[0].length)[0][0];
  return { authors, institutions };
}

/** Lower case, no accents, and one spelling for homeopathy, homoeopathy and homœopathy. */
export function searchable(s: string): string {
  return s.replace(/œ/gi, "oe").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/homoeo/g, "homeo");
}
