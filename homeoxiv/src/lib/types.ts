export type StudyType =
  | "systematic-review" | "rct" | "clinical-trial" | "observational" | "case-report"
  | "laboratory" | "review" | "protocol" | "commentary" | "other";

export type AbstractSection = { label: string | null; text: string };
/** `family` is the surname as the source gives it, or null for a group. Files written before it was kept do not have it. */
export type PaperAuthor = { id: string; name: string; family?: string | null; orcid: string | null; institutionIds: string[] };
export type Institution = { id: string; name: string; country: string | null };
export type Figure = { url: string; /** "Figure 2". Files from before it was kept do not have it. */ label?: string; caption: string; license: string; attribution: string };

export type Summary = {
  tldr: string;
  studyDesign: string;
  sampleSize: string | null;
  /** The number on its own, for the chip on the card. */
  participants: number | null;
  blinding: string | null;
  control: string | null;
  primaryOutcome: string | null;
  question: string;
  methods: string;
  findings: string;
  limitations: string[];
  /** What the authors report for their main outcome. Never our own efficacy verdict. */
  reportedResult: "favours-homeopathy" | "no-difference" | "mixed" | "favours-comparator" | "not-applicable" | "unclear";
  basis: "abstract" | "full-text";
  model: string;
  promptVersion: number;
  /** Fingerprint of the title, abstract and status the summary was written from. */
  sourceHash: string;
  /** Fingerprint of the full text, when it was read. */
  fullTextHash?: string | null;
  generatedAt: string;
  /** Set when a second model compared every statement with the source and found nothing serious. Summaries written before that step do not have it. */
  check?: SummaryCheck;
};

export type SummaryCheck = { model: string; version: number; checkedAt: string; /** Whether the first version failed and this is the second. */ rewritten: boolean; /** Small gaps the checker noted. */ notes: string[] };

export type Paper = {
  id: string;
  pmid: string | null;
  pmcid: string | null;
  doi: string | null;
  title: string;
  abstract: AbstractSection[];
  /** True when the source gave us only an excerpt of the abstract. */
  abstractIsExcerpt: boolean;
  journal: string;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  publishedAt: string; // YYYY-MM-DD
  studyType: StudyType;
  /** False when homeopathy is only mentioned in the abstract. Never depends on what the paper found. */
  aboutHomeopathy: boolean;
  topics: string[];
  authors: PaperAuthor[];
  institutions: Institution[];
  citedBy: number;
  isPreprint: boolean;
  isRetracted: boolean;
  isOpenAccess: boolean;
  license: string | null;
  /** Set only when the licence lets us show the PDF inside the site. */
  pdfUrl: string | null;
  /** Free full text elsewhere, whatever the licence. */
  fullTextUrl: string | null;
  /** The first one that may be shown, which also stands on the card. */
  figure: Figure | null;
  /** The others, in the order of the paper. */
  moreFigures?: Figure[];
  /** Copied from the source record. Null means the record we hold does not say. */
  funding: string | null;
  conflicts: string | null;
  sourceUrl: string;
  /** Ids of other records of this same paper. Their addresses lead here. */
  also?: string[];
  /** Fingerprint of the full text we last fetched, if we may use it. */
  fullTextHash?: string | null;
  /** Where the retraction was announced. Null when the source does not say, or the paper stands. */
  retractionNotice?: { url: string; reference: string | null } | null;
  /**
   * Set when another report of the same trial was retracted. `report` is that paper here, or the notice about it. `number` is the registration
   * that both belong to, or null when they were joined by their title and authors. Worked out when the file is read.
   */
  retractedTrial?: { number: string | null; report: string } | null;
  summary: Summary | null;
};

/** The day on which `ingest` last asked Europe PMC and PubMed, and how many papers neither could then tell anything about. */
export type Sources = { checked: string; missed: number };
