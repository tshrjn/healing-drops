import { normalizeRecord, type EpmcRecord } from "../../src/lib/ingest/europepmc";
import type { Paper, Summary } from "../../src/lib/types";

/** FIXTURES. Every paper, person and institution here is invented. Never load these into a real database. */
const person = (first: string, last: string, place?: string, orcid?: string) => ({
  firstName: first, lastName: last, ...(orcid ? { authorId: { type: "ORCID", value: orcid } } : {}),
  authorAffiliationDetailsList: { authorAffiliation: place ? [{ affiliation: place }] : [] },
});
const A = "Alpha University, Berlin, Germany", B = "Beta Hospital, Delhi, India";
const make = (n: number, title: string, date: string, extra: Partial<EpmcRecord>): Paper => normalizeRecord({
  id: String(n), source: "MED", pmid: String(n), title, firstPublicationDate: date,
  journalInfo: { journal: { title: "Fixture Journal" } }, abstractText: `Invented abstract number ${n}.`, ...extra,
})!;

const summary = (reportedResult: Summary["reportedResult"]): Summary => ({
  tldr: "FIXTURE: an invented survey of 40 invented people.", studyDesign: "Survey", sampleSize: "40 participants", participants: 40, blinding: null, control: "Placebo", primaryOutcome: null,
  question: "Invented question.", methods: "Invented methods.", findings: "Invented findings.", limitations: ["Invented limit."], reportedResult,
  basis: "abstract", model: "fixture", sourceHash: "", promptVersion: 0, generatedAt: "2025-01-01T00:00:00.000Z",
  check: { model: "fixture", version: 0, checkedAt: "2025-01-01T00:00:00.000Z", rewritten: false, notes: [] },
});

export const fixturePapers: Paper[] = [
  make(9001, "Homoeopathy for asthma: a randomised trial", "2025-01-10", { citedByCount: 5, doi: "10.9999/hx.9001", pmcid: "PMC7001", isOpenAccess: "Y", authorList: { author: [person("Ana", "Exemplo", A, "0000-0000-0000-0001"), person("Bo", "Sample", B)] } }),
  { ...make(9002, "Asthma and allergy survey", "2024-06-01", { citedByCount: 50, authorList: { author: [person("Ana", "Exemplo", A)] } }), summary: summary("no-difference") },
  make(9003, "Eczema: a case report", "2023-03-01", { doi: "10.9999/hx.9003", authorList: { author: [person("Cy", "Muster", B)] } }),
  { ...make(9004, "Eczema in children: systematic review", "2010-03-01", { abstractText: "", citedByCount: 200, meshHeadingList: { meshHeading: [{ descriptorName: "Homeopathy" }] }, authorList: { author: [person("Ana", "Exemplo", B)] } }), summary: { ...summary("no-difference"), tldr: "FIXTURE: an invented review of five invented trials.", sampleSize: "5 trials", participants: null } },
  make(9005, "Retracted: warts and 100% dilution", "2022-01-01", { doi: "10.9999/hx.9005", abstractText: "", keywordList: { keyword: ["Homöopathie"] }, pubTypeList: { pubType: ["Retracted Publication"] } }),
  { ...make(9006, "Stability of a homeopathic dilution over time", "2015-01-01", { journalInfo: { journal: { title: "Second Journal : the journal of an invented faculty" } }, authorList: { author: [person("Di", "Prova", "Central Council for Research in Homoeopathy, New Delhi, India")] } }), pdfUrl: "https://example.org/9006.pdf", funding: "Laboratoires Boiron" },
];
