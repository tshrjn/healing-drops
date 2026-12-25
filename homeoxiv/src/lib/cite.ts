import { BRAND } from "./brand";
import { doiHref } from "./format";
import { splitName, type Named } from "./names";
import type { Paper } from "./types";

/** All that a reference says about a paper. Reading only this for a list of 500 is a tenth of reading the papers whole. */
export const CITED = ["id", "title", "journal", "volume", "issue", "pages", "publishedAt", "doi", "pmid", "sourceUrl", "isPreprint", "isRetracted", "retractedTrial"] as const;
export type Reference = Pick<Paper, (typeof CITED)[number]> & { authors: Named[] };

/** Initials of the given names. "RK" is already two of them, and a particle in the middle is not one. */
const letters = (given: string) => given.split(/\s+/).filter((w) => w && !/^\p{Ll}/u.test(w)).flatMap((w) => (/^\p{Lu}{2,3}$/u.test(w) ? [...w].map((x) => [x]) : [w.split("-").filter(Boolean).map((x) => x[0])]));
const link = (p: Reference) => (p.doi ? doiHref(p.doi) : p.sourceUrl);
const volume = (p: Reference) => p.volume && `${p.volume}${p.issue ? `(${p.issue})` : ""}`;
/** No full stop after a title that already ends with a mark. */
const stop = (s: string) => (/[.?!]["”’)]?$/.test(s) ? s : `${s}.`);
/** Travels with the reference as a note, because the paper itself does not say it. */
const warning = (p: Reference) => (p.isRetracted ? "Retracted" : p.retractedTrial ? `Another report of this trial${p.retractedTrial.number ? ` (${p.retractedTrial.number})` : ""} was retracted.` : null);
const marked = (p: Reference) => `${p.isRetracted ? "[Retracted] " : ""}${p.title}`;

/** The styles that people paste as text have no field for a note, so the warning follows the reference. "Retracted" stands in the title already. */
const noted = (p: Reference, text: string) => (!p.isRetracted && p.retractedTrial ? `${text} [${warning(p)}]` : text);
/** "Mathie RT" */
const short = (p: Reference) => p.authors.map((a) => { const { given, family } = splitName(a), i = letters(given).flat().join(""); return i ? `${family} ${i}` : family; });

export function ama(p: Reference): string {
  const names = short(p);
  const who = names.length > 6 ? `${names.slice(0, 3).join(", ")}, et al` : names.join(", ");
  const loc = [volume(p), p.pages].filter(Boolean).join(":");
  return noted(p, `${who ? `${stop(who)} ` : ""}${stop(marked(p))} ${stop(p.journal)} ${p.publishedAt.slice(0, 4)}${loc ? `;${loc}` : ""}. ${link(p)}`);
}

/** As the medical journals that follow the ICMJE ask for it: six names, and only the digits of the last page that change. */
export function vancouver(p: Reference): string {
  const names = short(p), who = names.length > 6 ? `${names.slice(0, 6).join(", ")}, et al` : names.join(", ");
  const [from, to] = range(p.pages), same = from && to && /^\d+$/.test(from + to) && from.length === to.length && from !== to ? [...from].findIndex((c, i) => c !== to[i]) : 0;
  const loc = [volume(p), from && (to && to !== from ? `${from}-${to.slice(same)}` : from)].filter(Boolean).join(":");
  return noted(p, `${who ? `${stop(who)} ` : ""}${stop(marked(p))} ${stop(p.journal)} ${p.publishedAt.slice(0, 4)}${loc ? `;${loc}` : ""}. ${p.doi ? `doi: ${p.doi}` : `Available from: ${link(p)}`}${p.pmid ? `. PMID: ${p.pmid}` : ""}`);
}

export function apa(p: Reference): string {
  const names = p.authors.map((a) => { const { given, family } = splitName(a), i = letters(given).map((w) => w.map((x) => `${x}.`).join("-")).join(" "); return i ? `${family}, ${i}` : family; });
  const who = names.length > 20 ? `${names.slice(0, 19).join(", ")}, . . . ${names.at(-1)}` : names.length > 1 ? `${names.slice(0, -1).join(", ")}, & ${names.at(-1)}` : names[0];
  const year = `(${p.publishedAt.slice(0, 4)}).`;
  const title = stop(`${p.title}${p.isRetracted ? " [Retracted]" : ""}`);
  const where = [p.journal, volume(p), p.pages?.replace(/-+/g, "–")].filter(Boolean).join(", ");
  return noted(p, `${who ? `${stop(who)} ${year} ${title}` : `${title} ${year}`} ${stop(where)} ${link(p)}`);
}

/** For notes, posts and pages written in Markdown: the title as a link, then who, where and when. */
export function markdown(p: Reference): string {
  const names = short(p), plain = (s: string) => s.replace(/[\\`*_[\]<>]/g, "\\$&");
  const who = names.length > 3 ? `${names[0]} et al` : names.join(", ");
  return noted(p, `[${plain(marked(p))}](${link(p).replace(/[()\s]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}). ${plain(`${who ? `${stop(who)} ` : ""}${p.journal}, ${p.publishedAt.slice(0, 4)}.`)}`);
}

const tex = (s: string) => s.replace(/[\\&%$#_{}~^]/g, (c) => ({ "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" })[c] ?? `\\${c}`);

/** Surname, year and our number, such as "mathie2014_25480654". It names a reference, and a downloaded PDF. */
export function citeKey(p: Reference): string {
  const first = p.authors[0] && splitName(p.authors[0]);
  const name = (first ? (first.group ? first.family.split(/\s+/)[0] : first.family) : "").normalize("NFKD").replace(/[^A-Za-z]/g, "").toLowerCase() || "anon";
  return `${name}${p.publishedAt.slice(0, 4)}_${p.id}`;
}

export function bibtex(p: Reference): string {
  const f: [string, string | null][] = [
    ["title", `{${tex(marked(p))}}`], ["author", p.authors.map((a) => { const { given, family } = splitName(a); return given ? tex(`${family}, ${given}`) : `{${tex(family)}}`; }).join(" and ") || null],
    ["journal", tex(p.journal)], ["year", p.publishedAt.slice(0, 4)], ["volume", p.volume], ["number", p.issue],
    ["pages", p.pages?.replace(/-+/g, "--") ?? null], ["doi", p.doi], ["pmid", p.pmid], ["url", link(p)], ["note", warning(p) && tex(warning(p)!)],
  ];
  return `@article{${citeKey(p)},\n${f.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
}

/** "123-30" is pages 123 to 130. Anything but one plain range stays whole in the first field. */
function range(pages: string | null): [string | null, string | null] {
  const m = pages?.trim().match(/^([\p{L}\d.]+)\s*[-–]+\s*([\p{L}\d.]+)$/u);
  if (!m) return [pages, null];
  const [, from, to] = m;
  return [from, /^\d+$/.test(from + to) && to.length < from.length ? from.slice(0, -to.length) + to : to];
}

export function ris(p: Reference): string {
  const [from, to] = range(p.pages);
  const f: [string, string | null | undefined][] = [
    ["TY", p.isPreprint ? "UNPB" : "JOUR"], ["TI", marked(p)], ...p.authors.map((a): [string, string] => { const { given, family } = splitName(a); return ["AU", given ? `${family}, ${given}` : family]; }),
    ["JO", p.journal], ["PY", p.publishedAt.slice(0, 4)], ["DA", p.publishedAt.replaceAll("-", "/")], ["VL", p.volume], ["IS", p.issue], ["SP", from], ["EP", to], ["DO", p.doi], ["AN", p.pmid], ["UR", link(p)], ["DP", BRAND.name], ["N1", warning(p)],
  ];
  return [...f.filter(([, v]) => v).map(([k, v]) => `${k}  - ${v}`), "ER  - ", ""].join("\r\n");
}

export type Citations = Record<"apa" | "ama" | "vancouver" | "bibtex" | "ris" | "markdown", string>;
export const citations = (p: Reference): Citations => ({ apa: apa(p), ama: ama(p), vancouver: vancouver(p), bibtex: bibtex(p), ris: ris(p), markdown: markdown(p) });

/** The forms that can stand under a quotation. BibTeX and RIS are for programs. */
export const AS_TEXT = ["apa", "ama", "vancouver", "markdown"] as const;
export type TextForms = Pick<Citations, (typeof AS_TEXT)[number]>;
export const textForms = (p: Reference): TextForms => ({ apa: apa(p), ama: ama(p), vancouver: vancouver(p), markdown: markdown(p) });
/** The place of a quotation. `to` is the page it ends on, when that is another one. */
export type QuotedFrom = { anchor: "abstract" | "summary" | "figure" | "pdf"; page: number | null; to?: number | null };
/**
 * Words of the paper with where they stand and the reference below. The page is that of the PDF, since the number printed on it can be
 * another. Words of our summary are never handed over as the authors' own.
 */
export function quotation(quote: string, { anchor, page, to }: QuotedFrom, reference: string): string {
  if (anchor === "summary") return `“${quote}” (AI-generated summary on ${BRAND.name}, not the authors’ words)\n\nIt is about: ${reference}`;
  const where = { abstract: "abstract", figure: "caption of a figure", pdf: page ? (to && to > page ? `pages ${page} to ${to} of the PDF` : `page ${page} of the PDF`) : "PDF" }[anchor];
  return `“${quote}” (${where})\n\n${reference}`;
}

/** Files for a reference manager, of one paper or of many. */
export const REFERENCE_FILES = { bib: { type: "application/x-bibtex", make: bibtex }, ris: { type: "application/x-research-info-systems", make: ris } };
export const referenceFormat = (as: string | null) => (as === "bib" || as === "ris" ? as : null);
export function referenceFile(papers: Reference[], as: keyof typeof REFERENCE_FILES, name: string): Response {
  const { type, make } = REFERENCE_FILES[as];
  return new Response(papers.map((p) => `${make(p).trimEnd()}\r\n`).join("\r\n"), { headers: { "content-type": `${type}; charset=utf-8`, "content-disposition": `attachment; filename="${name.replace(/[^\w.-]/g, "_")}.${as}"`, "x-robots-tag": "noindex" } });
}
