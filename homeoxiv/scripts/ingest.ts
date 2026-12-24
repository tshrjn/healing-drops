/**
 * Builds the paper catalogue from Europe PMC, PubMed and the PMC open-access bucket.
 *
 *   npm run ingest                 full run, writes data/papers.ndjson (newest 1200 + 300 most cited)
 *   npm run ingest -- --max 4000   keep more papers
 *   npm run ingest -- --fresh      ignore cached responses
 *
 * Every response is cached in .cache/, so a stopped run carries on where it left off.
 * No API key is needed. Summaries from earlier runs are kept.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { normalizeRecord, QUERY, type EpmcRecord } from "../src/lib/ingest/europepmc";
import { applyOa, BUCKET, readJats, s3ToHttps, type OaMeta } from "../src/lib/ingest/pmc-oa";
import { parsePubmed } from "../src/lib/ingest/pubmed";
import { readPapers, writePapers } from "../src/lib/store";
import type { Paper } from "../src/lib/types";

const { values: args } = parseArgs({ options: {
  max: { type: "string", default: "1500" }, fresh: { type: "boolean", default: false }, out: { type: "string", default: "data/papers.ndjson" },
} });
const MAX = Number(args.max);
if (!Number.isInteger(MAX) || MAX < 1) throw new Error("--max must be a positive whole number");
const CACHE = ".cache/http", TEXT = ".cache/fulltext";
mkdirSync(CACHE, { recursive: true });
mkdirSync(TEXT, { recursive: true });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DAY = 86_400_000;
const nextSlot = new Map<string, number>();

/** Fetch with a disk cache, a per-host gap between requests, and retries on 429/5xx. Null means 404. */
async function get(url: string, maxAgeDays: number): Promise<string | null> {
  const file = join(CACHE, createHash("sha256").update(url).digest("hex"));
  if (!args.fresh && existsSync(file) && Date.now() - statSync(file).mtimeMs < maxAgeDays * DAY) return readFileSync(file, "utf8");
  const host = new URL(url).host;
  const gap = host.endsWith("amazonaws.com") ? 30 : 400; // NCBI allows 3 requests a second without a key
  for (let attempt = 0; ; attempt++) {
    const at = Math.max(Date.now(), nextSlot.get(host) ?? 0);
    nextSlot.set(host, at + gap);
    await sleep(at - Date.now());
    let problem: string;
    try {
      const res = await fetch(url, { headers: { "User-Agent": "homeoxiv-ingest/1.0" }, signal: AbortSignal.timeout(60_000) });
      if (res.ok) {
        const body = await res.text();
        writeFileSync(file, body);
        return body;
      }
      if (res.status === 404) return null;
      problem = `HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) throw new Error(`${problem} from ${host}`, { cause: "fatal" });
    } catch (e) {
      if (e instanceof Error && e.cause === "fatal") throw e;
      problem = e instanceof Error ? e.message : String(e);
    }
    if (attempt === 4) throw new Error(`${host} failed 5 times: ${problem}. Run the same command again to resume.`);
    await sleep(1000 * 2 ** attempt);
  }
}

async function europePmc(): Promise<Paper[]> {
  const out: Paper[] = [];
  for (let cursor = "*"; ;) {
    const url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + new URLSearchParams({ query: QUERY, format: "json", resultType: "core", pageSize: "200", cursorMark: cursor });
    const page = JSON.parse((await get(url, 1)) ?? "{}") as { hitCount?: number; nextCursorMark?: string; resultList?: { result?: EpmcRecord[] } };
    const results = page.resultList?.result ?? [];
    for (const r of results) { const p = normalizeRecord(r); if (p) out.push(p); }
    console.log(`Europe PMC: ${out.length} of ${page.hitCount ?? "?"}`);
    if (!results.length || !page.nextCursorMark || page.nextCursorMark === cursor) return out;
    cursor = page.nextCursorMark;
  }
}

async function pubmedNewest(known: Set<string>): Promise<Paper[]> {
  const base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";
  const term = "homeopathy[tiab] OR homoeopathy[tiab] OR homeopathic[tiab] OR homoeopathic[tiab]";
  const found = JSON.parse((await get(`${base}esearch.fcgi?${new URLSearchParams({ db: "pubmed", term, retmax: "200", sort: "date", retmode: "json" })}`, 1)) ?? "{}");
  const ids = ((found.esearchresult?.idlist ?? []) as string[]).filter((i) => !known.has(i));
  if (!ids.length) return [];
  return parsePubmed((await get(`${base}efetch.fcgi?${new URLSearchParams({ db: "pubmed", id: ids.join(","), retmode: "xml" })}`, 1)) ?? "");
}

/** PubMed is the only source of conflict statements for papers without open full text. */
async function statements(papers: Paper[]): Promise<Map<string, Pick<Paper, "conflicts" | "funding">>> {
  const out = new Map<string, Pick<Paper, "conflicts" | "funding">>();
  const ids = papers.flatMap((p) => p.pmid ?? []).sort();
  for (let i = 0; i < ids.length; i += 200) {
    const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?${new URLSearchParams({ db: "pubmed", id: ids.slice(i, i + 200).join(","), retmode: "xml" })}`;
    for (const p of parsePubmed((await get(url, 30)) ?? "")) out.set(p.id, { conflicts: p.conflicts, funding: p.funding });
    console.log(`PubMed statements: ${Math.min(i + 200, ids.length)} of ${ids.length}`);
  }
  return out;
}

async function enrich(p: Paper): Promise<Paper> {
  if (!p.pmcid) return p;
  // Listing first gives the newest version of the article.
  const listing = await get(`${BUCKET}/?${new URLSearchParams({ "list-type": "2", prefix: `metadata/${p.pmcid}.` })}`, 30);
  const versions = [...(listing ?? "").matchAll(/<Key>(metadata\/PMC\d+\.(\d+)\.json)<\/Key>/g)].sort((a, b) => Number(b[2]) - Number(a[2]));
  if (!versions.length) return p;
  const raw = await get(`${BUCKET}/${versions[0][1]}`, 30);
  if (!raw) return p;
  const meta = JSON.parse(raw) as OaMeta;
  const xml = meta.xml_url ? await get(s3ToHttps(meta.xml_url), 365) : null;
  const jats = xml ? readJats(xml) : null;
  if (jats && jats.body.length > 1500) writeFileSync(join(TEXT, `${p.id}.txt`), jats.body);
  return applyOa(p, meta, jats);
}

async function pool<T, R>(items: T[], size: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } }));
  return out;
}

