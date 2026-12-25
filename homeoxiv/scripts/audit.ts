/**
 * Tests the checker. It is given 40 summaries that were read by hand against the full paper, 13 of them with something serious
 * wrong, and this prints what it caught, what it missed and what it objected to without need. Nothing in the catalogue changes.
 *
 *   npm run audit -- --command "node ask.mjs" --checker claude-opus-5-5
 *
 * It needs the full texts that `npm run ingest` keeps in .cache/fulltext.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { check, CHECK_MODEL, type Objection } from "../src/lib/factcheck";
import { readPapers } from "../src/lib/store";
import { sourceText, type Draft } from "../src/lib/summary";
import { viaBatches, viaCommand } from "./ask";

const { values: args } = parseArgs({ options: { checker: { type: "string", default: CHECK_MODEL }, command: { type: "string" }, parallel: { type: "string", default: "4" }, fresh: { type: "boolean", default: false }, ids: { type: "string" } } });
type Row = { id: string; verdict: "ok" | "small" | "serious"; note: string; rightLabel?: string; summary: Draft };
const only = args.ids?.split(","), rows = (JSON.parse(readFileSync("tests/fixtures/summary-audit.json", "utf8")) as Row[]).filter((r) => !only || only.includes(r.id));
const papers = new Map(readPapers("data/papers.ndjson").map((p) => [p.id, p]));
const got = new Map<string, Objection[] | string>();
const run = args.command ? viaCommand(args.command, { fresh: args.fresh, size: Number(args.parallel) }) : viaBatches({ fresh: args.fresh });
await run(rows.map((r) => async (ask) => {
  const p = papers.get(r.id), file = `.cache/fulltext/${r.id}.txt`;
  if (!p || !existsSync(file)) return void got.set(r.id, "no full text here");
  try { got.set(r.id, (await check(sourceText(p, readFileSync(file, "utf8")), r.summary, ask, args.checker)).objections); } catch (e) { got.set(r.id, `check failed: ${(e as Error).message}`); }
}));

const tally: Record<string, number> = {};
for (const r of [...rows].sort((a, b) => a.verdict.localeCompare(b.verdict))) {
  const o = got.get(r.id)!;
  // A wrong result label is a real fault too, so stopping one of those is right.
  const stopped = typeof o !== "string" && o.some((x) => x.serious), ought = r.verdict === "serious" || !!r.rightLabel;
  const outcome = typeof o === "string" ? o.split("\n")[0] : stopped ? (ought ? "stopped, rightly" : "STOPPED WITHOUT NEED?") : ought ? "MISSED" : o.length ? "passed, with small gaps noted" : "passed";
  const kind = typeof o === "string" ? "not checked" : outcome;
  tally[kind] = (tally[kind] ?? 0) + 1;
  console.log(`\n${r.id}  by hand: ${r.verdict}${r.rightLabel ? ", wrong label" : ""}  checker: ${outcome}\n  by hand: ${r.note}`);
  if (typeof o !== "string") for (const x of o) console.log(`  checker${x.serious ? " (serious)" : ""}: ${x.about}: ${x.problem}`);
}
console.log(`\n${Object.entries(tally).map(([k, n]) => `${k}: ${n}`).join("\n")}`);
mkdirSync(".cache", { recursive: true });
writeFileSync(`.cache/audit-${args.checker.replace(/[^\w.-]/g, "_")}.json`, JSON.stringify(rows.map((r) => ({ id: r.id, verdict: r.verdict, checker: got.get(r.id) })), null, 1));
