import { searchable } from "./text";
import type { StudyType } from "./types";

/** Every word of a text, folded for searching, with a space before each. */
export const words = (s: string) => ` ${searchable(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim()}`;
export const wordsOf = (s: string) => words(s).trim().split(" ").filter(Boolean);
/** True when every word of the query begins a word of the text. The last one may still be half typed. */
export const begins = (text: string, query: string) => { const w = wordsOf(query); return w.length > 0 && w.every((x) => text.includes(` ${x}`)); };

/** A DOI, PubMed number or PMC number, whole or in part, as people paste them. Null for ordinary words. */
export function identifier(q: string): string | null {
  const s = q.trim().toLowerCase().replace(/^(https?:\/\/)?((dx\.)?doi\.org\/|pubmed\.ncbi\.nlm\.nih\.gov\/|(www\.ncbi\.nlm\.nih\.gov|pmc\.ncbi\.nlm\.nih\.gov)\/(pmc\/)?articles\/)/, "").replace(/^(doi|pmid|pmcid)\s*:?\s*/, "").replace(/[/.,]+$/, "");
  return /^(pmc\d{2,}|\d{5,9}|10\.\d{4,}\S*|(?=\S*\d)(?=\S*[./])[a-z][\w.()/:;-]{4,})$/.test(s) ? s : null;
}

/** "et al." and an initial are how a paper is written down, not words to look for. */
export const plainly = (q: string) => q.replace(/\bet\.?\s+al\b\.?/giu, " ");
/** "linde 1997" and "Shang et al., 2005" are how people remember a paper: by who wrote it and when. Null for anything else. */
export function citation(q: string): { names: string[]; year: number } | null {
  if (parse(q).length !== 1 || /"|(^|\s)-\S/.test(q)) return null;
  const all = wordsOf(plainly(q)).filter((w) => w.length > 1 && !["and", "und"].includes(w)), years = all.filter((w) => /^(19|20)\d\d$/.test(w)), names = all.filter((w) => !years.includes(w));
  return years.length === 1 && names.length > 0 && names.length < 5 && names.every((w) => /^\p{L}+$/u.test(w)) ? { names, year: Number(years[0]) } : null;
}

/** One thing a paper has to have, or must not have: words in a row. `whole` when they were in quotes, so that none of them is only a beginning. */
export type Asked = { words: string; not: boolean; whole: boolean };
/** Reads "exact words", OR and -word as other search engines do. A paper needs everything of any one of the groups. */
export function parse(q: string): Asked[][] {
  const groups: Asked[][] = [[]];
  for (const [, minus, quoted, word] of plainly(q).matchAll(/(-?)(?:"([^"]*)"?|([^\s"]+))/gu)) {
    if (word?.toLowerCase() === "or" && !minus) { groups.push([]); continue; }
    const text = words(quoted ?? word);
    if (text.trim()) groups.at(-1)!.push({ words: text, not: !!minus, whole: quoted !== undefined });
  }
  const some = groups.filter((g) => g.length);
  return some.length ? some : [[]];
}

const SMALL = new Set("of for the and in de do da di und für at on to y e la le et des du in an a".split(" "));
/** "Central Council for Research in Homoeopathy" is found by CCRH, and "All India Institute of Medical Sciences, Bhopal" by AIIMS. */
export function acronym(name: string): string {
  const w = name.replace(/\(.*?\)/g, " ").split(",")[0].split(/[^\p{L}]+/u).filter((x) => x && !SMALL.has(x.toLowerCase()));
  const made = w.length > 2 && w.every((x) => /^\p{Lu}/u.test(x)) ? w.map((x) => x[0]).join("") : "";
  return [...new Set([made, ...(name.match(/(?<=\()[A-Z]{2,8}(?=\))/g) ?? [])])].filter(Boolean).join(" ").toLowerCase();
}

/* What to mark in a result. */

