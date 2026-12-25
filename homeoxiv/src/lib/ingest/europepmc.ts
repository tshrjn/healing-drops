import { parseAffiliation } from "../affiliations";
import { normalizeLicense } from "../license";
import { aboutHomeopathy, classifyStudy, classifyTopics } from "../taxonomy";
import { journalName, plain, sentenceCase, slug } from "../text";
import type { AbstractSection, Institution, Paper, PaperAuthor } from "../types";

/** The parts of a Europe PMC `resultType=core` record that we read. */
export type EpmcRecord = {
  id: string; source: string; pmid?: string; pmcid?: string; doi?: string; title?: string; abstractText?: string;
  authorList?: { author?: EpmcAuthor[] };
  journalInfo?: { volume?: string; issue?: string; journal?: { title?: string } };
  journalTitle?: string; bookOrReportDetails?: { publisher?: string };
  pageInfo?: string; pubYear?: string; firstPublicationDate?: string;
  pubTypeList?: { pubType?: string[] | string };
  meshHeadingList?: { meshHeading?: { descriptorName?: string }[] };
  keywordList?: { keyword?: string[] };
  grantsList?: { grant?: { agency?: string; grantId?: string }[] };
  citedByCount?: number; isOpenAccess?: string; license?: string;
  /** Links between a paper and the notices about it. */
  commentCorrectionList?: { commentCorrection?: { id?: string; source?: string; reference?: string; type?: string }[] };
  fullTextUrlList?: { fullTextUrl?: { availabilityCode?: string; documentStyle?: string; url?: string }[] };
};
type EpmcAuthor = {
  fullName?: string; firstName?: string; lastName?: string; collectiveName?: string;
  authorId?: { type?: string; value?: string };
  authorAffiliationDetailsList?: { authorAffiliation?: { affiliation?: string }[] };
};

/**
 * Papers about homeopathy: the word is in the title, or in the keywords (which include MeSH terms).
 * Searching abstracts brings in general papers that mention it once. The two searches run separately,
 * because Europe PMC returns hundreds of thousands of unrelated records when they are joined with OR.
 */
const WORDS = ["homeopathy", "homoeopathy", "homeopathic", "homoeopathic"];
export const QUERIES = ["TITLE", "KW"].map((field) => `(${WORDS.map((w) => `${field}:"${w}"`).join(" OR ")}) AND (SRC:MED OR SRC:PPR OR SRC:PMC)`);

/**
 * Where the retraction of this paper was announced: at the journal when the record gives the notice's own DOI, otherwise on PubMed.
 * The same list also names comments, corrections and papers that this one retracts, so only one type counts.
 */
