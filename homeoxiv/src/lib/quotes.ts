import { figuresOf } from "./figures";
import { num } from "./format";
import { noComparison, OUTCOMES, resultDisputed, resultOf, studyLabel, studyNote } from "./taxonomy";
import type { Paper } from "./types";

export type Anchor = "abstract" | "summary" | "figure" | "pdf";
export type Fact = { label: string; text: string | null; note?: string };

/** The facts a reader checks first, as the summary shows them. No text means the source does not say, which is itself worth knowing. */
export function facts(p: Paper): Fact[] {
  const s = p.summary, result = resultOf(p);
  return [
    ...(result ? [{ label: "Main result", text: OUTCOMES[result].label, note: result === "unclear" ? "The authors found too little to tell, or the source does not say how the groups compared" : "In their own account. It does not say whether the treatment works" }] : resultDisputed(p) ? [{ label: "Main result", text: "Not labelled", note: "The second AI model questioned the label. See the open point below" }] : []),
    { label: "Study type", text: s?.studyDesign ?? studyLabel(p.studyType, noComparison(p)), note: studyNote(p.studyType, noComparison(p)) },
    ...(s ? [
      { label: "Sample size", text: s.sampleSize ?? (s.participants ? num(s.participants) : null) }, { label: "Blinding", text: s.blinding }, { label: "Compared with", text: s.control }, { label: "Primary outcome", text: s.primaryOutcome }] : []),
  ];
}
export const silent = (p: Paper) => `Not stated in the ${p.summary?.basis === "full-text" ? "paper" : "abstract"}`;

/** Every passage a reader can select in one part of the page, in the order the page shows it. A test holds the page to this. */
export function passages(p: Paper, anchor: Exclude<Anchor, "pdf">): string[] {
  if (anchor === "abstract") return [p.abstract.map((s) => `${s.label ? `${s.label}. ` : ""}${s.text}`).join("\n")];
  if (anchor === "figure") return figuresOf(p).map((f) => f.caption);
  const s = p.summary;
  if (!s) return [];
  return [
    [s.tldr, ...facts(p).flatMap((f) => [f.label, f.text ?? silent(p), f.note ?? ""])].join("\n"),
    ["Findings", s.findings, ...(s.limitations.length ? ["Limits", ...s.limitations] : [])].join("\n"),
    ["Question", s.question, "Methods", s.methods].join("\n"),
  ];
}

const squash = (s: string) => s.replace(/\s+/g, "");
/** Whether these words are on the page. Spacing is ignored, because a selection loses line breaks. The PDF's own words are not held here, so they cannot be checked. */
export const isQuoted = (p: Paper, anchor: Exclude<Anchor, "pdf">, quote: string) => !!squash(quote) && passages(p, anchor).some((t) => squash(t).includes(squash(quote)));
