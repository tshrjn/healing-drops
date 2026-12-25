/**
 * Writes AI summaries into the catalogue with the Message Batches API (half price, usually under an hour).
 *
 *   ANTHROPIC_API_KEY=... npm run summarize                 every paper that needs one
 *   ANTHROPIC_API_KEY=... npm run summarize -- --limit 20   try a few first
 *   npm run summarize -- --dry-run                          count them, call nothing
 *
 * The batch id is saved in .cache/, so if this stops, run it again and it picks the same batch up.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import type { Paper } from "../src/lib/types";
import { readPapers, sourceHash, writePapers } from "../src/lib/store";
import { canSummarize, canUseFullText, checkSummary, PROMPT_VERSION, sourceText, SUMMARY_MODEL, SummarySchema, SYSTEM } from "../src/lib/summary";

const { values: args } = parseArgs({ options: {
  limit: { type: "string", default: "100000" }, "dry-run": { type: "boolean", default: false }, file: { type: "string", default: "data/papers.ndjson" },
} });
const STATE = ".cache/batch.json";
type State = { batchId: string; basis: Record<string, "abstract" | "full-text"> };

const papers = readPapers(args.file);
const todo = papers.filter((p) => canSummarize(p) && p.summary?.promptVersion !== PROMPT_VERSION).slice(0, Number(args.limit));
const fullText = (p: Paper) => (canUseFullText(p) && existsSync(`.cache/fulltext/${p.id}.txt`) ? readFileSync(`.cache/fulltext/${p.id}.txt`, "utf8") : null);
console.log(`${papers.length} papers, ${todo.length} to summarise (${todo.filter((p) => fullText(p)).length} from full text)`);
if (args["dry-run"]) process.exit(0);

const client = new Anthropic();
let state: State | null = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : null;
if (!state) {
  if (!todo.length) process.exit(0);
  const basis: State["basis"] = {};
  const requests = todo.map((p) => {
    const text = fullText(p);
    basis[p.id] = text ? "full-text" : "abstract";
    return {
      custom_id: p.id,
      params: {
        model: SUMMARY_MODEL, max_tokens: 8000, system: SYSTEM,
        messages: [{ role: "user" as const, content: sourceText(p, text) }],
        output_config: { effort: "medium" as const, format: zodOutputFormat(SummarySchema) },
      },
    };
  });
  const batch = await client.messages.batches.create({ requests });
  state = { batchId: batch.id, basis };
  mkdirSync(".cache", { recursive: true });
  writeFileSync(STATE, JSON.stringify(state));
}
console.log(`Batch ${state.batchId}`);
for (;;) {
  const b = await client.messages.batches.retrieve(state.batchId);
  if (b.processing_status === "ended") break;
  console.log(`still working: ${b.request_counts.processing} left`);
  await new Promise((r) => setTimeout(r, 30_000));
}

const byId = new Map(papers.map((p) => [p.id, p]));
let ok = 0;
const problems: string[] = [];
for await (const r of await client.messages.batches.results(state.batchId)) {
  const paper = byId.get(r.custom_id);
  if (!paper) continue;
  if (r.result.type !== "succeeded") { problems.push(`${r.custom_id}: ${r.result.type}`); continue; }
  const m = r.result.message;
  if (m.stop_reason !== "end_turn") { problems.push(`${r.custom_id}: stopped (${m.stop_reason})`); continue; }
  try {
    const text = m.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    paper.summary = {
      ...checkSummary(JSON.parse(text)),
      basis: state.basis[r.custom_id], model: SUMMARY_MODEL, promptVersion: PROMPT_VERSION, sourceHash: sourceHash(paper), generatedAt: new Date().toISOString(),
    };
    ok++;
  } catch { problems.push(`${r.custom_id}: reply broke a rule`); }
}
writePapers(args.file, papers);
rmSync(STATE);
console.log(`Saved ${ok} summaries. ${problems.length} failed${problems.length ? " and will be retried next run:\n" + problems.slice(0, 20).join("\n") : "."}`);
