import { acronym, words } from "./find";
import { institutionsIn, joinInstitutions } from "./institutions";
import { compatible, fold, nameKey, nearly, type NameKey } from "./names";
import SAME from "./same-authors.json";
import { isCorrection, underRetraction } from "./taxonomy";
import { slug } from "./text";
export { searchable } from "./text";
import type { Paper } from "./types";

export type AuthorEntry = { id: string; name: string; orcid: string | null; institutionIds: string[]; paperCount: number; /** Papers in the two years before the newest one here. */ recentCount: number; /** Topics written about most, up to three. */ topics: string[]; /** Only in a list that is ordered by it. */ citations?: number };
export type InstitutionEntry = { id: string; name: string; country: string | null; paperCount: number; citations?: number };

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

type Rec = { paper: string; journal: string; name: string; key: NameKey; orcid: string | null; date: string; alone: boolean; places: Set<string>; exact: Set<string>; people: Set<string> };
type Group = { recs: Rec[]; orcid: string | null; keys: NameKey[]; papers: Set<string>; places: Set<string>; exact: Set<string>; people: Set<string> };
const overlap = (a: Set<string>, b: Set<string>) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n; };
const spelled = (k: NameKey) => k.given.join(" ");

/**
 * People whose papers were read by hand because the rules below cannot join them: they moved, or no address is printed. Each entry
 * names one paper of every group that belongs together and says why, from the papers themselves or a public biography. A name in
 * common is not a reason. Two ORCIDs and two authors of one paper stay apart even here.
 */
const KNOWN = new Map<string, { key: NameKey; papers: Set<string> }[]>();
for (const x of SAME) { const key = nameKey(x); KNOWN.set(key.block, [...(KNOWN.get(key.block) ?? []), { key, papers: new Set(x.papers) }]); }

/**
 * Works out which records are the same person. Only names with the same surname and first initial are compared, and only
 * when the rest fits: "R K", "Raj K" and "Raj Kumar" can be one person.
 *
 * Two records are joined when they share an ORCID, an institution or two co-authors. For the same name written out in full,
 * one co-author is enough. A letter or an editorial by one author with no institution printed has nothing to compare, so it
 * is also joined within one journal, but only when that journal has just one person of that full name.
 *
 * A name alone is never enough. Two ORCIDs are never joined, nor two authors of one paper, nor a short name that would fit
 * two different people. Where many people share a surname and initial, a short name needs two kinds of link. Everyone else
 * keeps a page of their own, so work is not credited to the wrong person, and the page lists who may be the same.
 */
export function resolveAuthors(input: Paper[]): Paper[] {
  const papers = repairByline(joinInstitutions(input)); // a shared institution is evidence, so its spellings are joined first
  const blocks = new Map<string, Rec[]>();
  const recs = papers.map((p) => {
    const keys = p.authors.map(nameKey);
    return p.authors.map((a, i) => {
      const others = keys.filter((k) => k.block !== keys[i].block);
      const rec: Rec = { paper: p.id, journal: p.journal, name: a.name, key: keys[i], orcid: a.orcid, date: p.publishedAt, alone: p.authors.length === 1, places: new Set(a.institutionIds), exact: new Set(others.map((k) => `${k.block} ${spelled(k)}`)), people: new Set(others.map((k) => k.block)) };
      (blocks.get(rec.key.block) ?? blocks.set(rec.key.block, []).get(rec.key.block)!).push(rec);
      return rec;
    });
  });
  const ids = new Map<Rec, { id: string; orcid: string | null }>();
  for (const list of blocks.values()) for (const g of joinBlock(list)) {
    const first = [...g.recs].sort((x, y) => x.date.localeCompare(y.date) || x.paper.localeCompare(y.paper))[0];
    for (const r of g.recs) ids.set(r, { id: g.orcid ?? `${slug(first.name)}-${first.paper.toLowerCase()}`, orcid: g.orcid });
  }
  return papers.map((p, n) => ({ ...p, authors: p.authors.map((a, i) => ({ ...a, ...ids.get(recs[n][i])! })) }));
}

