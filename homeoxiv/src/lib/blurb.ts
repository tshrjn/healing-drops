import { BRAND } from "./brand";
import { vancouver } from "./cite";
import { paperHref } from "./format";
import { remedyMakers } from "./remedy-companies";
import { facts, silent } from "./quotes";
import { peopleIn } from "./sample";
import { caveatsOf, designWords, noComparison } from "./taxonomy";
import type { Paper } from "./types";

/** On a page about one paper, next to what the paper found. */
export const ADVICE = "Do not stop or delay treatment because of a paper here. Talk to a doctor.";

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

/** When the total is not known, the part of the sample that is, unless the summary says it already. */
export function partialSample(p: Paper): string | null {
  const s = p.summary, text = peopleIn(p) ? null : s?.sampleSize;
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
  return `${p.retractedTrial ? "Another report of this trial was retracted. " : ""}${noComparison(p) ? "No comparison group. " : ""}${remedyMakers(p) ? `${COMPANY} ` : ""}${b.label}: ${text} Not medical advice.`;
}

/** Its title, the kind of study, where it appeared, and any warning about it. */
/** In a few words, for places that show the paper without its page. The page says which company, and how. */
export const COMPANY = "The record names a company that makes or sells such remedies.";
const heading = (p: Paper) => [`${p.isRetracted ? "[Retracted] " : ""}${p.title}`, `${[designWords({ ...p, alone: noComparison(p), caveats: caveatsOf(p) }).join(", "), `${p.journal}, ${p.publishedAt.slice(0, 4)}`].join(". ")}.`, ...(p.retractedTrial ? ["Another report of this trial was retracted."] : [])];

/** What is sent when a paper is shared: enough to see what kind of study it is, who wrote the summary, and any warning. The link follows it. */
export function shareText(p: Paper): string {
  const text = p.isRetracted ? `${blurb(p)!.text} Not medical advice.` : p.summary ? `AI-generated summary, not medical advice: ${p.summary.tldr}` : "Not medical advice.";
  return [...heading(p), ...(remedyMakers(p) ? [COMPANY] : []), `\n${text}`].join("\n");
}

/** The summary as text to paste somewhere else. Everything a reader sees around it here goes along: who wrote it, from what, the kind and size of the study, its question and methods, its limits, what the check left open, who paid, and the reference. */
export function summaryText(p: Paper): string | null {
  const s = p.summary, open = s?.check?.notes ?? [], makers = remedyMakers(p), list = (l: string[]) => l.map((x) => `- ${x}`).join("\n");
  if (!s || p.isRetracted) return null;
  return [
    heading(p).join("\n"),
    `AI-generated summary, made from the ${s.basis === "full-text" ? "full paper" : "abstract only"}. It can contain mistakes. Not medical advice. ${ADVICE}\n${s.tldr}`,
    facts(p).map((f) => `${f.label}: ${(f.text ?? silent(p)).replace(/\.$/, "")}.${f.note ? ` ${f.note.replace(/\.$/, "")}.` : ""}`).join("\n"),
    `Findings: ${s.findings}`, ...(s.limitations.length ? [`Limits:\n${list(s.limitations)}`] : []),
    ...(open.length ? [`${open.length === 1 ? "One open point" : `${open.length} open points`} in this summary, from a second AI model that compared it with the ${s.basis === "full-text" ? "paper" : "abstract"}:\n${list(open)}`] : []),
    ["Funding and conflicts of interest, copied from the record of the paper:", `Funding: ${p.funding ?? "The record we hold does not state it."}`, `Conflicts of interest, as declared: ${p.conflicts ?? "The record we hold does not state them."}`, ...(makers ? [makers] : [])].join("\n"),
    `Question: ${s.question}`, `Methods: ${s.methods}`,
    `Reference: ${vancouver(p)}`, `${BRAND.name}: ${BRAND.url}${paperHref(p.id)}`,
  ].join("\n\n");
}
