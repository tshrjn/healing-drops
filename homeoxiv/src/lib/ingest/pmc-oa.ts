import { XMLParser } from "fast-xml-parser";
import { canShowFigure, canShowPdf, normalizeLicense } from "../license";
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

const SKIP = new Set(["table-wrap", "fig", "disp-formula", "ref-list", "supplementary-material", "alternatives"]);
function textOf(n: Node): string {
  if ("#text" in n) return String(n["#text"]);
  if (SKIP.has(tag(n))) return "";
  const inner = kids(n).map(textOf).join("");
  return ["p", "title", "sec", "list-item"].includes(tag(n)) ? `${inner.trim()}\n` : inner;
}

export type Jats = { body: string; figure: { file: string; caption: string } | null; funding: string | null; conflicts: string | null };

/** Statements are marked up in several ways, so look for the type attribute wherever it is used. */
function statement(doc: Node[], type: RegExp): string | null {
  for (const name of ["fn", "notes", "sec"]) for (const n of find(doc, name)) {
    if (!type.test(attr(n, `${name}-type`) ?? "")) continue;
    const text = plain(kids(n).filter((k) => !["title", "label"].includes(tag(k))).map(textOf).join(" "));
    if (text) return text.slice(0, 1200);
  }
  return null;
}

export function readJats(xml: string): Jats {
  const doc = parser.parse(xml) as Node[];
  const funding = plain(find(doc, "funding-statement").map(textOf).join(" ")).slice(0, 1200) || statement(doc, /financial|funding|supported/i);
  const conflicts = statement(doc, /coi|conflict|competing/i);
  const found = readBody(doc);
  return { ...found, funding, conflicts };
}

function readBody(doc: Node[]): Pick<Jats, "body" | "figure"> {
  const body = find(doc, "body").map((b) => textOf(b)).join("\n").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
  for (const fig of find(doc, "fig")) {
    const href = find(kids(fig), "graphic").map((g) => attr(g, "xlink:href")).find(Boolean);
    if (!href) continue;
    const caption = plain(find(kids(fig), "caption").map((c) => kids(c).map(textOf).join(" ")).join(" "));
    // A figure credited to someone else is not covered by the article's own licence.
    if (/permission|copyright|©|reproduced|courtesy|adapted from|reprinted/i.test(caption)) continue;
    // Patient photographs should not become thumbnails, whatever the licence says.
    if (/photograph|\bphotos?\b|patient|lesion|before (and|&|treatment)|after treatment|clinical (picture|image|presentation)/i.test(caption)) continue;
    return { body, figure: { file: href.split("/").pop()!, caption } };
  }
  return { body, figure: null };
}

export function applyOa(paper: Paper, meta: OaMeta, jats: Jats | null): Paper {
  const license = normalizeLicense(meta.license_code) ?? paper.license;
  let figure: Figure | null = null;
  if (jats?.figure && license && canShowFigure(license)) {
    const stem = jats.figure.file.replace(/\.(jpe?g|png|gif|tiff?)$/i, "");
    const url = (meta.media_urls ?? []).map(s3ToHttps).find((u) => {
      const f = u.split("/").pop()!;
      return /\.(jpe?g|png|gif)$/i.test(f) && f.replace(/\.[^.]+$/, "") === stem;
    });
    const lead = paper.authors[0]?.name;
    if (url) figure = { url, caption: jats.figure.caption.slice(0, 600), license, attribution: `${lead ? `${lead}${paper.authors.length > 1 ? " et al." : ""}, ` : ""}${paper.journal}, ${paper.publishedAt.slice(0, 4)}` };
  }
  return {
    ...paper, license, figure, isOpenAccess: true,
    funding: jats?.funding ?? paper.funding, conflicts: jats?.conflicts ?? paper.conflicts,
    isRetracted: paper.isRetracted || meta.is_retracted === true,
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
