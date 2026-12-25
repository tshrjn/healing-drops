import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { canUseFigure } from "./figures";
import { onlyInterests } from "./statements";
import { aboutHomeopathy, otherMeaning, recheckStudy } from "./taxonomy";
import type { Paper } from "./types";

/** Changes when a paper is retracted or its text is corrected. */
export const sourceHash = (p: Paper) => createHash("sha256").update(JSON.stringify([p.title, p.abstract, p.isRetracted, p.isPreprint])).digest("hex").slice(0, 16);

/** A summary written from something the paper no longer says is dropped, so it is never shown and `summarize` writes a new one. */
function current(p: Paper): Paper {
  if (!p.summary) return p;
  const now = sourceHash(p);
  // Summaries made before fingerprints existed are trusted once, against the text beside them.
  if (!p.summary.sourceHash) return { ...p, summary: { ...p.summary, sourceHash: now } };
  return p.summary.sourceHash === now ? p : { ...p, summary: null };
}

/** A retracted paper keeps its notice and its record. Its results are not repeated here in any form. */
export const withheld = <T extends Paper>(p: T): T => (p.isRetracted && (p.summary || p.figure) ? { ...p, summary: null, figure: null } : p);

/** One paper per line, so a refresh gives a readable git diff. */
export function readPapers(file: string): Paper[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => {
    const p = JSON.parse(l) as Paper;
    p.journal = p.journal.replace(/ :/g, ":"); // library records put a space before a colon
    p.studyType = recheckStudy(p.studyType, p.title, p.abstract.map((s) => s.text).join(" "));
    // Older files do not say. They hold no keywords or subject headings either, so a fresh ingest decides this better.
    p.aboutHomeopathy ??= aboutHomeopathy(p.title, p.journal);
    if (otherMeaning(p.title)) p.aboutHomeopathy = false;
    // The rules for these get stricter over time, and the file may have been written before the latest ones.
    if (p.figure && !canUseFigure(p.figure.caption, p)) p.figure = null;
    p.conflicts = onlyInterests(p.conflicts);
    return withheld(current(p));
  });
}

/** Written to a temporary file first, so an interrupted run never leaves half a catalogue. */
export function writePapers(file: string, papers: Paper[]) {
  const sorted = [...papers].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  writeFileSync(`${file}.tmp`, sorted.map((p) => JSON.stringify(p)).join("\n") + "\n");
  renameSync(`${file}.tmp`, file);
}
