import { num } from "./format";
import { peopleIn } from "./sample";
import { CAVEATS, caveatsOf, noComparison, OUTCOMES, resultOf, studyLabel, studyNote, type Outcome } from "./taxonomy";
import type { Paper } from "./types";

const BY_AI = "Read from the paper by AI.";
export const ALONE_NOTE = "Nobody had a different treatment, or none, so a change cannot be put down to the treatment.";
export const MENTIONS_NOTE = "Homeopathy is in the abstract, but not in the title, journal, keywords or subject headings.";
export const resultNote = (r: Outcome) => `${r === "unclear" ? "The authors found too little to tell, or the source does not say how the groups compared." : "What the authors reported for their main outcome. It does not say whether the treatment works."} ${BY_AI}`;
export const sampleNote = (analysed?: boolean) => `${analysed ? "People whose results were analysed. More may have taken part." : "People who took part, or who were randomised."} ${BY_AI}`;
export const sampleLabel = (n: number, analysed?: boolean) => `n = ${num(n)}${analysed ? " analysed" : ""}`;
export const caveatNote = (c: keyof typeof CAVEATS) => `${CAVEATS[c].note}. ${BY_AI}`;

/** Every label at the top of a paper's page with what it means. The same words come up over a label under a mouse, which a finger and a keyboard never see. */
export function labelNotes(p: Paper): [label: string, note: string][] {
  const alone = noComparison(p), result = resultOf(p), people = peopleIn(p);
  return [
    [studyLabel(p.studyType, alone), studyNote(p.studyType, alone)],
    ...(alone ? [["No comparison group", ALONE_NOTE] as [string, string]] : []),
    ...caveatsOf(p).map((c): [string, string] => [CAVEATS[c].label, caveatNote(c)]),
    ...(result ? [[OUTCOMES[result].label, resultNote(result)] as [string, string]] : []),
    ...(people?.n ? [[sampleLabel(people.n, people.analysed), sampleNote(people.analysed)] as [string, string]] : []),
    ...(p.isPreprint ? [["Preprint, not peer reviewed", "The authors put it online themselves. No journal has had it checked by other researchers yet."] as [string, string]] : []),
    ...(p.aboutHomeopathy === false ? [["Only mentions homeopathy", MENTIONS_NOTE] as [string, string]] : []),
  ];
}