export function retractionNotice(r: EpmcRecord): Paper["retractionNotice"] {
  for (const n of r.commentCorrectionList?.commentCorrection ?? []) {
    if (!/^retraction ?in$/i.test(n.type?.trim() ?? "")) continue;
    const reference = plain(n.reference) || null, id = n.id?.trim() ?? "";
    const doi = reference?.match(/\b10\.\d{4,9}\/[^\s;,]+/)?.[0].replace(/[.)\]]+$/, "").toLowerCase();
    // Some journals put the notice in place of the paper, under the same number. That is the original record, not a notice of its own.
    if (doi && doi !== r.doi?.toLowerCase()) return { url: `https://doi.org/${doi}`, reference };
    if ((n.source ?? "MED") === "MED" && /^\d+$/.test(id) && id !== r.pmid) return { url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`, reference };
  }
  return null;
}

export function parseAbstract(raw: string | undefined): AbstractSection[] {
  if (!raw) return [];
  const parts = raw.split(/<h4>([\s\S]*?)<\/h4>/i);
  const out: AbstractSection[] = [];
  const lead = plain(parts[0]);
  if (lead) out.push({ label: null, text: lead });
  for (let i = 1; i < parts.length; i += 2) {
    const text = plain(parts[i + 1]);
    if (text) out.push({ label: plain(parts[i]).replace(/:$/, "") || null, text });
  }
  return out;
}

export function normalizeAuthors(authors: { name: string; family?: string | null; orcid: string | null; affiliations: string[] }[]) {
  const institutions = new Map<string, Institution>();
  const seen = new Set<string>();
  const out: PaperAuthor[] = [];
  for (const a of authors) {
    const id = a.orcid ?? slug(a.name);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const ids: string[] = [];
    for (const raw of a.affiliations) {
      const inst = parseAffiliation(plain(raw));
      if (!inst?.id) continue;
      if (!institutions.has(inst.id)) institutions.set(inst.id, inst);
      if (!ids.includes(inst.id)) ids.push(inst.id);
    }
    out.push({ id, name: a.name, ...(a.family === undefined ? {} : { family: a.family }), orcid: a.orcid, institutionIds: ids });
  }
  return { authors: out, institutions: [...institutions.values()] };
}

const fundersOf = (r: EpmcRecord) => [...new Set((r.grantsList?.grant ?? []).map((g) => plain(g.agency)).filter(Boolean))].join("; ") || null;

export function normalizeRecord(r: EpmcRecord): Paper | null {
  const title = sentenceCase(plain(r.title).replace(/^\[(.+)\]\.?$/, "$1").replace(/(?<!\.)\.$/, ""));
  const publishedAt = r.firstPublicationDate ?? (r.pubYear ? `${r.pubYear}-01-01` : null);
  if (!title || !publishedAt || !/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) return null;
  const pubTypes = [r.pubTypeList?.pubType ?? []].flat(), notice = retractionNotice(r);
  const abstract = parseAbstract(r.abstractText);
  const abstractText = abstract.map((s) => s.text).join(" ");
  const terms = [
    ...(r.meshHeadingList?.meshHeading ?? []).map((m) => m.descriptorName ?? ""),
    ...(r.keywordList?.keyword ?? []),
  ].filter(Boolean);
  const people = normalizeAuthors((r.authorList?.author ?? []).flatMap((a) => {
    const name = plain(a.collectiveName ?? (a.firstName && a.lastName ? `${a.firstName} ${a.lastName}` : a.fullName));
    if (!name) return [];
    const family = a.collectiveName ? null : plain(a.lastName);
    return [{
      name, ...(family === null || (family && name.endsWith(family)) ? { family } : {}),
      orcid: a.authorId?.type === "ORCID" ? a.authorId.value?.match(/\d{4}-\d{4}-\d{4}-\d{3}[\dX]/)?.[0] ?? null : null,
      affiliations: (a.authorAffiliationDetailsList?.authorAffiliation ?? []).map((x) => x.affiliation ?? ""),
    }];
  }));
  const id = r.pmid ?? r.pmcid ?? r.id;
  const journal = journalName(plain(r.journalInfo?.journal?.title ?? r.journalTitle ?? r.bookOrReportDetails?.publisher)) || (r.source === "PPR" ? "Preprint" : "Journal not given");
  const free = (r.fullTextUrlList?.fullTextUrl ?? []).find((u) => ["OA", "F"].includes(u.availabilityCode ?? "") && u.url?.startsWith("https://"));
  return {
    id, pmid: r.pmid ?? null, pmcid: r.pmcid ?? null, doi: r.doi?.toLowerCase() ?? null,
    title, abstract, abstractIsExcerpt: false,
    journal,
    volume: r.journalInfo?.volume ?? null, issue: r.journalInfo?.issue ?? null, pages: r.pageInfo ?? null,
    publishedAt,
    studyType: classifyStudy(pubTypes, title, abstractText, terms),
    aboutHomeopathy: aboutHomeopathy(title, journal, terms, abstractText),
    topics: classifyTopics(title, terms, abstractText),
    ...people,
    citedBy: r.citedByCount ?? 0,
    isPreprint: r.source === "PPR" || pubTypes.some((t) => /preprint/i.test(t)),
    isRetracted: !!notice || pubTypes.some((t) => /retracted publication/i.test(t)) || /^retracted\b/i.test(title),
    isOpenAccess: r.isOpenAccess === "Y",
    license: normalizeLicense(r.license),
    pdfUrl: null,
    fullTextUrl: r.pmcid ? `https://pmc.ncbi.nlm.nih.gov/articles/${r.pmcid}/` : free?.url ?? null,
    figure: null,
    funding: fundersOf(r), conflicts: null,
    sourceUrl: r.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/` : r.doi ? `https://doi.org/${r.doi}` : `https://europepmc.org/article/${r.source}/${r.id}`,
    retractionNotice: notice, summary: null,
  };
}
