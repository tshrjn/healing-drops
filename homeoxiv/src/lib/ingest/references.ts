import type { Cited } from "../references";
import { plain } from "../text";
import type { Paper } from "../types";

/** The parts of a reference, as far as the source has them apart. */
export type Parts = { authors: string[]; /** The source says that there are others. */ more?: boolean; title?: string; source?: string; publisher?: string; year?: string; volume?: string; issue?: string; pages?: string };

const stop = (s: string) => { const t = s.replace(/[\s,;:]+$/, ""); return !t || /[.?!]$/.test(t) ? t : `${t}.`; };
/** "Volume 21" and "(1)" are only the numbers. */
const number = (s: string | undefined) => s?.replace(/^\(?\s*(?:vol(?:ume)?|issue|no|nr)?\b\.?\s*/i, "").replace(/\)$/, "").trim();
/** The same form for every list: three authors at most, title, where and when. */
export function referenceText({ authors, more, title, source, publisher, year, volume, issue, pages }: Parts): string {
  const who = authors.length ? `${authors.slice(0, 3).join(", ")}${more || authors.length > 3 ? ", et al" : ""}` : "", at = number(issue), place = [number(volume) && `${number(volume)}${at ? `(${at})` : ""}`, pages].filter(Boolean).join(":");
  return [who, title, source, publisher, [year, place].filter(Boolean).join(";")].filter(Boolean).map((s) => stop(s!)).join(" ");
}

const doiOf = (s: string | undefined) => s?.trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "").replace(/[.,;]+$/, "").match(/^10\.\d{4,9}\/\S+$/)?.[0];
const pmidOf = (s: string | undefined) => s?.trim().match(/^\d{1,8}$/)?.[0];
/** Null when nothing is left to read. */
export function cited(text: string, ids: { doi?: string; pmid?: string }): Cited | null {
  const t = plain(text).replace(/\s+([.,;:)\]])/g, "$1").replace(/(?:\s*\b(?:doi|pmid|pmcid)\s*:?\s*)+[.;,]*$/i, "").trim(), doi = doiOf(ids.doi), pmid = pmidOf(ids.pmid);
  return t.length > 5 || doi || pmid ? { text: t.length > 600 ? `${t.slice(0, 599)}…` : t || (doi ?? `PubMed ${pmid}`), ...(doi ? { doi } : {}), ...(pmid ? { pmid } : {}) } : null;
}

/** One entry of Europe PMC's answer to /{source}/{id}/references. */
export type EpmcReference = { id?: string; source?: string; title?: string; authorString?: string; journalAbbreviation?: string; publicationTitle?: string; publisherName?: string; pubYear?: number | string; volume?: string; issue?: string; pageInfo?: string; doi?: string; unstructuredInformation?: string; citedOrder?: number };
export function fromEuropePmc(all: EpmcReference[]): Cited[] {
  return [...all].sort((a, b) => (a.citedOrder ?? 0) - (b.citedOrder ?? 0)).flatMap((r) => {
    const authors = (r.authorString ?? "").replace(/\.$/, "").split(/,\s*/).filter((a) => a && !/^et al/i.test(a));
    const text = r.title || r.journalAbbreviation || r.publicationTitle ? referenceText({ authors, more: /\bet al\b/i.test(r.authorString ?? ""), title: r.title, source: r.journalAbbreviation ?? r.publicationTitle, publisher: r.publisherName, year: r.pubYear ? String(r.pubYear) : undefined, volume: r.volume, issue: r.issue, pages: r.pageInfo }) : r.unstructuredInformation ?? "";
    return cited(text, { doi: r.doi, pmid: r.source === "MED" ? r.id : undefined }) ?? [];
  });
}

/** Joins each entry to the paper here that it names, by its number or its DOI. Titles are not compared, because a short one can stand inside another. */
export function joinHere(lists: Map<string, Cited[]>, papers: Paper[]): Map<string, Cited[]> {
  const byPmid = new Map<string, string>(), byDoi = new Map<string, string>();
  for (const p of papers) {
    for (const x of [p.pmid, ...(p.also ?? [])]) if (x) byPmid.set(x, p.id);
    if (p.doi) byDoi.set(p.doi.toLowerCase(), p.id);
  }
  return new Map([...lists].map(([id, refs]) => [id, refs.map(({ here: _, ...r }) => {
    const here = (r.pmid && byPmid.get(r.pmid)) || (r.doi && byDoi.get(r.doi.toLowerCase()));
    return here && here !== id ? { ...r, here } : r;
  })]));
}