function joinBlock(list: Rec[]): Group[] {
  let groups: Group[] = list.map((r) => ({ recs: [r], orcid: r.orcid, keys: [r.key], papers: new Set([r.paper]), places: r.places, exact: r.exact, people: r.people }));
  if (groups.length < 2) return groups;
  const names = [...new Map(list.map((r) => [spelled(r.key), r.key])).values()];
  const firsts = new Set(names.filter((k) => k.full).map((k) => k.given[0]));
  const crowded = firsts.size > 2;
  // An ORCID vouches for every spelling on its own papers, so another record only has to fit one of them.
  const suits = (a: Group, b: Group): boolean => (b.orcid ? a.keys.every((x) => b.keys.some((y) => compatible(x, y))) : a.orcid ? suits(b, a) : a.keys.every((x) => b.keys.every((y) => compatible(x, y))));
  const fits = (a: Group, b: Group) => !(a.orcid && b.orcid && a.orcid !== b.orcid) && !overlap(a.papers, b.papers) && suits(a, b);
  const merge = (a: Group, b: Group) => {
    const both = (k: "papers" | "places" | "exact" | "people") => new Set([...a[k], ...b[k]]);
    const keys = [...new Map([...a.keys, ...b.keys].map((k) => [spelled(k), k])).values()];
    const g: Group = { recs: [...a.recs, ...b.recs], orcid: a.orcid ?? b.orcid, keys, papers: both("papers"), places: both("places"), exact: both("exact"), people: both("people") };
    groups = [...groups.filter((x) => x !== a && x !== b), g];
  };
  /** 0 means no link. Higher links are made first, so a weak one can never pull a record away from a strong one. */
  const link = (a: Group, b: Group): number => {
    if (!fits(a, b)) return 0;
    const same = a.keys.filter((x) => b.keys.some((y) => spelled(x) === spelled(y)));
    const place = overlap(a.places, b.places), people = overlap(a.people, b.people);
    if (same.length && (same.some((k) => k.full) || !crowded)) return place || overlap(a.exact, b.exact) ? 100 + place + people : 0;
    const short = [a, b].some((g) => g.keys.every((k) => !k.full));
    const enough = short && crowded ? (place && people) || people > 2 : place || people > 1;
    return enough ? 1 + place + people : 0;
  };
  for (const a of [...groups]) if (a.orcid) for (const b of groups.filter((g) => g !== a && g.orcid === a.orcid)) { const now = groups.find((g) => g.recs.includes(a.recs[0]))!; if (now !== b) merge(now, b); }
  for (;;) {
    let best: { a: Group; b: Group; n: number } | null = null;
    const links = new Map<Group, Group[]>();
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      const [a, b] = [groups[i], groups[j]], n = link(a, b);
      if (!n) continue;
      links.set(a, [...(links.get(a) ?? []), b]); links.set(b, [...(links.get(b) ?? []), a]);
    }
    const seen = new Set<Group>();
    for (const [a, near] of links) { seen.add(a); for (const b of near) if (!seen.has(b)) {
      const n = link(a, b);
      // "R Sample" linked to both Raj and Ravi Sample could be either, so it joins neither. A written-out name goes with its strongest link.
      const unsure = n < 100 && [[a, b], [b, a]].some(([x, y]) => links.get(x)!.some((z) => z !== y && !suits(z, y) && (x.keys.every((k) => !k.full) || link(x, z) >= n)));
      if (!unsure && n > (best?.n ?? 0)) best = { a, b, n };
    } }
    if (!best) break;
    merge(best.a, best.b);
  }
  for (const k of KNOWN.get(list[0].key.block) ?? []) {
    // Surname and initial agree already, so the paper says who it is, unless two such authors share it ("Miek Jong" and "Mats Jong").
    const own = list.filter((r) => k.papers.has(r.paper) && (r.key.given[0] === k.key.given[0] || !list.some((x) => x !== r && x.paper === r.paper)));
    for (const r of own.slice(1)) {
      const [x, y] = [own[0], r].map((z) => groups.find((g) => g.recs.includes(z))!);
      if (x !== y && !(x.orcid && y.orcid) && !overlap(x.papers, y.papers)) merge(x, y);
    }
  }
  // Papers that name no institution and no other author, within one journal and for the same full name.
  const bare = (g: Group) => !g.orcid && !g.places.size && g.recs.every((r) => r.alone);
  for (const name of names.filter((k) => k.full).map(spelled)) for (const journal of new Set(list.map((r) => r.journal))) {
    const here = groups.filter((g) => g.recs.some((r) => r.journal === journal && spelled(r.key) === name));
    const known = here.filter((g) => !bare(g));
    if (known.length < 2) for (const g of here.filter(bare)) {
      const into = groups.find((x) => x.recs.includes((known[0] ?? here[0]).recs[0]))!;
      if (into !== g && groups.includes(g) && fits(into, g)) merge(into, g);
    }
  }
  return groups;
}

