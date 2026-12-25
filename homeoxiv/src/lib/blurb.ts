import { BRAND } from "./brand";
import { enrolsNobody } from "./summary";
import { noComparison, STUDY_TYPES } from "./taxonomy";
import type { Paper, StudyType } from "./types";

export type Blurb = { label: "AI summary" | "From the abstract" | null; text: string };
/** The short text under a title. The label says who wrote it, because a reader cannot tell an AI summary from an abstract by looking. */
export function blurb(p: Paper): Blurb | null {
  if (p.isRetracted) return { label: null, text: "The journal has withdrawn this paper. Its results should not be relied on or cited as evidence." };
  if (p.summary) return { label: "AI summary", text: p.summary.tldr };
  const text = p.abstract[0]?.text;
  return text ? { label: "From the abstract", text } : null;
}

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const NUMBER = new RegExp(`\\d[\\d,.]*|\\b(?:${WORDS.slice(1).join("|")}|single|several)\\b`, "gi");
/** "Seven", "7" and "4,183" as "7" and "4183". */
const numbers = (s: string) => (s.match(NUMBER) ?? []).map((n) => { const w = n.toLowerCase(), i = WORDS.indexOf(w); return w === "single" ? "1" : i > 0 ? `${i}` : w.replace(/[,.](?=\d{3})|[,.]$/g, ""); });

/**
 * On a phone a card leaves out the opening sentence of an AI summary, which names the design and the sample, when the tags above it
 * say both. What the authors report is never cut. The second part is what stays.
 */
export function parts(type: StudyType, participants: number | null, text: string): [string, string] {
  const lead = text.match(/^.*?[.)] (?=(?:The )?[Aa]uthors? )/)?.[0] ?? "";
  return participants !== null || (enrolsNobody(type) && !numbers(lead).length) ? [lead, text.slice(lead.length)] : ["", text];
}

/** When the total is not known, the part of the sample that is, unless the summary says it already. */
export function partialSample(p: Paper): string | null {
  const s = p.summary, text = s?.participants == null ? s?.sampleSize : null;
  if (!s || !text || p.isRetracted || /^not (stated|applicable|given)/i.test(text)) return null;
  const said = numbers(s.tldr), found = numbers(text);
  return found.length && !found.some((n) => said.includes(n)) ? text : null;
}

/** For search engines and shared links. An AI summary is never cut, because what is lost at the end is usually the result. */
export function description(p: Paper): string {
  const b = blurb(p);
  if (!b) return BRAND.description;
  if (!b.label) return `Retracted. ${b.text}`;
  const text = b.label === "From the abstract" && b.text.length > 180 ? `${b.text.slice(0, 177).replace(/\s+\S*$/, "")}...` : b.text;
  return `${noComparison(p) ? "No comparison group. " : ""}${b.label}: ${text} Not medical advice.`;
}

/** What is sent when a paper is shared: enough to see what kind of study it is, who wrote the summary, and any warning. The link follows it. */
export function shareText(p: Paper): string {
  const kind = [STUDY_TYPES[p.studyType].label, noComparison(p) && "no comparison group", `${p.journal}, ${p.publishedAt.slice(0, 4)}`].filter(Boolean).join(". ");
  const text = p.isRetracted ? blurb(p)!.text : p.summary ? `AI-generated summary, not medical advice: ${p.summary.tldr}` : "";
  return [`${p.isRetracted ? "[Retracted] " : ""}${p.title}`, `${kind}.`, ...(p.retractedTrial ? ["Another report of this trial was retracted."] : []), ...(text ? [`\n${text}`] : [])].join("\n");
}
