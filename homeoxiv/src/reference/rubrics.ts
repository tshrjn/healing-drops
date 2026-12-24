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

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
/** Every word of the query must start a word in the rubric. Exact and shorter wordings come first. */
export function matchLabels<T>(rows: T[], label: (r: T) => string, query: string, limit: number): { hits: T[]; total: number } {
  const words = fold(query).match(/[\p{L}\p{N}]+/gu) ?? [];
  if (!words.length) return { hits: [], total: 0 };
  const scored: [number, T][] = [];
  for (const r of rows) {
    const l = fold(label(r));
    let score = l.length / 100, from = 0;
    for (const w of words) {
      const at = wordStart(l, w);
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
