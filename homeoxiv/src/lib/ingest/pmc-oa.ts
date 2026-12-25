import { XMLParser } from "fast-xml-parser";
import { canUseFigure } from "../figures";
import { canShowFigure, canShowPdf, normalizeLicense } from "../license";
import { clip, isInterestsTitle, onlyInterests } from "../statements";
import { plain } from "../text";
import type { Figure, Paper } from "../types";

export const BUCKET = "https://pmc-oa-opendata.s3.amazonaws.com";
export type OaMeta = { pmcid: string; version: number; is_retracted?: boolean; license_code?: string | null; pdf_url?: string | null; xml_url?: string | null; media_urls?: string[] };

export const s3ToHttps = (u: string) => u.replace(/^s3:\/\/pmc-oa-opendata/, BUCKET).replace(/\?.*$/, "");

type Node = Record<string, unknown>;
// preserveOrder keeps mixed content ("found <i>no</i> effect") in reading order.
const parser = new XMLParser({ preserveOrder: true, ignoreAttributes: false, trimValues: false, processEntities: true, htmlEntities: true });
const tag = (n: Node) => Object.keys(n).find((k) => k !== ":@") ?? "";
const kids = (n: Node) => (Array.isArray(n[tag(n)]) ? (n[tag(n)] as Node[]) : []);
const attr = (n: Node, k: string) => (n[":@"] as Record<string, string> | undefined)?.[`@_${k}`];

function find(nodes: Node[], name: string, out: Node[] = []): Node[] {
  for (const n of nodes) {
    if (tag(n) === name) out.push(n);
    else find(kids(n), name, out);
  }
  return out;
}

/** Like `find`, but also looks inside a match, because declarations are nested in one another. */
function findAll(nodes: Node[], names: string[], out: Node[] = []): Node[] {
  for (const n of nodes) {
    if (names.includes(tag(n))) out.push(n);
    findAll(kids(n), names, out);
  }
  return out;
}

const SKIP = new Set(["table-wrap", "fig", "disp-formula", "ref-list", "supplementary-material", "alternatives"]);
function textOf(n: Node): string {
  if ("#text" in n) return String(n["#text"]);
  if (SKIP.has(tag(n))) return "";
  const inner = kids(n).map(textOf).join("");
  return ["p", "title", "sec", "list-item"].includes(tag(n)) ? `${inner.trim()}\n` : inner;
}

type FoundFigure = { file: string; /** "Figure 2" */ label: string; caption: string; license: string | null };
/** `figures` holds every figure this site could show, in the paper's order. Whether it does also depends on the paper. */
export type Jats = { body: string; figures: FoundFigure[]; funding: string | null; conflicts: string | null };

const BLOCKS = ["fn", "notes", "sec"];
const titleOf = (n: Node) => plain(kids(n).filter((k) => tag(k) === "title").map(textOf).join(" "));
const wordsOf = (n: Node) => plain(kids(n).filter((k) => !["title", "label"].includes(tag(k))).map(textOf).join(" "));
const typed = (n: Node, type: RegExp) => type.test(attr(n, `${tag(n)}-type`) ?? "");

/** In the body of a paper, "Disclosure" alone can be about what patients disclosed. There it counts only if it speaks of the authors and their ties. */
const VAGUE = /^\s*disclosures?\s*[.:]?\s*$/i, OF_AUTHORS = /\bauthors?\b[^.]*\b(?:financial|interests?|conflicts?|relationships?|disclos\w+)\b/i;
/** A block marked as competing interests can also hold ethics, consent and key messages, each under its own title. */
function interests(blocks: Node[], inBody: Set<Node>): string | null {
  for (const n of blocks.filter((b) => typed(b, /coi|conflict|competing/i))) {
    const titled = findAll(kids(n), BLOCKS).filter(titleOf);
    const kept = onlyInterests(titled.length ? titled.filter((k) => isInterestsTitle(titleOf(k))).map(wordsOf).join(" ") : wordsOf(n));
    if (kept) return kept;
  }
  return onlyInterests(blocks.filter((n) => isInterestsTitle(titleOf(n)) && (!inBody.has(n) || !VAGUE.test(titleOf(n)) || OF_AUTHORS.test(wordsOf(n)))).map(wordsOf).find(Boolean) ?? null);
}

