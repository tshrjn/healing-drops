import { XMLParser } from "fast-xml-parser";
import { normalizeRecord, type EpmcRecord } from "./europepmc";
import { onlyInterests } from "../statements";
import { plain } from "../text";
import type { Paper } from "../types";

const parser = new XMLParser({
  ignoreAttributes: false, parseTagValue: false, processEntities: true, htmlEntities: true,
  // Titles and abstracts hold inline markup, so they are kept as raw text.
  stopNodes: ["*.ArticleTitle", "*.AbstractText", "*.VernacularTitle"],
  isArray: (n) => ["PubmedArticle", "Author", "AffiliationInfo", "Identifier", "AbstractText", "PublicationType", "ArticleId", "MeshHeading", "Keyword", "ArticleDate", "CommentsCorrections"].includes(n),
});
const text = (v: unknown): string => (v == null ? "" : typeof v === "object" ? String((v as Record<string, unknown>)["#text"] ?? "") : String(v));
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/* eslint-disable @typescript-eslint/no-explicit-any */
function isoDate(d: any): string | null {
  const y = text(d?.Year) || text(d?.MedlineDate).slice(0, 4);
  if (!/^\d{4}$/.test(y)) return null;
  const m = text(d?.Month);
  const month = /^\d+$/.test(m) ? Number(m) : MONTHS.indexOf(m.slice(0, 3).toLowerCase()) + 1 || 1;
  return `${y}-${String(month).padStart(2, "0")}-${(text(d?.Day) || "1").padStart(2, "0")}`;
}

/** PubMed often has a paper days before Europe PMC. It is mapped to the same record shape, so one normaliser serves both. */
export function parsePubmed(xml: string): Paper[] {
  const articles: any[] = parser.parse(xml)?.PubmedArticleSet?.PubmedArticle ?? [];
  return articles.flatMap((a) => {
    const c = a.MedlineCitation, art = c?.Article;
    const pmid = text(c?.PMID);
    if (!pmid || !art) return [];
    const ids: any[] = a.PubmedData?.ArticleIdList?.ArticleId ?? [];
    const idOf = (t: string) => text(ids.find((i) => i["@_IdType"] === t)) || undefined;
    const rec: EpmcRecord = {
      id: pmid, source: "MED", pmid, pmcid: idOf("pmc"), doi: idOf("doi"),
      title: text(art.ArticleTitle),
      abstractText: (art.Abstract?.AbstractText ?? []).map((s: any) => (s?.["@_Label"] ? `<h4>${s["@_Label"]}</h4>` : "") + text(s)).join(" "),
      authorList: { author: (art.AuthorList?.Author ?? []).map((p: any) => ({
        firstName: text(p.ForeName) || undefined, lastName: text(p.LastName) || undefined, fullName: text(p.LastName) || undefined,
        collectiveName: text(p.CollectiveName) || undefined,
        authorId: (() => { const o = (p.Identifier ?? []).find((i: any) => i["@_Source"] === "ORCID"); return o ? { type: "ORCID", value: text(o) } : undefined; })(),
        authorAffiliationDetailsList: { authorAffiliation: (p.AffiliationInfo ?? []).map((x: any) => ({ affiliation: text(x.Affiliation) })) },
      })) },
      journalInfo: { volume: text(art.Journal?.JournalIssue?.Volume) || undefined, issue: text(art.Journal?.JournalIssue?.Issue) || undefined, journal: { title: text(art.Journal?.Title) } },
      pageInfo: text(art.Pagination?.MedlinePgn) || undefined,
      firstPublicationDate: isoDate(art.ArticleDate?.[0]) ?? isoDate(art.Journal?.JournalIssue?.PubDate) ?? undefined,
      pubTypeList: { pubType: (art.PublicationTypeList?.PublicationType ?? []).map(text) },
      meshHeadingList: { meshHeading: (c.MeshHeadingList?.MeshHeading ?? []).map((m: any) => ({ descriptorName: text(m.DescriptorName) })) },
      keywordList: { keyword: [c.KeywordList ?? []].flat().flatMap((k: any) => k.Keyword ?? []).map(text) },
    };
    // PubMed writes "RetractionIn" where Europe PMC writes "Retraction in".
    rec.commentCorrectionList = { commentCorrection: (c.CommentsCorrectionsList?.CommentsCorrections ?? []).map((x: any) => ({ id: text(x.PMID) || undefined, source: "MED", reference: text(x.RefSource) || undefined, type: String(x["@_RefType"] ?? "") })) };
    rec.grantsList = { grant: [art.GrantList?.Grant ?? []].flat().map((g: any) => ({ agency: text(g.Agency) })) };
    const p = normalizeRecord(rec);
    return p ? [{ ...p, conflicts: onlyInterests(plain(text(c.CoiStatement))) }] : [];
  });
}
