import type { Grade } from "./types";

/** "mind-44656" names one rubric across the site, in links and in the worksheet. */
export const rubricKey = (chapter: string, id: number) => `${chapter}-${id}`;
export function readKey(key: string): { chapter: string; id: number } | null {
  const m = /^([a-z][a-z-]*)-(\d{1,6})$/.exec(key);
  return m ? { chapter: m[1], id: Number(m[2]) } : null;
}
export const rubricHref = (chapter: string, id: number) => `/repertory?open=${rubricKey(chapter, id)}`;

export type Entry = { remedy: string; grade: Grade };
export const readRemedies = (s: string): Entry[] => s.split(" ").filter(Boolean).map((x) => ({ remedy: x.slice(0, -1), grade: Number(x.at(-1)) as Grade }));

/** One spelling for both sides of a search. The rubrics are in American spelling and most readers here are not. */
const spell = (s: string) => s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
  .replace(/haem/g, "hem").replace(/anaem/g, "anem").replace(/oedem/g, "edem").replace(/rrhoea/g, "rrhea").replace(/pnoea/g, "pnea").replace(/oesoph/g, "esoph").replace(/foet/g, "fet").replace(/faec/g, "fec").replace(/caec/g, "cec")
  .replace(/\b(discol|col|tum|od|hum|vap|lab|sav)our/g, "$1or");

/** Everyday words and the ones Kent used. Checked against the rubrics: each word on the right finds something. */
const KENT: [RegExp, string][] = [
  [/\b(runny|running) nose\b|\bhead ?cold\b/, "coryza"], [/\binsomnia\b|\bsleepless\b|\bcan(no|')t sleep\b/, "sleeplessness"], [/\bnose ?bleeds?\b/, "epistaxis"], [/\bheadaches?\b/, "head pain"], [/\bbackaches?\b/, "back pain"], [/\btoothaches?\b/, "teeth pain"], [/\bearaches?\b/, "ear pain"],
  [/\b(menstruation|menstrual|periods?)\b/, "menses"], [/\b(depression|depressed|low mood)\b/, "sadness"], [/\b(dizziness|dizzy|giddiness|giddy)\b/, "vertigo"], [/\bpiles\b/, "hemorrhoids"], [/\b(burps?|burping|belch|belching)\b/, "eructations"], [/\b(sweats?|sweating|sweaty)\b/, "perspiration"], [/\b(crying|cries)\b/, "weeping"],
  [/\b(tired|tiredness|fatigue)\b/, "weariness"], [/\b(phobia|scared|afraid)\b/, "fear"], [/\banxious\b/, "anxiety"], [/\bangry\b/, "anger"], [/\birritable\b/, "irritability"], [/\bitchy\b/, "itching"], [/\bswollen\b/, "swell"], [/\bconstipated\b/, "constipation"], [/\bcrowds?\b|\bcrowded places\b/, "crowd"], [/\bbreathless(ness)?\b|\bshort(ness)? of breath\b/, "respiration difficult"], [/\bwind\b(?= in)/, "flatus"],
];
const SMALL = new Set("a an and at for from i in is it my of on or the to when with".split(" "));
/** Kent's word for what the reader typed, when it differs. */
export function kentWords(query: string): string | null {
  const q = spell(query), k = KENT.reduce((s, [re, to]) => s.replace(re, to), q);
  return k !== q ? KENT.filter(([re, to]) => re.test(q) && !q.includes(to)).map((x) => x[1]).join(", ") || null : null;
}
/** Each word of the query as the list of spellings that count as a match. */
function terms(query: string, old: boolean): string[][] {
  const q = old ? KENT.reduce((s, [re, to]) => s.replace(re, to), spell(query)) : spell(query);
  const all = q.match(/[\p{L}\p{N}]+/gu) ?? [], words = all.filter((w) => !SMALL.has(w));
  return [...new Set(words.length ? words : all)].slice(0, 12).map((w) => [w, ...(w === "worse" ? ["agg"] : w === "better" ? ["amel"] : w.length > 4 && w.endsWith("s") ? [w.slice(0, -1)] : [])]);
}

/** Every word of the query must start a word in the text. Exact and shorter wordings come first. */
export function matchLabels<T>(rows: T[], label: (r: T) => string, query: string, limit: number): { hits: T[]; total: number } {
  const plain = find(rows, label, terms(query, false), limit);
  // The reader's own words win. Kent's are tried only when those find nothing.
  return plain.total || !kentWords(query) ? plain : find(rows, label, terms(query, true), limit);
}
function find<T>(rows: T[], label: (r: T) => string, words: string[][], limit: number): { hits: T[]; total: number } {
  if (!words.length) return { hits: [], total: 0 };
  const scored: [number, T][] = [];
  for (const r of rows) {
    const l = spell(label(r));
    let score = l.length / 100, from = 0;
    for (const options of words) {
      let at = -1, w = "";
      for (w of options) if ((at = wordStart(l, w)) >= 0) break;
      if (at < 0) { score = -1; break; }
      if (at < from) score += 0.4;
      from = at;
      score += at === 0 ? 0 : 0.2 + at / 200;
      if (/[\p{L}\p{N}]/u.test(l[at + w.length] ?? "")) score += 0.5;
    }
    if (score >= 0) scored.push([score, r]);
  }
  scored.sort((a, b) => a[0] - b[0]);
  return { hits: scored.slice(0, limit).map((x) => x[1]), total: scored.length };
}
function wordStart(text: string, word: string): number {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) if (at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1])) return at;
  return -1;
}

export type Tally = { remedy: string; covers: number; total: number; grades: (Grade | 0)[] };
/** Counts how many of the chosen rubrics list each remedy, then adds up the grades. Ties go in alphabetical order. */
export function tally(rubrics: Entry[][]): Tally[] {
  const all = new Map<string, Tally>();
  rubrics.forEach((entries, i) => entries.forEach(({ remedy, grade }) => {
    const t = all.get(remedy) ?? { remedy, covers: 0, total: 0, grades: rubrics.map(() => 0 as const) };
    if (!t.grades[i]) t.covers++;
    t.total += grade - t.grades[i]; t.grades[i] = grade; all.set(remedy, t);
  }));
  return [...all.values()].sort((a, b) => b.covers - a.covers || b.total - a.total || a.remedy.localeCompare(b.remedy));
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Kent's "agg." and "amel." spelled out for readers who are new to them. */
export const plainLabel = (s: string) => cap(s).replace(/\bagg\./g, "worse").replace(/\bamel\./g, "better");