const all = new Map<string, Paper>();
for (const p of await europePmc()) all.set(p.id, p);
if (!all.size) throw new Error("Europe PMC returned no papers, so the existing catalogue was left alone.");
for (const p of await pubmedNewest(new Set(all.keys()))) all.set(p.id, p);
console.log(`${all.size} papers found`);

const byDate = [...all.values()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
const keep = new Map(byDate.slice(0, Math.ceil(MAX * 0.8)).map((p) => [p.id, p]));
for (const p of [...byDate].sort((a, b) => b.citedBy - a.citedBy)) { if (keep.size >= MAX) break; keep.set(p.id, p); }

const summaries = new Map(readPapers(args.out).map((p) => [p.id, p.summary]));
const said = await statements([...keep.values()]);
for (const [id, s] of said) { const p = keep.get(id); if (p) keep.set(id, { ...p, conflicts: s.conflicts ?? p.conflicts, funding: p.funding ?? s.funding }); }
let done = 0, failed = 0;
const papers = await pool([...keep.values()], 8, async (p) => {
  let q = p;
  try { q = await enrich(p); } catch (e) { failed++; console.warn(`open-access details skipped for ${p.id}: ${(e as Error).message}`); }
  if (++done % 100 === 0) console.log(`open access: ${done} of ${keep.size}`);
  return { ...q, summary: summaries.get(p.id) ?? null };
});
writePapers(args.out, papers);
const n = (f: (p: Paper) => unknown) => papers.filter(f).length;
console.log(`Wrote ${papers.length} papers to ${args.out}: ${n((p) => p.abstract.length)} with abstract, ${n((p) => p.institutions.length)} with institutions, ${n((p) => p.figure)} with figure, ${n((p) => p.pdfUrl)} with viewable PDF, ${n((p) => p.conflicts)} with conflict statement, ${n((p) => p.funding)} with funding, ${n((p) => p.isRetracted)} retracted, ${n((p) => p.summary)} with summary. ${failed} open-access lookups failed.`);
