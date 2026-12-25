/**
 * Builds the paper catalogue from Europe PMC, PubMed and the PMC open-access bucket.
 *
 *   npm run ingest                 full run, writes data/papers.ndjson (newest 1200 + 300 most cited, plus every paper already there)
 *   npm run ingest -- --max 4000   keep more papers
 *   npm run ingest -- --fresh      ignore cached responses
 *
 * Every response is cached in .cache/, so a stopped run carries on where it left off.
 * No API key is needed. Summaries from earlier runs are kept. The day of the check goes into sources.json beside the papers, for /about,
 * and the reference lists into references.tsv.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { normalizeRecord, QUERIES, type EpmcRecord } from "../src/lib/ingest/europepmc";
import { joinRecords, keepIds } from "../src/lib/ingest/carry";
import { applyOa, hasFullText, openArticle } from "../src/lib/ingest/pmc-oa";
import { parsePubmed } from "../src/lib/ingest/pubmed";
import { fromEuropePmc, joinHere, type EpmcReference } from "../src/lib/ingest/references";
import { inEuropePmc } from "../src/lib/format";
import { readReferences, referenceLine } from "../src/lib/references";
import { fullTextHash, isRemoved, readPapers, writePapers, writeSources } from "../src/lib/store";
import { tidySections } from "../src/lib/text";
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
/** The two sources that say whether a paper has been corrected or retracted, and the oldest of their answers that this run used. */
const SOURCES = ["www.ebi.ac.uk", "eutils.ncbi.nlm.nih.gov"];
let asked = Date.now();

