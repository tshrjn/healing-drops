export type StudyType =
  | "systematic-review" | "rct" | "clinical-trial" | "observational" | "case-report"
  | "laboratory" | "review" | "commentary" | "other";

export type AbstractSection = { label: string | null; text: string };
/** `family` is the surname as the source gives it, or null for a group. Files written before it was kept do not have it. */
export type PaperAuthor = { id: string; name: string; family?: string | null; orcid: string | null; institutionIds: string[] };
export type Institution = { id: string; name: string; country: string | null };
export type Figure = { url: string; caption: string; license: string; attribution: string };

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
  generatedAt: string;
};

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
  figure: Figure | null;
  /** Copied from the source record. Null means the record we hold does not say. */
  funding: string | null;
  conflicts: string | null;
  sourceUrl: string;
  summary: Summary | null;
};
