/** Ways to send a request to a model, for summarize.ts and audit.ts. Every reply is kept in .cache/replies, so a stopped run carries on where it left off. */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { z } from "zod";
import type { Ask, Request } from "../src/lib/factcheck";

const DIR = ".cache/replies", BATCH = ".cache/batch.json";
const keyOf = (r: Request) => createHash("sha256").update(JSON.stringify([r.model, r.system, r.user, z.toJSONSchema(r.schema)])).digest("hex").slice(0, 40);
const file = (key: string) => `${DIR}/${key}.json`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Runs every job and returns when all are done. A job makes one request at a time. */
export type Runner = (jobs: ((ask: Ask) => Promise<void>)[]) => Promise<void>;

const kept = (fresh: boolean, send: (r: Request, key: string) => Promise<string>): Ask => async (r) => {
  const key = keyOf(r);
  if (!fresh && existsSync(file(key))) return readFileSync(file(key), "utf8");
  const reply = await send(r, key);
  writeFileSync(file(key), reply);
  return reply;
};

/**
 * Runs a local command for each request. It gets {"task","model","system","user","schema"} as JSON on its standard input, where
 * schema is a JSON Schema, and prints the model's reply.
 */
export function viaCommand(command: string, { fresh = false, size = 4 } = {}): Runner {
  mkdirSync(DIR, { recursive: true });
  const ask = kept(fresh, (r) => new Promise((done, fail) => {
    const child = spawn(command, { shell: true, stdio: ["pipe", "pipe", "inherit"] });
    let out = "";
    child.stdout.setEncoding("utf8").on("data", (d) => { out += d; });
    child.on("error", fail).on("close", (code) => (code === 0 && out.trim() ? done(out) : fail(new Error(`the command ended with ${code}${out.trim() ? "" : " and printed nothing"}`))));
    child.stdin.on("error", () => {}); // it may stop before reading everything, and its exit code says so
    child.stdin.end(JSON.stringify({ task: r.task, model: r.model, system: r.system, user: r.user, schema: z.toJSONSchema(r.schema) }));
  }));
  return async (jobs) => { let next = 0; await Promise.all(Array.from({ length: size }, async () => { while (next < jobs.length) await jobs[next++](ask); })); };
}

/** The Message Batches API, at half price. Requests are gathered until every job is waiting for one, then sent together. */
export function viaBatches({ fresh = false } = {}): Runner {
  mkdirSync(DIR, { recursive: true });
  const client = new Anthropic();
  type Waiting = { key: string; r: Request; done: (reply: string) => void; fail: (e: Error) => void };
  let waiting: Waiting[] = [], active = 0;

  async function collect(id: string): Promise<Map<string, string | Error>> {
    for (;;) {
      const b = await client.messages.batches.retrieve(id);
      if (b.processing_status === "ended") break;
      console.log(`Batch ${id}: ${b.request_counts.processing} left`);
      await sleep(30_000);
    }
    const out = new Map<string, string | Error>();
    for await (const x of await client.messages.batches.results(id)) {
      const m = x.result.type === "succeeded" ? x.result.message : null;
      out.set(x.custom_id, m?.stop_reason === "end_turn" ? m.content.flatMap((c) => (c.type === "text" ? [c.text] : [])).join("") : new Error(`the call ${m ? `stopped with ${m.stop_reason}` : x.result.type}`));
    }
    for (const [key, reply] of out) if (typeof reply === "string") writeFileSync(file(key), reply);
    rmSync(BATCH, { force: true });
    return out;
  }
  async function send(all: Waiting[]) {
    try {
      const each = new Map(all.map((w) => [w.key, w.r]));
      const { id } = await client.messages.batches.create({ requests: [...each].map(([key, r]) => ({
        custom_id: key,
        params: { model: r.model, max_tokens: r.task === "check" ? 32_000 : 16_000, system: r.system, messages: [{ role: "user" as const, content: r.user }], output_config: { effort: "medium" as const, format: zodOutputFormat(r.schema) } },
      })) });
      writeFileSync(BATCH, JSON.stringify({ id }));
      console.log(`Batch ${id}: ${each.size} requests`);
      const replies = await collect(id);
      for (const w of all) { const x = replies.get(w.key) ?? new Error("the batch has no reply"); if (typeof x === "string") w.done(x); else w.fail(x); }
    } catch (e) { for (const w of all) w.fail(e as Error); }
  }
  const full = () => { if (waiting.length && waiting.length === active) { const all = waiting; waiting = []; void send(all); } };
  const ask = kept(fresh, (r, key) => new Promise((done, fail) => { waiting.push({ key, r, done, fail }); full(); }));
  return async (jobs) => {
    if (existsSync(BATCH)) await collect((JSON.parse(readFileSync(BATCH, "utf8")) as { id: string }).id); // the last run stopped while waiting
    active = jobs.length;
    await Promise.all(jobs.map(async (job) => { try { await job(ask); } finally { active--; full(); } }));
  };
}
