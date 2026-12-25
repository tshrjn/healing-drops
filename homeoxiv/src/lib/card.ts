import { blurb, partialSample, type Blurb } from "./blurb";
import { groupsIn, subjectIn, type Subject } from "./drawing";
import { cardFigure } from "./figures";
import { num } from "./format";
import { peopleIn } from "./sample";
import { remedyMakers } from "./remedy-companies";
import { againstOf, CAVEATS, caveatsIn, caveatsOf, isCorrection, noComparison, OUTCOMES, pooled, resultOf, studyLabel, TOPIC_BY_ID, underRetraction, type Against, type Caveat, type Outcome } from "./taxonomy";
import type { Paper } from "./types";

/** What a list shows of a paper, and nothing else. It is worked out when the catalogue is loaded, so a list never reads whole papers. */
export type Card = Pick<Paper, "id" | "pmid" | "doi" | "title" | "journal" | "publishedAt" | "studyType" | "aboutHomeopathy" | "isPreprint" | "isRetracted" | "citedBy"> & {
  authors: { id: string; name: string }[]; authorCount: number; places: { id: string; name: string }[]; placeCount: number;
  /** Not a flow chart, so a paper can have figures and none here. */ figure: string | null; /** Its page shows at least one. */ pictured?: true; hasPdf: boolean; participants: number | null; /** They are only those whose results were analysed. */ analysed?: true; /** What is known of the sample when the total is not. */ sample?: string; /** No comparison group. */ alone: boolean; /** All that sets a randomised trial apart from a double-blind one against placebo. */ caveats?: Caveat[]; /** On cards made before that: the first of them. */ caveat?: Caveat; /** What the authors report, for studies that can show it. */ result?: Outcome; blurb: Blurb | null;
  /** What it was compared with. */ against?: Against; /** How many studies a systematic review took in. */ pooled?: { n: number; of: string };
  /** The summary was made from the full paper. */ fullText?: true;
  /** The sizes of the compared groups, when they are on record and add up to everybody. */ groups?: number[]; /** What laboratory work was done in, when that is on record. */ subject?: Subject;
  /** Another report of the same trial was retracted. */ retractedTrial?: true;
  /** A maker of the medicines paid for it, gave the medicine, employs an author, or is named in what an author declares. */ company?: true;
  /** A correction or a retraction notice, which no count of papers includes. */ notice?: true;
  /** Ids. Cards made before they were added do not have them. */ topics?: string[];
  /** In search results only: the part of the abstract that matched, when nothing else on the card shows why the paper was found, or of another text of the record. */
  match?: string;
  matchIn?: "funding" | "conflicts" | "summary";
};

export const cardOf = (p: Paper): Card => ({
  id: p.id, pmid: p.pmid, doi: p.doi, title: p.title, journal: p.journal, publishedAt: p.publishedAt, studyType: p.studyType, aboutHomeopathy: p.aboutHomeopathy,
  isPreprint: p.isPreprint, isRetracted: p.isRetracted, citedBy: p.citedBy,
  authors: p.authors.slice(0, 3).map(({ id, name }) => ({ id, name })), authorCount: p.authors.length, places: p.institutions.slice(0, 1).map(({ id, name }) => ({ id, name })), placeCount: p.institutions.length,
  figure: p.isRetracted ? null : cardFigure(p)?.url ?? null, pictured: (!p.isRetracted && !!p.figure) || undefined, hasPdf: !!p.pdfUrl, participants: peopleIn(p)?.n ?? null, analysed: peopleIn(p)?.analysed || undefined, sample: partialSample(p) ?? undefined, alone: noComparison(p), caveats: some(caveatsOf(p)), result: resultOf(p) ?? undefined, against: againstOf(p) ?? undefined, pooled: pooled(p) ?? undefined, groups: groupsOf(p) ?? undefined, fullText: (!p.isRetracted && p.summary?.basis === "full-text") || undefined, subject: (p.studyType === "laboratory" && !p.isRetracted && subjectIn(p.summary?.studyDesign, p.title)) || undefined, blurb: short(blurb(p)), retractedTrial: p.retractedTrial ? true : undefined, company: remedyMakers(p) ? true : undefined, notice: isCorrection(p.title) || undefined,
  topics: some(p.topics),
});
const some = <T>(list: T[]) => (list.length ? list : undefined);

