import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { canUseFigure, figuresOf } from "./figures";
import { joinRecords } from "./ingest/carry";
import { canShowFigure, canShowPdf, isOpen } from "./license";
import REMOVED from "./removed.json";
import { onlyFunding, onlyInterests } from "./statements";
import CHECKED from "./study-types.json";
import { countsPeople } from "./summary";
import { aboutHomeopathy, otherMeaning, recheckStudy, recheckTopics } from "./taxonomy";
import { journalName, sentenceCase, tidySections } from "./text";
import { markRetractedTrials } from "./trials";
import type { Paper, Sources, StudyType, Summary } from "./types";

/** Changes when a paper is retracted or its text is corrected. */
export const sourceHash = (p: Paper) => createHash("sha256").update(JSON.stringify([p.title, p.abstract, p.isRetracted, p.isPreprint])).digest("hex").slice(0, 16);
/** The same for the full text. Spacing does not count. */
export const fullTextHash = (text: string | null) => (text ? createHash("sha256").update(text.replace(/\s+/g, " ").trim()).digest("hex").slice(0, 16) : null);

/**
 * A summary is shown once a second model has checked it against the paper. Those written from an abstract before that step existed
 * stay until their turn comes. Those written then from a full paper do not: of 40 read by hand, 13 got something important wrong.
 */
export const mayShow = (s: Summary) => !!s.check || (s.promptVersion < 5 && s.basis === "abstract");

/** A summary written from something the paper no longer says is dropped, so it is never shown and `summarize` writes a new one. */
function current(p: Paper): Paper {
  if (!p.summary) return p;
  if (!mayShow(p.summary) || (p.summary.basis === "full-text" && p.fullTextHash && p.summary.fullTextHash !== p.fullTextHash)) return { ...p, summary: null };
  const now = sourceHash(p);
  // Summaries made before fingerprints existed are trusted once, against the text beside them.
  if (!p.summary.sourceHash) return { ...p, summary: { ...p.summary, sourceHash: now } };
  return p.summary.sourceHash === now ? p : { ...p, summary: null };
}

/** A retracted paper keeps its notice and its record. This site has no summary, figure or PDF of it. */
export const withheld = <T extends Paper>(p: T): T => (p.isRetracted && (p.summary || p.figure || p.pdfUrl) ? { ...p, summary: null, figure: null, moreFigures: undefined, pdfUrl: null } : p);

/**
 * Study types settled by reading the title and abstract, for papers the rules in taxonomy.ts get wrong or leave as "Other". Each
 * entry quotes the words that settle it, and counts only while the paper still says them.
 */
function checkedStudy(p: Paper): StudyType | null {
  const e = (CHECKED as Record<string, { type: string; says: string }>)[p.id];
  const flat = (s: string) => s.replace(/\s+/g, " ").toLowerCase();
  return e && flat([p.title, ...p.abstract.map((s) => s.text)].join(" ")).includes(flat(e.says)) ? (e.type as StudyType) : null;
}

/** Tidies how the source printed the title and the names of the sections. The words are the same, so the summary's fingerprint moves along. */
function tidied(p: Paper): Paper {
  const q = { ...p, title: sentenceCase(p.title), abstract: tidySections(p.abstract) };
  return q.summary ? { ...q, summary: { ...q.summary, sourceHash: sourceHash(q) } } : q;
}

/** Filed under homeopathy by mistake: the full text of the first never mentions it, and the second is on methods for reviews of any subject. */
const OFF_SUBJECT = new Set(["34264330", "11451790"]);
/** The index names a funder that cannot be right: a space laboratory, for a review of side effects from Norway. */
const WRONG_FUNDER = new Set(["33303386"]);

/** Papers taken out by hand, each with the reason. Neither the site nor the next `ingest` brings them back. A retracted paper stays, with its notice. */
export const isRemoved = (id: string) => Object.hasOwn(REMOVED, id);

/**
 * Puts right what a source, or a file from before the latest rules, says about its papers. Doing it again changes nothing, so a file can
 * hold what comes out, and a fresh check of the sources differs from it only where a source has changed.
 */
export function settle(papers: Paper[]): Paper[] {
  return markRetractedTrials(joinRecords(papers.filter((p) => !isRemoved(p.id))).map((raw) => {
    const p = { ...raw };
    p.journal = journalName(p.journal);
    const abstract = p.abstract.map((s) => s.text).join(" ");
    p.studyType = checkedStudy(p) ?? recheckStudy(p.studyType, p.title, abstract);
    p.topics = recheckTopics(p.topics, p.title, abstract);
    // Older files do not say. They hold no keywords or subject headings either, so a fresh ingest decides this better.
    p.aboutHomeopathy ??= aboutHomeopathy(p.title, p.journal);
    if (otherMeaning(p.title) || OFF_SUBJECT.has(p.id)) p.aboutHomeopathy = false;
    if (p.summary) p.summary = countsPeople(p.summary, p.studyType);
    // The rules for these get stricter over time, and the file may have been written before the latest ones.
    if (p.figure) {
      const [first = null, ...others] = figuresOf(p).filter((f) => canShowFigure(p.license) && canShowFigure(f.license) && canUseFigure(f.caption, p));
      p.figure = first; p.moreFigures = others.length ? others : undefined;
    }
    if (!canShowPdf(p.license)) p.pdfUrl = null;
    p.conflicts = onlyInterests(p.conflicts);
    p.funding = WRONG_FUNDER.has(p.id) ? null : onlyFunding(p.funding);
    p.isOpenAccess ||= isOpen(p.license);
    p.retractionNotice ??= null; // older files leave it out
    return withheld(tidied(current(p)));
  }));
}

export const readPapers = (file: string): Paper[] => (existsSync(file) ? settle(readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Paper)) : []);

export function readSources(file: string): Sources | null {
  if (!existsSync(file)) return null;
  const { checked, missed } = JSON.parse(readFileSync(file, "utf8")) as Partial<Sources>;
  return checked && /^\d{4}-\d\d-\d\d$/.test(checked) ? { checked, missed: missed ?? 0 } : null;
}
export const writeSources = (file: string, { checked, missed }: Sources) => writeFileSync(file, `${JSON.stringify({ checked, missed })}\n`);

/** The order of the fields in a line. Without it, a line would change with the way a paper came in. `retractedTrial` is worked out on reading. */
const FIELDS = Object.keys({
  id: 1, pmid: 1, pmcid: 1, doi: 1, title: 1, abstract: 1, abstractIsExcerpt: 1, journal: 1, volume: 1, issue: 1, pages: 1, publishedAt: 1, studyType: 1, aboutHomeopathy: 1,
  topics: 1, authors: 1, institutions: 1, citedBy: 1, isPreprint: 1, isRetracted: 1, isOpenAccess: 1, license: 1, pdfUrl: 1, fullTextUrl: 1, figure: 1, funding: 1, conflicts: 1,
  sourceUrl: 1, retractionNotice: 1, summary: 1, fullTextHash: 1, moreFigures: 1, also: 1,
} satisfies Record<Exclude<keyof Paper, "retractedTrial">, 1>) as (keyof Paper)[];

/**
 * One paper per line, as `readPapers` would give it, so a refresh gives a git diff that shows what has changed and nothing else.
 * Written to a temporary file first, so an interrupted run never leaves half a catalogue.
 */
export function writePapers(file: string, papers: Paper[]) {
  const sorted = settle(papers).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  writeFileSync(`${file}.tmp`, sorted.map((p) => JSON.stringify(Object.fromEntries(FIELDS.map((k) => [k, p[k]])))).join("\n") + "\n");
  renameSync(`${file}.tmp`, file);
}