const STOP = new Set("a an and are as at be by for from in is it not of on or that the to was were with".split(" "));
export type Term = { word: string; /** The reader may still have been typing it. */ open: boolean };
export function terms(q: string): Term[] {
  const plain = q.replace(/(^|\s)-\S+/g, " "), list = wordsOf(plain).filter((w) => w.length > 1 && !STOP.has(w));
  return [...new Set(list)].map((word) => ({ word, open: word === list.at(-1) && !/["\s]$/.test(q) }));
}
/* When no paper has every word. */

const ASKING = new Set("do does did can could will would should how what why when which who has have had about any there than then i my me you your we our".split(" "));
/** "Does it really work better than ...": what is asked, not what it is asked about. A year is not what a paper is about either. */
const JUDGING = /^((?:19|20)\d\d|work(s|ed|ing)?|better|best|good|bad|real|really|actually|true|than|more|most)$/;
/** The words of a search one by one, without those that only make it a question. */
export const loose = (q: string) => { const all = terms(q).map((t) => t.word).filter((w) => !ASKING.has(w)), some = all.filter((w) => !JUDGING.test(w)); return some.length ? some : all; };
/** What a word says about a paper: next to nothing when nearly all have it, and most when one in a hundred or fewer do. Below that a chance mention would beat the condition asked about. */
const rarity = (have: number, all: number) => (have ? Math.log(Math.min(all / have, 100)) : 0);
/** Words that fit a study of any treatment. They never tell which condition, people or remedy a question is about. */
const GENERAL = /^(hom(e|oe|o)opath\w*|works?|worked|working|treat\w*|therap(y|ies|eutic)|cur(e|es|ed|ing)|heal(s|ed|ing)?|help(s|ed|ful|ing)?|us(e|es|ed|ing|eful)|effects?|effective(ly|ness)?|efficac(y|ious)|benefi(t|ts|cial)|improve\w*|better|best|good|bad|real(ly)?|true|proven?|proofs?|evidence|science|scientific|research|stud(y|ies)|trials?|papers?|results?|placebos?|remed(y|ies)|medicines?|medications?|medical|drugs?|patients?|people|persons?|someone|compared?|versus|vs|against|than|more|most|other|very|much|many|also|only|just|give|given|take|taken|taking|get|make|makes)$/;
/** The words of a search that say what it is about, or all of them when none does. */
export const telling = (q: string): Term[] => { const all = terms(q), some = all.filter((t) => !ASKING.has(t.word) && !GENERAL.test(t.word)); return some.length ? some : all; };
/** The part of its weight that such a word keeps beside one that does tell papers apart. */
const LITTLE = 0.2;
/**
 * What each word of a search adds to a paper that has it, given how many papers do. `tells` is false for a general word beside
 * others: a paper with only those is about something else, however many it has.
 */
export function weigh(list: string[], have: number[], all: number): { weight: number; tells: boolean }[] {
  const some = list.some((w) => !GENERAL.test(w));
  return list.map((w, i) => { const tells = !some || !GENERAL.test(w); return { weight: rarity(have[i], all) * (tells ? 1 : LITTLE), tells }; });
}
/** A paper is close when its words say at least two fifths as much as those of the closest one. */
export const CLOSE = 0.4;
/**
 * Between papers that fit a search about as well, those that say more about people come first: reviews of trials, and randomised trials that
 * were blind, against placebo and with a comparison group; then others, then work in the laboratory and single cases. A plan of a study has no result to read yet. It goes by the kind of study
 * and its design alone, never by what a study found, and it is too little to put a paper that fits badly before one that fits well.
 */
export const LIFT: Partial<Record<StudyType, number>> = { "systematic-review": 1.25, rct: 1.25, laboratory: 0.8, "case-report": 0.8, protocol: 0.5 };
/** A randomised trial with a caveat, such as "Open label", or without a comparison group is ranked like any other study. */
export const liftOf = (p: { studyType: StudyType; alone: boolean; caveats?: unknown[]; caveat?: unknown }) => (p.studyType === "rct" && (p.alone || p.caveats?.length || p.caveat) ? 1 : LIFT[p.studyType] ?? 1);

const stem = (w: string) => { const s = w.replace(/(?:ations?|ically|ings?|ied|ies|ical|ic|ed|es|s|y|e)$/, ""); return s.length > 3 || (s.length > 2 && w === `${s}s`) ? s : w; };
const hits = (word: string, list: Term[]) => list.some((t) => word === t.word || (t.open && word.startsWith(t.word)) || stem(word) === stem(t.word));

/** Cuts a text into parts, saying which ones match. */
export function marks(text: string, list: Term[]): { text: string; hit: boolean }[] {
  if (!list.length) return [{ text, hit: false }];
  const out: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const m of text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) if (hits(searchable(m[0]), list)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), hit: false });
    out.push({ text: m[0], hit: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), hit: false });
  return out;
}

