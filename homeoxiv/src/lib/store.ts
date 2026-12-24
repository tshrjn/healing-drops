import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { Paper } from "./types";

/** One paper per line, so a refresh gives a readable git diff. */
export function readPapers(file: string): Paper[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Paper);
}

/** Written to a temporary file first, so an interrupted run never leaves half a catalogue. */
export function writePapers(file: string, papers: Paper[]) {
  const sorted = [...papers].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  writeFileSync(`${file}.tmp`, sorted.map((p) => JSON.stringify(p)).join("\n") + "\n");
  renameSync(`${file}.tmp`, file);
}