/** Fetch with a disk cache, a per-host gap between requests, and retries on 429/5xx. Null means 404. */
async function get(url: string, maxAgeDays: number): Promise<string | null> {
  const file = join(CACHE, createHash("sha256").update(url).digest("hex"));
  const host = new URL(url).host, held = args.fresh || !existsSync(file) ? 0 : statSync(file).mtimeMs;
  if (held && Date.now() - held < maxAgeDays * DAY) { if (SOURCES.includes(host)) asked = Math.min(asked, held); return readFileSync(file, "utf8"); }
  const gap = host.endsWith("amazonaws.com") ? 30 : 400; // NCBI allows 3 requests a second without a key
  for (let attempt = 0; ; attempt++) {
    const at = Math.max(Date.now(), nextSlot.get(host) ?? 0);
    nextSlot.set(host, at + gap);
    await sleep(at - Date.now());
    let problem: string;
    try {
      const res = await fetch(url, { headers: { "User-Agent": "homeoxiv-ingest/1.0" }, signal: AbortSignal.timeout(180_000) });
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

async function europePmc(query: string, sort: string, limit: number): Promise<Paper[]> {
  const out: Paper[] = [];
  for (let cursor = "*"; ;) {
    const url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + new URLSearchParams({ query, sort, format: "json", resultType: "core", pageSize: "200", cursorMark: cursor });
    const page = JSON.parse((await get(url, 1)) ?? "{}") as { hitCount?: number; nextCursorMark?: string; resultList?: { result?: EpmcRecord[] } };
    const results = page.resultList?.result ?? [];
    for (const r of results) { const p = normalizeRecord(r); if (p) out.push(p); }
    console.log(`Europe PMC: ${out.length} of ${page.hitCount ?? "?"}`);
    if (out.length >= limit || !results.length || !page.nextCursorMark || page.nextCursorMark === cursor) return out;
    cursor = page.nextCursorMark;
  }
}

async function pubmedNewest(known: Set<string>): Promise<Paper[]> {
  const base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";
  const term = "homeopathy[ti] OR homoeopathy[ti] OR homeopathic[ti] OR homoeopathic[ti] OR homeopathy[mh] OR homeopathy[ot] OR homoeopathy[ot]";
  const found = JSON.parse((await get(`${base}esearch.fcgi?${new URLSearchParams({ db: "pubmed", term, retmax: "200", sort: "date", retmode: "json" })}`, 1)) ?? "{}");
  const ids = ((found.esearchresult?.idlist ?? []) as string[]).filter((i) => !known.has(i));
  if (!ids.length) return [];
  return parsePubmed((await get(`${base}efetch.fcgi?${new URLSearchParams({ db: "pubmed", id: ids.join(","), retmode: "xml" })}`, 1)) ?? "");
}

/** PubMed is the only source of conflict statements for papers without open full text, and a second one for retraction notices. */
type Said = Pick<Paper, "conflicts" | "funding" | "retractionNotice" | "isRetracted">;
/** By PubMed number. */
async function statements(papers: Paper[]): Promise<Map<string, Said>> {
  const out = new Map<string, Said>();
  const ids = papers.flatMap((p) => p.pmid ?? []).sort();
  for (let i = 0; i < ids.length; i += 200) {
    const url = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?${new URLSearchParams({ db: "pubmed", id: ids.slice(i, i + 200).join(","), retmode: "xml" })}`;
    for (const p of parsePubmed((await get(url, 1)) ?? "")) if (p.pmid) out.set(p.pmid, { conflicts: p.conflicts, funding: p.funding, retractionNotice: p.retractionNotice, isRetracted: p.isRetracted });
    console.log(`PubMed statements: ${Math.min(i + 200, ids.length)} of ${ids.length}`);
  }
  return out;
}

/** What the record says goes first, except that one source is enough for a retraction. */
const told = (p: Paper, s: Said): Paper => ({ ...p, conflicts: s.conflicts ?? p.conflicts, funding: p.funding ?? s.funding, retractionNotice: p.retractionNotice ?? s.retractionNotice, isRetracted: p.isRetracted || s.isRetracted });

/** What the open-access copy of a paper tells. When it cannot be fetched this time, that is no sign that anything has changed. */
const fromCopy = ({ license, figure, moreFigures, isOpenAccess, funding, conflicts, pdfUrl }: Paper) => ({ license, figure, moreFigures, isOpenAccess, funding, conflicts, pdfUrl });

const LISTS = join(dirname(args.out), "references.tsv"), lists = readReferences(LISTS);
/** A list does not change once a paper is out, so Europe PMC is asked once for each, and again while a new paper may still get one. */
const toAsk = (p: Paper) => !lists.get(p.id)?.length && (!lists.has(p.id) || Date.now() - Date.parse(p.publishedAt) < 365 * DAY);
async function askReferences(p: Paper): Promise<void> {
  const at = inEuropePmc(p), all: EpmcReference[] = [];
  if (!at) return;
  for (let page = 1; ; page++) {
    const r = JSON.parse((await get(`https://www.ebi.ac.uk/europepmc/webservices/rest/${at.join("/")}/references?${new URLSearchParams({ page: String(page), pageSize: "1000", format: "json" })}`, 30)) ?? "{}") as { hitCount?: number; referenceList?: { reference?: EpmcReference[] } };
    const some = r.referenceList?.reference ?? [];
    all.push(...some);
    if (!some.length || all.length >= (r.hitCount ?? 0)) break;
  }
  lists.set(p.id, fromEuropePmc(all));
}

async function enrich(p: Paper): Promise<Paper> {
  if (!p.pmcid) return p;
  const found = await openArticle(p.pmcid, get);
  if (!found) return p;
  if (found.jats?.references.length) lists.set(p.id, found.jats.references);
  if (!hasFullText(found.jats)) return applyOa(p, found.meta, found.jats);
  writeFileSync(join(TEXT, `${p.id}.txt`), found.jats.body);
  return { ...applyOa(p, found.meta, found.jats), fullTextHash: fullTextHash(found.jats.body) };
}

async function pool<T, R>(items: T[], size: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } }));
  return out;
}

const all = new Map<string, Paper>();
// Sorted, so a run reads only the pages it needs. The source's date order is approximate, hence the margin.
for (const q of QUERIES) {
  for (const p of await europePmc(q, "P_PDATE_D desc", Math.ceil(MAX * 1.1))) all.set(p.id, p);
  for (const p of await europePmc(q, "CITED desc", Math.ceil(MAX * 0.5))) all.set(p.id, p);
}
if (!all.size) throw new Error("Europe PMC returned no papers, so the existing catalogue was left alone.");
for (const p of await pubmedNewest(new Set([...all.values()].flatMap((p) => p.pmid ?? [])))) all.set(p.id, p);
// PubMed Central sometimes has its own record, without a PMID or DOI, for a paper PubMed also lists. Keep the PubMed one.
const sameWork = (p: Paper) => [p.title, p.journal, p.authors[0]?.name ?? ""].join("|").toLowerCase();
const inPubmed = new Map([...all.values()].filter((p) => p.pmid).map((p) => [sameWork(p), p]));
for (const p of [...all.values()]) {
  const twin = p.pmid || p.doi ? undefined : inPubmed.get(sameWork(p));
  if (twin) { all.delete(p.id); twin.pmcid ??= p.pmcid; }
}
const previous = readPapers(args.out);
const found = joinRecords(keepIds(previous, [...all.values()]).filter((p) => !isRemoved(p.id)), previous);
console.log(`${found.length} papers found`);