/** As many people who wrote with both make a name one letter apart worth showing where no institution does. */
const SHARED = 4;
/** Those whose name is one letter apart. Two people with an ORCID each are two people. */
export const oneApart = (a: AuthorEntry, among: AuthorEntry[]) => { const key = nameKey(a); return among.filter((x) => { const k = nameKey(x); return x.id !== a.id && !(x.orcid && a.orcid) && !compatible(key, k) && nearly(key, k); }); };
const together = (a: AuthorEntry, x: AuthorEntry) => x.institutionIds.some((i) => a.institutionIds.includes(i));
/**
 * Others whose name fits, or is one letter apart with an institution or several co-authors in common, but whom nothing else links, so a
 * reader can judge. `wroteWith` gives the ids of all who wrote with someone, and is asked only where it decides. Nobody is joined for this.
 */
export async function maybeSame(a: AuthorEntry, among: AuthorEntry[], wroteWith: (id: string) => Promise<string[]>): Promise<AuthorEntry[]> {
  const key = nameKey(a), near = oneApart(a, among), unsure = near.filter((x) => !together(a, x)), out = new Set(near.filter((x) => together(a, x)));
  if (unsure.length) {
    const [own, ...theirs] = await Promise.all([a, ...unsure].map(async (x) => new Set(await wroteWith(x.id))));
    unsure.forEach((x, i) => { if ([...theirs[i]].filter((id) => own.has(id)).length >= SHARED) out.add(x); });
  }
  return among.filter((x) => { const k = nameKey(x); return out.has(x) || (x.id !== a.id && compatible(key, k) && (!(x.orcid && a.orcid) || (k.full && spelled(k) === spelled(key)))); });
}

/** What is read back of a stored paper to see which ids have changed. */
export type Stored = Pick<Paper, "id" | "publishedAt" | "authors" | "institutions">;

/** Old id to new id, for everyone whose id differs between two versions of the catalogue. The earliest paper decides. */
export function renamedAuthors(before: Stored[], after: Paper[]): Map<string, string> {
  const now = new Map(after.flatMap((p) => { const ids = new Map(p.authors.map((a) => [slug(a.name), a.id])); return [p.id, ...(p.also ?? [])].map((id) => [id, ids]); }));
  const out = new Map<string, string>();
  for (const p of [...before].sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))) for (const a of p.authors) {
    const id = now.get(p.id)?.get(slug(a.name));
    if (id && !out.has(a.id)) out.set(a.id, id);
  }
  for (const [old, id] of out) if (old === id) out.delete(old);
  return out;
}

/**
 * The same for institutions. A page that is gone leads to the one its name gives now, or the first of two. When the name alone does not say, it leads
 * to the one that its authors' addresses name instead, if most of them agree.
 */
