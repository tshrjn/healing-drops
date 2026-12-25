import { BRAND } from "./brand";
import type { Paper } from "./types";

export type Blurb = { label: "AI summary" | "From the abstract" | null; text: string };
/** The short text under a title. The label says who wrote it, because a reader cannot tell an AI summary from an abstract by looking. */
export function blurb(p: Paper): Blurb | null {
  if (p.isRetracted) return { label: null, text: "The journal has withdrawn this paper. Its results should not be relied on or cited as evidence." };
  if (p.summary) return { label: "AI summary", text: p.summary.tldr };
  const text = p.abstract[0]?.text;
  return text ? { label: "From the abstract", text } : null;
}

/** For search engines and shared links. An AI summary is never cut, because what is lost at the end is usually the result. */
export function description(p: Paper): string {
  const b = blurb(p);
  if (!b) return BRAND.description;
  if (b.label !== "From the abstract") return b.label ? `${b.label}: ${b.text}` : `Retracted. ${b.text}`;
  const text = b.text.length > 180 ? `${b.text.slice(0, 177).replace(/\s+\S*$/, "")}...` : b.text;
  return `${b.label}: ${text}`;
}