/** The part of a text with the most matches in it, about two lines long. Null when nothing matches. */
export function excerpt(text: string, list: Term[], size = 220): string | null {
  const at = [...text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)].filter((m) => hits(searchable(m[0]), list)).map((m) => ({ at: m.index, word: stem(searchable(m[0])) }));
  if (!at.length) return null;
  const best = at.map((m) => ({ from: m.at, n: new Set(at.filter((x) => x.at >= m.at && x.at < m.at + size - 40).map((x) => x.word)).size })).sort((a, b) => b.n - a.n || a.from - b.from)[0].from;
  const from = best < 60 ? 0 : text.indexOf(" ", best - 50) + 1, to = from + size >= text.length ? text.length : text.lastIndexOf(" ", from + size);
  return `${from ? "... " : ""}${text.slice(from, to)}${to < text.length ? " ..." : ""}`;
}

/* "Did you mean". */

/** Letters to add, drop, change or swap to turn one word into another. Stops counting above `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let older: number[] = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    older = last; last = row;
  }
  return last[b.length];
}

/**
 * How often each word appears, for spelling: in titles and names, and once for each abstract that has it. It is 0 for a word that stands
 * in one abstract and nowhere else, because that can be a slip of its writer.
 */
export function vocabulary(names: Iterable<string>, abstracts: Iterable<string> = []): [string, number][] {
  const n = new Map<string, number>(), told = new Map<string, number>(), fit = (t: string) => wordsOf(t).filter((w) => w.length > 3 && !/\d/.test(w));
  for (const t of names) for (const w of fit(t)) n.set(w, (n.get(w) ?? 0) + 1);
  for (const t of abstracts) for (const w of new Set(fit(t))) told.set(w, (told.get(w) ?? 0) + 1);
  for (const [w, k] of told) n.set(w, n.has(w) || k > 1 ? (n.get(w) ?? 0) + k : 0);
  return [...n];
}

/**
 * The query with each unknown word replaced by the closest known one, or null when there is nothing to suggest. When the search found
 * few papers, a word that stands in one abstract only counts as unknown too. It is never what another word is replaced by.
 */
export function respell(q: string, words: [string, number][], few = true): string | null {
  const good = words.filter(([, n]) => n > 0), known = few ? good : words, have = new Map(known);
  let changed = false;
  const out = q.trim().replace(/[\p{L}\p{M}\p{N}]+/gu, (typed) => {
    const w = searchable(typed);
    if (w.length < 4 || /\d/.test(w) || have.has(w) || known.some(([k]) => k.startsWith(w))) return typed;
    const max = w.length < 6 ? 1 : 2;
    let best: { k: string; d: number; n: number } | null = null;
    for (const [k, n] of good) { const d = distance(w, k, max) + (k[0] === w[0] ? 0 : 0.5); if (d <= max && (!best || d < best.d || (d === best.d && n > best.n))) best = { k, d, n }; }
    if (best) changed = true;
    return best?.k ?? typed;
  });
  return changed ? out : null;
}
