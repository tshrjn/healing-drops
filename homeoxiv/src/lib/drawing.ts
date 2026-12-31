/** How the drawing of a study shows a number of people or of studies: as dots or sheets, each standing for one or for a round number of them. */

/** Dots for each group, and how many people one dot stands for. Every group keeps at least one. */
export function share(groups: number[], most = 60): { each: number; dots: number[] } {
  for (let ten = 1; ; ten *= 10) for (const m of [1, 2, 5]) {
    const each = ten * m, dots = groups.map((g) => Math.max(1, Math.round(g / each)));
    if (dots.reduce((a, b) => a + b, 0) <= most) return { each, dots };
  }
}

/** Where the dots stand in a box, as large as they can be. Each group is a block of its own, filled column by column. */
export function pack(dots: number[], width: number, height: number, { gap = 12, most = 26 } = {}): { cell: number; at: [x: number, y: number][] } {
  const room = width - gap * (dots.length - 1), columns = (rows: number) => dots.map((d) => Math.ceil(d / rows));
  let rows = 1, cell = 0;
  for (let r = 1; r <= Math.max(...dots); r++) { const c = Math.min(most, height / r, room / columns(r).reduce((a, b) => a + b, 0)); if (c > cell + 0.01) [rows, cell] = [r, c]; }
  const top = (height - cell * Math.min(rows, Math.max(...dots))) / 2, at: [number, number][] = [];
  let left = 0;
  dots.forEach((d, g) => { for (let i = 0; i < d; i++) at.push([left + (Math.floor(i / rows) + 0.5) * cell, top + ((i % rows) + 0.5) * cell]); left += columns(rows)[g] * cell + gap; });
  return { cell, at };
}

const NOT_COMPARED = /\b(wo)?m[ae]n\b|\b(fe)?males?\b|\badults?\b|\bchildren (and|or)\b|\bmild\b|\bstud(y|ies)\b/i;
const COMPARED = /homo?eop|placebo|\bcontrols?\b|\bgroups?\b|\barms?\b|usual care|intervention|\bactive\b|cohort/i;
/** The sizes of the compared groups, only when the sample names them and they add up to everybody: "60 patients (30 homeopathy, 30 placebo)", or "54 participants (27 per group)". */
export function groupsIn(sample: string | null | undefined, total: number | null | undefined): number[] | null {
  if (!sample || !total) return null;
  const value = (s: string) => Number(s.replaceAll(",", "")), even = sample.match(/\((\d[\d,]*) (?:per|in each|in every) (?:group|arm)\b/i);
  if (even && value(even[1]) > 0 && total % value(even[1]) === 0) { const n = total / value(even[1]); return n >= 2 && n <= 4 ? Array(n).fill(value(even[1])) : null; }
  for (const part of sample.split(/;/)) {
    if (!COMPARED.test(part) || NOT_COMPARED.test(part)) continue;
    const all: number[] = (part.match(/(?<![\d.,-])\d[\d,]*(?![\d%]|\.\d|-?(year|month|week|day)|:)/g) ?? []).map(value), rest: number[] = all.filter((_, i) => i !== all.indexOf(total));
    for (let k = 2; k <= 4; k++) for (let i = 0; i + k <= rest.length; i++) { const some: number[] = rest.slice(i, i + k); if (some.every((n) => n > 0) && some.reduce((a, b) => a + b, 0) === total) return some; }
  }
  return null;
}

export type Subject = "animals" | "plants" | "cells";
const LIVING: Record<Subject, RegExp> = {
  animals: /\b(animals?|rats?|mice|mouse|rabbits?|guinea pigs?|hamsters?|zebrafish|fish|tadpoles?|toads?|frogs?|chick(en)?s?|broilers?|hens?|poultry|piglets?|pigs?|sows?|cattle|cows?|calves|heifers?|goats?|sheep|ewes?|lambs?|dogs?|cats?|horses?|bees?|flies|snails?|penguins?|tilapia|shrimps?)\b/i,
  plants: /\b(plants?|seedlings?|wheat|duckweed|lemna|peas?|cress|arabidopsis|barley|rice|maize|tomato(es)?|lettuce|sprouts?|crops?|soybeans?|beans?)\b/i,
  cells: /\bcells?\b|\bcell[- ](lines?|cultures?)\b|\bmacrophages?\b|\bfibroblasts?\b|\bcultured?\b|\bbacteri|\bstaphylococc|\bescherichia\b|\bfung(i|al|us)\b/i,
};
/** What laboratory work was done in, when the words we hold name exactly one of the three. "Mouse cell lines" are cells. The title counts only where nothing better says it. */
export function subjectIn(design: string | null | undefined, title: string): Subject | null {
  const t = (design ?? title).replace(/\b(mouse|murine|rat|mice|animal|human|chick|monkey|plant)( [\w-]+){0,2} (cells?|macrophages?|fibroblasts?|tissues?|liver slices)\b/gi, "cells").replace(/\bplant[- ](derived|based|extracts?)\b/gi, "");
  const found = (Object.keys(LIVING) as Subject[]).filter((k) => LIVING[k].test(t));
  return found.length !== 1 || (found[0] !== "cells" && /\bin[- ]vitro\b/i.test(t) && /\band\b/i.test(t)) ? null : found[0];
}