/** Only of a study that compares people, so that men and women, or the towns of a survey, are not drawn as if they had been. */
const groupsOf = (p: Paper) => (underRetraction(p) || noComparison(p) || !(p.studyType === "rct" || againstOf(p)) ? null : groupsIn(p.summary?.sampleSize, peopleIn(p)?.n));

/** An abstract is cut to what two or three lines can hold. An AI summary is never cut. */
const short = (b: Blurb | null) => (b?.label === "From the abstract" && b.text.length > 420 ? { ...b, text: `${b.text.slice(0, 420).replace(/\s+\S*$/, "")}...` } : b);

const AGAINST: Record<Against, string> = { "blind-placebo": "Double-blind, placebo", blind: "Double-blind", placebo: "Compared with placebo", group: "With a comparison" };
const PLAINLY: Partial<Record<Paper["studyType"], string>> = { laboratory: "Not in people", protocol: "No results yet", commentary: "Not a study", "systematic-review": "Appraises other studies" };
/** What sort of study it is, where the label alone does not say it: "Not in people". A review says how many studies it took in instead. */
const plainly = (p: Card): string[] => (underRetraction(p) || p.alone || caveatsIn(p).length || (p.studyType === "systematic-review" && (p.participants || p.pooled)) ? [] : [PLAINLY[p.studyType] ?? []].flat());
/** The same facts as words, for a card where a figure of the paper takes the place of the drawing. The number of people has a label of its own. */
export const besideFigure = (p: Card): string[] => [...(p.pooled && !p.participants && !p.isRetracted ? [`${num(p.pooled.n)} ${p.pooled.of}`] : []), ...plainly(p)];
const WHERE: Record<Subject, string> = { animals: "Study in animals", plants: "Study in plants", cells: "Study in cells" };
export type Tile = { count: [string, string] | null; /** What it is, in words, when there is nothing to count. */ kind: string | null; lines: string[]; /** The first line is a warning. */ warn: boolean; /** In full, and the part of it to stand out. */ result: [string, string] | null; /** The sizes of what was counted: one for everybody, or one for each compared group. */ groups: number[] | null };
/** The words on the drawing of a study, and what it draws. Each is a fact we hold, and what we do not know is left out. */
export function tileOf(p: Card): Tile {
  const count: Tile["count"] = p.participants ? [num(p.participants), `${p.participants === 1 ? "person" : "people"}${p.analysed ? " analysed" : ""}`] : p.pooled ? [num(p.pooled.n), p.pooled.of] : null;
  const caveats = caveatsIn(p), lines = p.isRetracted ? ["Withdrawn by the journal"] : p.retractedTrial ? ["Linked to a retraction"] : p.alone ? ["No comparison group"] : caveats.length ? caveats.map((c) => `${CAVEATS[c].label}${c !== "no-placebo" && p.against === "placebo" ? ", placebo" : ""}`)
    : [...plainly(p), ...(p.against ? [AGAINST[p.against]] : [])];
  const kind = count || p.isRetracted ? null : p.subject ? WHERE[p.subject] : p.studyType === "laboratory" ? "Laboratory study" : p.studyType === "other" ? "Other paper" : studyLabel(p.studyType, p.alone);
  const topic = TOPIC_BY_ID.get(p.topics?.[0] ?? "");
  if (kind && !lines.length && topic) lines.push(topic.name);
  return { count, kind, lines, warn: underRetraction(p) || p.alone, result: p.result ? (p.result === "unclear" ? ["Result:", "unclear"] : ["Authors report", OUTCOMES[p.result].label.replace("Authors report ", "")]) : null, groups: count ? p.groups ?? [p.participants || p.pooled!.n] : null };
}