export function readJats(xml: string): Jats {
  const doc = parser.parse(xml) as Node[];
  const blocks = findAll(doc, BLOCKS);
  const funding = plain(find(doc, "funding-statement").map(textOf).join(" ")) || blocks.filter((n) => typed(n, /financial|funding|supported/i)).map(wordsOf).find(Boolean);
  return {
    body: find(doc, "body").map((b) => textOf(b)).join("\n").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim(),
    figures: find(doc, "fig").flatMap((f) => readFigure(f) ?? []), funding: funding ? clip(funding) : null, conflicts: interests(blocks, new Set(findAll(find(doc, "body"), BLOCKS))),
  };
}

/** Null when the markup says, or hints, that the figure is someone else's. The article's own licence does not cover it then. */
function readFigure(fig: Node): FoundFigure | null {
  const href = findAll(kids(fig), ["graphic"]).map((g) => attr(g, "xlink:href")).find(Boolean);
  const caption = find(kids(fig), "caption");
  if (!href || findAll(kids(fig), ["attrib", "credit"]).length) return null;
  if (findAll(caption, ["xref"]).some((x) => attr(x, "ref-type") === "bibr")) return null;
  const own = findAll(kids(fig), ["permissions", "license", "copyright-statement", "copyright-holder"]);
  const license = own.length ? normalizeLicense([...findAll(own, ["license", "ext-link"]).map((n) => attr(n, "xlink:href")), own.map(textOf).join(" ")].filter(Boolean).join(" ")) : null;
  if (own.length && !canShowFigure(license)) return null;
  return { file: href.split("/").pop()!, label: plain(kids(fig).filter((k) => tag(k) === "label").map(textOf).join(" ")).replace(/[.:]$/, ""), caption: plain(caption.map((c) => kids(c).map(textOf).join(" ")).join(" ")), license };
}

export function applyOa(paper: Paper, meta: OaMeta, jats: Jats | null): Paper {
  const license = normalizeLicense(meta.license_code) ?? paper.license, isRetracted = paper.isRetracted || meta.is_retracted === true;
  const lead = paper.authors[0]?.name, attribution = `${lead ? `${lead}${paper.authors.length > 1 ? " et al." : ""}, ` : ""}${paper.journal}, ${paper.publishedAt.slice(0, 4)}`;
  const files = new Map((meta.media_urls ?? []).map(s3ToHttps).filter((u) => /\.(jpe?g|png|gif)$/i.test(u)).reverse().map((u) => [u.split("/").pop()!.replace(/\.[^.]+$/, ""), u]));
  const usable = license && canShowFigure(license) ? (jats?.figures ?? []).filter((f) => canUseFigure(f.caption, { ...paper, isRetracted })) : [];
  const [figure = null, ...moreFigures] = usable.flatMap((f): Figure[] => {
    const url = files.get(f.file.replace(/\.(jpe?g|png|gif|tiff?)$/i, ""));
    return url ? [{ url, ...(f.label ? { label: f.label } : {}), caption: clip(f.caption, 600), license: f.license ?? license!, attribution }] : [];
  });
  return {
    ...paper, license, figure, moreFigures: moreFigures.length ? moreFigures : undefined, isOpenAccess: true, isRetracted,
    funding: jats?.funding ?? paper.funding, conflicts: jats?.conflicts ?? paper.conflicts,
    pdfUrl: meta.pdf_url && canShowPdf(license) ? s3ToHttps(meta.pdf_url) : null,
  };
}

/** Reads the newest version of an open-access article. `get` returns null when a file is not there. */
export async function openArticle(pmcid: string, get: (url: string, maxAgeDays: number) => Promise<string | null>): Promise<{ meta: OaMeta; jats: Jats | null } | null> {
  const listing = await get(`${BUCKET}/?${new URLSearchParams({ "list-type": "2", prefix: `metadata/${pmcid}.` })}`, 30);
  const versions = [...(listing ?? "").matchAll(/<Key>(metadata\/PMC\d+\.(\d+)\.json)<\/Key>/g)].sort((a, b) => Number(b[2]) - Number(a[2]));
  const raw = versions.length ? await get(`${BUCKET}/${versions[0][1]}`, 30) : null;
  if (!raw) return null;
  const meta = JSON.parse(raw) as OaMeta;
  const xml = meta.xml_url ? await get(s3ToHttps(meta.xml_url), 365) : null;
  return { meta, jats: xml ? readJats(xml) : null };
}
/** Shorter than this is a stub, not a paper. */
export const hasFullText = (j: Jats | null): j is Jats => !!j && j.body.length > 1500;