const byDate = found.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
const keep = new Map(byDate.slice(0, Math.ceil(MAX * 0.8)).map((p) => [p.id, p]));
for (const p of [...byDate].sort((a, b) => b.citedBy - a.citedBy)) { if (keep.size >= MAX) break; keep.set(p.id, p); }

// Anything already in the catalogue stays and is refreshed, even past the limit, because people may have linked to it.
const had = new Map(previous.map((p) => [p.id, p]));
for (const p of byDate) if (had.has(p.id)) keep.set(p.id, p);
// Those that the searches no longer give are kept as they are, but PubMed is asked about them too, because they can still be retracted.
const unseen = previous.filter((p) => !keep.has(p.id));

const said = await statements([...keep.values(), ...unseen]);
const heard = (p: Paper) => { const s = p.pmid ? said.get(p.pmid) : undefined; return s ? told(p, s) : p; };
for (const [id, p] of keep) keep.set(id, heard(p));
const missed = unseen.filter((p) => !p.pmid || !said.has(p.pmid));
let done = 0, failed = 0;
const papers = await pool([...keep.values()], 8, async (p): Promise<Paper> => {
  const old = had.get(p.id);
  let q = p;
  try { q = await enrich(p); } catch (e) { failed++; if (old) q = { ...p, ...fromCopy(old) }; console.warn(`open-access details skipped for ${p.id}: ${(e as Error).message}`); }
  if (++done % 100 === 0) console.log(`open access: ${done} of ${keep.size}`);
  // When the full text could not be fetched, the fingerprint of the last one still says which text a summary was written from.
  return { ...q, abstract: tidySections(q.abstract), fullTextHash: q.fullTextHash ?? old?.fullTextHash, summary: old?.summary ?? null };
});
papers.push(...unseen.map(heard));
writePapers(args.out, papers);
const wanted = papers.filter(toAsk);
let refused = 0;
// When it fails for several, it fails for all. Those are asked next time.
await pool(wanted, 4, async (p, i) => { if (refused < 5) try { await askReferences(p); } catch { refused++; } if (i % 100 === 99) console.log(`reference lists: ${i + 1} of ${wanted.length}`); });
writeFileSync(LISTS, `${[...joinHere(lists, papers)].filter(([id]) => papers.some((p) => p.id === id)).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })).map(([id, refs]) => referenceLine(id, refs)).join("\n")}\n`);
console.log(`Reference lists of ${[...lists.values()].filter((l) => l.length).length} papers.${refused ? " Europe PMC did not answer for some. They are asked again next time." : ""}`);
writeSources(join(dirname(args.out), "sources.json"), { checked: new Date(asked).toISOString().slice(0, 10), missed: missed.length });
if (unseen.length) console.log(`${unseen.length} papers were not in the lists this time and were kept. PubMed was asked about them.`);
if (missed.length) console.log(`${missed.length} papers could not be looked up at all: ${missed.map((p) => p.id).join(", ")}`);
const n = (f: (p: Paper) => unknown) => papers.filter(f).length;
console.log(`Wrote ${papers.length} papers to ${args.out}: ${n((p) => p.abstract.length)} with abstract, ${n((p) => p.institutions.length)} with institutions, ${n((p) => p.figure)} with figure, ${n((p) => p.pdfUrl)} with viewable PDF, ${n((p) => p.conflicts)} with conflict statement, ${n((p) => p.funding)} with funding, ${n((p) => p.isRetracted)} retracted (${n((p) => p.retractionNotice)} with a link to the notice), ${n((p) => p.summary)} with summary. ${failed} open-access lookups failed, and those papers keep what the last one gave.`);