export function renamedPlaces(before: Stored[], after: Paper[]): Map<string, string> {
  const now = new Map(after.flatMap((p) => [p.id, ...(p.also ?? [])].map((id) => [id, p]))), live = new Set(after.flatMap((p) => p.institutions.map((i) => i.id)));
  const gone = new Map<string, { name: string; country: string | null; uses: number; to: Map<string, number> }>();
  for (const p of before) for (const i of p.institutions) if (!live.has(i.id)) {
    const g = gone.get(i.id) ?? gone.set(i.id, { name: i.name, country: i.country, uses: 0, to: new Map() }).get(i.id)!, q = now.get(p.id);
    for (const a of p.authors) if (a.institutionIds.includes(i.id)) {
      g.uses++;
      const fresh = q?.authors.find((x) => slug(x.name) === slug(a.name))?.institutionIds.filter((x) => !a.institutionIds.includes(x)) ?? [];
      if (fresh.length === 1) g.to.set(fresh[0], (g.to.get(fresh[0]) ?? 0) + 1);
    }
  }
  const out = new Map<string, string>();
  for (const [old, g] of gone) {
    const byName = institutionsIn(g.name, g.country).find((i) => live.has(i.id))?.id, [most] = [...g.to].sort((x, y) => y[1] - x[1]);
    const id = byName ?? (most && most[1] * 2 > g.uses ? most[0] : null);
    if (id) out.set(old, id);
  }
  return out;
}

export function directory(papers: Paper[]) {
  const authors = new Map<string, AuthorEntry>();
  const institutions = new Map<string, InstitutionEntry>();
  const names = new Map<string, Map<string, number>>(), about = new Map<string, Map<string, number>>(), from = new Map<string, Map<string, { n: number; last: string }>>();
  const since = papers.reduce((m, p) => (p.publishedAt > m ? p.publishedAt : m), "").replace(/^\d{4}/, (y) => String(Number(y) - 2));
  for (const p of papers) {
    for (const a of p.authors) {
      const printed = names.get(a.id) ?? names.set(a.id, new Map()).get(a.id)!;
      printed.set(a.name, (printed.get(a.name) ?? 0) + 1);
      const e = authors.get(a.id) ?? authors.set(a.id, { id: a.id, name: a.name, orcid: a.orcid, institutionIds: [], paperCount: 0, recentCount: 0, topics: [] }).get(a.id)!;
      // A correction or a retraction notice is not one more paper, and neither it nor a paper that a retraction touches puts anybody forward.
      if (!isCorrection(p.title)) { e.paperCount++; if (p.aboutHomeopathy && p.publishedAt > since && !underRetraction(p)) e.recentCount++; }
      const t = about.get(a.id) ?? about.set(a.id, new Map()).get(a.id)!;
      for (const x of p.topics) t.set(x, (t.get(x) ?? 0) + 1);
      const places = from.get(a.id) ?? from.set(a.id, new Map()).get(a.id)!;
      for (const i of new Set(a.institutionIds)) { const x = places.get(i) ?? { n: 0, last: "" }; places.set(i, { n: x.n + 1, last: x.last > p.publishedAt ? x.last : p.publishedAt }); }
    }
    for (const i of p.institutions) {
      const e = institutions.get(i.id) ?? institutions.set(i.id, { ...i, paperCount: 0 }).get(i.id)!;
      e.paperCount++;
      e.country ??= i.country;
    }
  }
  for (const [id, t] of about) authors.get(id)!.topics = [...t].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 3).map(([x]) => x);
  // The address on most of their papers comes first, and of two with as many the later one.
  for (const [id, places] of from) authors.get(id)!.institutionIds = [...places].sort(([a, x], [b, y]) => y.n - x.n || y.last.localeCompare(x.last) || a.localeCompare(b)).map(([i]) => i);
  // Shown under the name most papers print, or the fullest of them, but not under initials when a first name is known.
  const full = (name: string) => Number(nameKey({ name }).full);
  for (const [id, printed] of names) authors.get(id)!.name = [...printed].sort((x, y) => full(y[0]) - full(x[0]) || y[1] - x[1] || y[0].length - x[0].length)[0][0];
  return { authors, institutions };
}

/** Numbers a paper is found by, each with a space before it. */
export const idsOf = (p: Paper) => ` ${[...new Set([p.id, p.pmid, p.pmcid, p.doi, ...(p.also ?? [])])].filter(Boolean).join(" ")} `.toLowerCase();
export const placeSearch = (i: { name: string; country: string | null }) => words(`${i.name} ${acronym(i.name)} ${i.country ?? ""}`);
/** What a name is found by: as printed, and with "oe" as "o", so "Guethlin" is found by "Güthlin". */
export const nameSearch = (name: string) => [...new Set([words(name), words(fold(name))])].join("");
