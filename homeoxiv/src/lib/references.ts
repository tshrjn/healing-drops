import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** One entry of a paper's reference list, as text to read, with the numbers that lead to it. `here` is that paper on this site. */
export type Cited = { text: string; doi?: string; pmid?: string; here?: string };
/** By paper. An empty list means that the source was asked and had none. */
export type ReferenceLists = Map<string, Cited[]>;

/**
 * A line is the paper, the papers here that it cites, and its list, with a tab between them. So the papers that cite one another are known
 * without reading every list. JSON never holds a bare tab.
 */
export const referenceLine = (id: string, refs: Cited[]) => [id, [...new Set(refs.flatMap((r) => r.here ?? []))].join(","), JSON.stringify(refs)].join("\t");

export function readReferences(file: string): ReferenceLists {
  return new Map(!existsSync(file) ? [] : readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => { const [id, , refs] = l.split("\t"); return [id, JSON.parse(refs) as Cited[]]; }));
}

type Held = { lists: Map<string, string>; citing: Map<string, string[]>; /** How many lists have anything in them. */ n: number };
let held: Held | null = null;
/** The file comes with the site and changes only with it, so it is read once. */
function read(): Held {
  if (held) return held;
  const file = join(process.cwd(), "data/references.tsv"), lists: Held["lists"] = new Map(), citing: Held["citing"] = new Map();
  for (const line of existsSync(file) ? readFileSync(file, "utf8").split("\n") : []) {
    const [id, here, refs] = line.split("\t");
    if (!refs) continue;
    lists.set(id, refs);
    for (const x of here ? here.split(",") : []) citing.set(x, [...(citing.get(x) ?? []), id]);
  }
  return (held = { lists, citing, n: [...lists.values()].filter((l) => l !== "[]").length });
}

/** What this paper cites, in its own order. Empty when the source gave no list. */
export const referencesOf = (id: string): Cited[] => JSON.parse(read().lists.get(id) ?? "[]") as Cited[];
/** The papers here whose reference list names this one. */
export const citedHereBy = (id: string): string[] => read().citing.get(id) ?? [];
export const listsHeld = () => read().n;
export type Citing = { by: number; references: number };
export const citingOf = (id: string): Citing => ({ by: citedHereBy(id).length, references: referencesOf(id).length });
