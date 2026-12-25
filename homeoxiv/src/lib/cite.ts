import { BRAND } from "./brand";
import type { Paper } from "./types";

const split = (name: string) => { const p = name.trim().split(/\s+/); return { last: p.at(-1) ?? "", first: p.slice(0, -1).join(" ") }; };
const link = (p: Paper) => (p.doi ? `https://doi.org/${p.doi}` : p.sourceUrl);
const locator = (p: Paper) => [p.volume && `${p.volume}${p.issue ? `(${p.issue})` : ""}`, p.pages].filter(Boolean).join(":");

export function ama(p: Paper): string {
  const names = p.authors.map((a) => { const { last, first } = split(a.name); return first ? `${last} ${first.split(/[\s-]+/).map((x) => x[0]).join("")}` : last; });
  const who = names.length > 6 ? `${names.slice(0, 6).join(", ")}, et al` : names.join(", ");
  const loc = locator(p);
  return `${who ? `${who}. ` : ""}${p.isRetracted ? "[Retracted] " : ""}${p.title}. ${p.journal}. ${p.publishedAt.slice(0, 4)}${loc ? `;${loc}` : ""}. ${link(p)}`;
}

export function apa(p: Paper): string {
  const names = p.authors.map((a) => { const { last, first } = split(a.name); return first ? `${last}, ${first.split(/\s+/).map((x) => `${x[0]}.`).join(" ")}` : last; });
  const who = names.length > 20 ? `${names.slice(0, 19).join(", ")}, . . . ${names.at(-1)}` : names.length > 1 ? `${names.slice(0, -1).join(", ")}, & ${names.at(-1)}` : names[0];
  const year = `(${p.publishedAt.slice(0, 4)})`;
  const title = `${p.title}${p.isRetracted ? " [Retracted]" : ""}`;
  const where = [p.journal, p.volume && `${p.volume}${p.issue ? `(${p.issue})` : ""}`, p.pages?.replace(/-+/g, "–")].filter(Boolean).join(", ");
  return `${who ? `${who.replace(/\.$/, "")}. ${year}. ${title}` : `${title}. ${year}`}. ${where}. ${link(p)}`;
}

const tex = (s: string) => s.replace(/\\/g, "\\textbackslash{}").replace(/([&%$#_{}])/g, "\\$1").replace(/\\textbackslash\\\{\\\}/g, "\\textbackslash{}");

export function bibtex(p: Paper): string {
  const last = split(p.authors[0]?.name ?? "anon").last.normalize("NFKD").replace(/[^A-Za-z]/g, "") || "anon";
  const f: [string, string | null][] = [
    ["title", `{${tex(p.title)}}`], ["author", p.authors.map((a) => { const { last: l, first } = split(a.name); return tex(first ? `${l}, ${first}` : `{${l}}`); }).join(" and ") || null],
    ["journal", tex(p.journal)], ["year", p.publishedAt.slice(0, 4)], ["volume", p.volume], ["number", p.issue],
    ["pages", p.pages?.replace(/-+/g, "--") ?? null], ["doi", p.doi], ["pmid", p.pmid], ["url", link(p)], ["note", p.isRetracted ? "Retracted" : null],
  ];
  return `@article{${last.toLowerCase()}${p.publishedAt.slice(0, 4)}_${p.id},\n${f.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n")}\n}`;
}

export function ris(p: Paper): string {
  const f: [string, string | null | undefined][] = [
    ["TY", p.isPreprint ? "UNPB" : "JOUR"], ["TI", p.title], ...p.authors.map((a): [string, string] => { const { last, first } = split(a.name); return ["AU", first ? `${last}, ${first}` : last]; }),
    ["JO", p.journal], ["PY", p.publishedAt.slice(0, 4)], ["DA", p.publishedAt.replaceAll("-", "/")], ["VL", p.volume], ["IS", p.issue], ["SP", p.pages], ["DO", p.doi], ["AN", p.pmid], ["UR", link(p)], ["DP", BRAND.name], ["N1", p.isRetracted ? "Retracted" : null],
  ];
  return [...f.filter(([, v]) => v).map(([k, v]) => `${k}  - ${v}`), "ER  - "].join("\r\n");
}
