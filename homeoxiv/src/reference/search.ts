import { CHAPTERS } from "./chapters";
import { NOTES, REMEDIES } from "./data";
import { matchLabels } from "./rubrics";
import type { Note, Remedy } from "./types";

const PAGES = [
  { href: "/newsletter/1", title: "Letter, issue 1", text: "newsletter circular instagram social media advertising ethics national commission bombay high court ccmp maharashtra bhms awards e-library knee rubric likelihood ratio exam question" },
  { href: "/evidence", title: "What the evidence says", text: "evidence consensus placebo easac nhmrc nhs law dilution does homeopathy work" },
  { href: "/repertory/how-to-read", title: "How to read a rubric", text: "rubric grades bold italic plain agg amel kent repertory" },
  { href: "/editorial-policy", title: "How we make this reference", text: "editorial policy sources boericke kent licence ai method" },
  { href: "/corrections", title: "Corrections", text: "corrections mistake error report" },
  { href: "/editor", title: "Dr Sheetal Jain", text: "editor dr sheetal jain review" },
];
const plain = new Map<string, string>();
const body = (r: Remedy) => { let t = plain.get(r.id); if (t === undefined) plain.set(r.id, (t = r.sections.flatMap((s) => s.p.flat().map((l) => l[0])).join(" ").replaceAll("*", ""))); return t; };

export type Found = { remedies: { remedy: Remedy; quote: string | null }[]; notes: Note[]; pages: { href: string; title: string }[] };
/** Names first, then the words inside Boericke's text. Paper notes match on the question, the finding, the title and the topics. */
export function searchReference(q: string): Found {
  const named = matchLabels(REMEDIES, (r) => `${r.name} ${r.abbr} ${r.substance.common}`, q, 8).hits;
  const inText = matchLabels(REMEDIES.filter((r) => !named.includes(r)), body, q, 8 - Math.min(8, named.length)).hits;
  return {
    remedies: [...named.map((remedy) => ({ remedy, quote: null })), ...inText.map((remedy) => ({ remedy, quote: quote(body(remedy), q) }))],
    notes: matchLabels(NOTES, (n) => [n.question, n.title, n.topics.join(" "), n.found, n.type, n.authors, ...n.remedies.map((r) => REMEDIES.find((x) => x.id === r)?.name ?? "")].join(" "), q, 6).hits,
    pages: [...matchLabels(PAGES, (p) => `${p.title} ${p.text}`, q, 4).hits, ...matchLabels(CHAPTERS, (c) => c.name, q, 2).hits.map((c) => ({ href: `/repertory/${c.id}`, title: `Kent: ${c.name}` }))],
  };
}
function quote(text: string, q: string): string | null {
  const words = q.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const lines = text.split(/(?<=[.;])\s+/);
  const best = lines.map((l) => [words.filter((w) => l.toLowerCase().includes(w)).length, l] as const).sort((a, b) => b[0] - a[0] || a[1].length - b[1].length)[0];
  return best?.[0] ? (best[1].length > 160 ? `${best[1].slice(0, 157).trimEnd()}...` : best[1]) : null;
}

export type RubricIndex = Record<string, [number, string][]>;
export type RubricHits = { hits: { chapter: string; id: number; label: string }[]; total: number };
let flat: { from: RubricIndex; rows: RubricHits["hits"] } | null = null;
export function searchRubrics(index: RubricIndex, q: string, limit = 6): RubricHits {
  if (flat?.from !== index) flat = { from: index, rows: Object.entries(index).flatMap(([chapter, list]) => list.map(([id, label]) => ({ chapter, id, label }))) };
  return matchLabels(flat.rows, (r) => `${r.label} ${r.chapter.replaceAll("-", " ")}`, q, limit);
}
