import RETRACTED from "./retracted-trials.json";
import { isNotice } from "./taxonomy";
import type { Paper } from "./types";

/** Trial registration numbers, each in one spelling however the paper prints it. India's register is often named without "CTRI" in front. */
export function registrations(text: string): string[] {
  const out = [
    ...[...text.matchAll(/\b(NCT|ISRCTN|DRKS|UMIN|ACTRN) ?(?:number |no\.? ?|ID:? ?)?(\d{8,14})\b/gi)].map((m) => `${m[1].toUpperCase()}${m[2]}`),
    ...[...text.matchAll(/(?<!\d)(20\d\d) ?\/ ?(\d\d) ?\/ ?(\d{6})(?!\d)/g)].map((m) => `CTRI/${m[1]}/${m[2]}/${m[3]}`),
  ];
  return [...new Set(out)];
}
/** The words of a title, without a mark such as "Retracted article:" in front. */
const bare = (title: string) => title.toLowerCase().replace(/^\s*retracted(?: article| paper)?\s*[:.-]\s*/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const printed = (p: Paper) => registrations([p.title, ...p.abstract.flatMap((s) => [s.label ?? "", s.text])].join(" "));

/**
 * Finds papers on a trial that another report was retracted for, by the registration number they print. A retracted paper whose
 * abstract leaves the number out is named in retracted-trials.json, with where the number was found. A paper that has the whole title of
 * a retracted one, and an author in common, belongs to it too: journals print a correction or a short version of a paper that way.
 */
export function markRetractedTrials(papers: Paper[]): Paper[] {
  const ids = new Set(papers.map((p) => p.id));
  const reports = new Map<string, string>(Object.entries(RETRACTED).flatMap(([n, x]) => (ids.has(x.report) ? [[n, x.report]] : [])));
  for (const p of papers) if (p.isRetracted) for (const n of printed(p)) if (!reports.has(n)) reports.set(n, p.id);
  const titles = new Map(papers.filter((p) => p.isRetracted && bare(p.title).split(" ").length >= 5).map((p) => [bare(p.title), p]));
  return papers.map((p) => {
    if (p.isRetracted || isNotice(p.title)) return { ...p, retractedTrial: null };
    const number = printed(p).find((n) => reports.has(n) && reports.get(n) !== p.id), twin = titles.get(bare(p.title));
    if (number) return { ...p, retractedTrial: { number, report: reports.get(number)! } };
    return { ...p, retractedTrial: twin && twin.authors.some((a) => p.authors.some((b) => b.id === a.id || b.name === a.name)) ? { number: null, report: twin.id } : null };
  });
}
