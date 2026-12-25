import { BRAND } from "./brand";
import { splitName } from "./names";
import type { Paper } from "./types";

/** Initials of the given names. "RK" is already two of them, and a particle in the middle is not one. */
const letters = (given: string) => given.split(/\s+/).filter((w) => w && !/^\p{Ll}/u.test(w)).flatMap((w) => (/^\p{Lu}{2,3}$/u.test(w) ? [...w].map((x) => [x]) : [w.split("-").filter(Boolean).map((x) => x[0])]));
const link = (p: Paper) => (p.doi ? `https://doi.org/${p.doi}` : p.sourceUrl);
const volume = (p: Paper) => p.volume && `${p.volume}${p.issue ? `(${p.issue})` : ""}`;
/** No full stop after a title that already ends with a mark. */
const stop = (s: string) => (/[.?!]["”’)]?$/.test(s) ? s : `${s}.`);
const marked = (p: Paper) => `${p.isRetracted ? "[Retracted] " : ""}${p.title}`;

export function ama(p: Paper): string {
  const names = p.authors.map((a) => { const { given, family } = splitName(a), i = letters(given).flat().join(""); return i ? `${family} ${i}` : family; });
  const who = names.length > 6 ? `${names.slice(0, 3).join(", ")}, et al` : names.join(", ");
  const loc = [volume(p), p.pages].filter(Boolean).join(":");
  return `${who ? `${stop(who)} ` : ""}${stop(marked(p))} ${stop(p.journal)} ${p.publishedAt.slice(0, 4)}${loc ? `;${loc}` : ""}. ${link(p)}`;
}

export function apa(p: Paper): string {
  const names = p.authors.map((a) => { const { given, family } = splitName(a), i = letters(given).map((w) => w.map((x) => `${x}.`).join("-")).join(" "); return i ? `${family}, ${i}` : family; });
  const who = names.length > 20 ? `${names.slice(0, 19).join(", ")}, . . . ${names.at(-1)}` : names.length > 1 ? `${names.slice(0, -1).join(", ")}, & ${names.at(-1)}` : names[0];
  const year = `(${p.publishedAt.slice(0, 4)}).`;
  const title = stop(`${p.title}${p.isRetracted ? " [Retracted]" : ""}`);
  const where = [p.journal, volume(p), p.pages?.replace(/-+/g, "–")].filter(Boolean).join(", ");
  return `${who ? `${stop(who)} ${year} ${title}` : `${title} ${year}`} ${stop(where)} ${link(p)}`;
}

const tex = (s: string) => s.replace(/[\\&%$#_{}~^]/g, (c) => ({ "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" })[c] ?? `\\${c}`);

export function bibtex(p: Paper): string {
  const first = p.authors[0] && splitName(p.authors[0]);
  const key = (first ? (first.group ? first.family.split(/\s+/)[0] : first.family) : "").normalize("NFKD").replace(/[^A-Za-z]/g, "").toLowerCase() || "anon";
  const f: [string, string | null][] = [
    ["title", `{${tex(marked(p))}}`], ["author", p.authors.map((a) => { const { given, family } = splitName(a); return given ? tex(`${family}, ${given}`) : `{${tex(family)}}`; }).join(" and ") || null],
    ["journal", tex(p.journal)], ["year", p.publishedAt.slice(0, 4)], ["volume", p.volume], ["number", p.issue],
    ["pages", p.pages?.replace(/-+/g, "--") ?? null], ["doi", p.doi], ["pmid", p.pmid], ["url", link(p)], ["note", p.isRetracted ? "Retracted" : null],
  ];
  return `@article{${key}${p.publishedAt.slice(0, 4)}_${p.id},\n${f.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
}

/** "123-30" is pages 123 to 130. Anything but one plain range stays whole in the first field. */
function range(pages: string | null): [string | null, string | null] {
  const m = pages?.trim().match(/^([\p{L}\d.]+)\s*[-–]+\s*([\p{L}\d.]+)$/u);
  if (!m) return [pages, null];
  const [, from, to] = m;
  return [from, /^\d+$/.test(from + to) && to.length < from.length ? from.slice(0, -to.length) + to : to];
}

export function ris(p: Paper): string {
  const [from, to] = range(p.pages);
  const f: [string, string | null | undefined][] = [
    ["TY", p.isPreprint ? "UNPB" : "JOUR"], ["TI", marked(p)], ...p.authors.map((a): [string, string] => { const { given, family } = splitName(a); return ["AU", given ? `${family}, ${given}` : family]; }),
    ["JO", p.journal], ["PY", p.publishedAt.slice(0, 4)], ["DA", p.publishedAt.replaceAll("-", "/")], ["VL", p.volume], ["IS", p.issue], ["SP", from], ["EP", to], ["DO", p.doi], ["AN", p.pmid], ["UR", link(p)], ["DP", BRAND.name], ["N1", p.isRetracted ? "Retracted" : null],
  ];
  return [...f.filter(([, v]) => v).map(([k, v]) => `${k}  - ${v}`), "ER  - ", ""].join("\r\n");
}
