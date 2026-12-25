/**
 * Writes AI summaries into the catalogue. One model writes, a stronger one checks every statement against the paper, and a
 * summary that still fails after one rewrite is left out, or the earlier one is kept if the paper has one that stands. What the checker said about each paper goes to data/summary-checks.json.
 *
 *   npm run summarize -- --dry-run                 count what would be done, call nothing
 *   npm run summarize -- --limit 20                try a few first
 *   npm run summarize -- --ids 34977136,37805577   only these, even if they are done
 *   npm run summarize -- --writer claude-haiku-5-5 --checker claude-opus-5-5
 *   npm run summarize -- --command "node ask.mjs"  call the models through a program of your own (see ask.ts)
 *   npm run summarize -- --fresh                   ask again instead of reusing kept replies
 *
 * Without --command it uses the Message Batches API and needs ANTHROPIC_API_KEY.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { CHECK_MODEL, CHECK_VERSION, stillStands, summarise, type Objection } from "../src/lib/factcheck";
import { fullTextHash, readPapers, sourceHash, writePapers } from "../src/lib/store";
import { canSummarize, canUseFullText, contradictsRecord, PROMPT_VERSION, SUMMARY_MODEL } from "../src/lib/summary";
import type { Paper } from "../src/lib/types";
import { viaBatches, viaCommand } from "./ask";

const { values: args } = parseArgs({ options: {
  limit: { type: "string", default: "100000" }, ids: { type: "string" }, "dry-run": { type: "boolean", default: false }, fresh: { type: "boolean", default: false },
  file: { type: "string", default: "data/papers.ndjson" }, log: { type: "string", default: "data/summary-checks.json" },
  writer: { type: "string", default: SUMMARY_MODEL }, checker: { type: "string", default: CHECK_MODEL }, command: { type: "string" }, parallel: { type: "string", default: "4" },
} });
type Entry = { result: "passed" | "passed after a rewrite" | "left out" | "earlier one kept"; writer: string; checker: string; promptVersion: number; checkVersion: number; sourceHash: string; fullTextHash: string | null; at: string; /** Objections to the first version, then to the second. */ rounds: Objection[][] };

const papers = readPapers(args.file);
const log: Record<string, Entry> = existsSync(args.log) ? JSON.parse(readFileSync(args.log, "utf8")) : {};
const fullText = (p: Paper) => (canUseFullText(p) && existsSync(`.cache/fulltext/${p.id}.txt`) ? readFileSync(`.cache/fulltext/${p.id}.txt`, "utf8") : null);

/** Done already: it has a checked summary of this source that does not deny what the paper's record says, or these models have tried and it was left out. */
function settled(p: Paper): boolean {
  const s = p.summary, now = fullTextHash(fullText(p));
  if (stillStands(s) && !contradictsRecord(s!, p) && (!now || s!.fullTextHash === now)) return true;
  const e = log[p.id];
  return e?.result === "left out" && e.writer === args.writer && e.checker === args.checker && e.promptVersion === PROMPT_VERSION && e.checkVersion === CHECK_VERSION && e.sourceHash === sourceHash(p) && e.fullTextHash === now;
}
const only = args.ids?.split(",").map((s) => s.trim());
const todo = papers.filter((p) => canSummarize(p) && (only ? only.includes(p.id) : !settled(p))).slice(0, Number(args.limit));
console.log(`${papers.length} papers, ${todo.length} to summarise (${todo.filter((p) => fullText(p)).length} from full text). Writer ${args.writer}, checker ${args.checker}.`);
for (const id of only ?? []) if (!todo.some((p) => p.id === id)) console.log(`${id} is not in the catalogue, or has too little text to summarise.`);
if (args["dry-run"] || !todo.length) process.exit(0);

const save = () => { writePapers(args.file, papers); writeFileSync(args.log, `{\n${Object.entries(log).sort(([a], [b]) => a.localeCompare(b)).map(([id, e]) => `${JSON.stringify(id)}: ${JSON.stringify(e)}`).join(",\n")}\n}\n`); };
const count: Record<string, number> = {}, problems: string[] = [];
let done = 0;
const run = args.command ? viaCommand(args.command, { fresh: args.fresh, size: Number(args.parallel) }) : viaBatches({ fresh: args.fresh });
await run(todo.map((p) => async (ask) => {
  const text = fullText(p);
  try {
    const { summary, rounds } = await summarise(p, text, ask, { writer: args.writer, checker: args.checker });
    // A redo that fails must not take away a summary that was checked and still stands. One that denies what the record says does not.
    const kept = !summary && stillStands(p.summary) && !contradictsRecord(p.summary!, p) && p.summary!.sourceHash === sourceHash(p);
    if (!kept) p.summary = summary;
    if (text) p.fullTextHash = fullTextHash(text);
    const result = kept ? "earlier one kept" : !summary ? "left out" : summary.check!.rewritten ? "passed after a rewrite" : "passed";
    log[p.id] = { result, writer: args.writer, checker: args.checker, promptVersion: PROMPT_VERSION, checkVersion: CHECK_VERSION, sourceHash: sourceHash(p), fullTextHash: fullTextHash(text), at: new Date().toISOString(), rounds };
    count[result] = (count[result] ?? 0) + 1;
  } catch (e) { problems.push(`${p.id}: ${(e as Error).message.split("\n")[0]}`); }
  if (++done % 10 === 0) { save(); console.log(`${done} of ${todo.length}`); }
}));
save();
console.log(Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ") || "Nothing finished.");
if (problems.length) console.log(`${problems.length} could not be finished and are tried again next time (with --fresh if the reply itself was the problem):\n${problems.slice(0, 20).join("\n")}`);
