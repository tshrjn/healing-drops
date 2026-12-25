import { blurb, partialSample, type Blurb } from "./blurb";
import { caveatOf, noComparison, resultOf, type Caveat, type Outcome } from "./taxonomy";
import type { Paper } from "./types";

/** What a list shows of a paper, and nothing else. It is worked out when the catalogue is loaded, so a list never reads whole papers. */
export type Card = Pick<Paper, "id" | "pmid" | "doi" | "title" | "journal" | "publishedAt" | "studyType" | "aboutHomeopathy" | "isPreprint" | "isRetracted" | "citedBy"> & {
  authors: { id: string; name: string }[]; authorCount: number; places: { id: string; name: string }[]; placeCount: number;
  figure: string | null; hasPdf: boolean; participants: number | null; /** What is known of the sample when the total is not. */ sample?: string; /** No comparison group. */ alone: boolean; /** What sets a randomised trial apart from a double-blind one against placebo. */ caveat?: Caveat; /** What the authors report, for studies that can show it. */ result?: Outcome; blurb: Blurb | null;
  /** Another report of the same trial was retracted. */ retractedTrial?: true;
  /** Ids. Cards made before they were added do not have them. */ topics?: string[];
  /** In search results only: the part of the abstract that matched, when nothing else on the card shows why the paper was found. */
  match?: string;
};

export const cardOf = (p: Paper): Card => ({
  id: p.id, pmid: p.pmid, doi: p.doi, title: p.title, journal: p.journal, publishedAt: p.publishedAt, studyType: p.studyType, aboutHomeopathy: p.aboutHomeopathy,
  isPreprint: p.isPreprint, isRetracted: p.isRetracted, citedBy: p.citedBy,
  authors: p.authors.slice(0, 3).map(({ id, name }) => ({ id, name })), authorCount: p.authors.length, places: p.institutions.slice(0, 1).map(({ id, name }) => ({ id, name })), placeCount: p.institutions.length,
  figure: p.isRetracted ? null : p.figure?.url ?? null, hasPdf: !!p.pdfUrl, participants: p.isRetracted ? null : p.summary?.participants ?? null, sample: partialSample(p) ?? undefined, alone: noComparison(p), caveat: caveatOf(p) ?? undefined, result: resultOf(p) ?? undefined, blurb: short(blurb(p)), retractedTrial: p.retractedTrial ? true : undefined,
  topics: p.topics.length ? p.topics : undefined,
});

/** An abstract is cut to what two or three lines can hold. An AI summary is never cut. */
const short = (b: Blurb | null) => (b?.label === "From the abstract" && b.text.length > 420 ? { ...b, text: `${b.text.slice(0, 420).replace(/\s+\S*$/, "")}...` } : b);
