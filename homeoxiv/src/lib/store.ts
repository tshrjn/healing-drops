import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { parseAffiliation } from "./affiliations";
import { canUseFigure, figuresOf } from "./figures";
import { joinRecords } from "./ingest/carry";
import { canShowFigure, canShowPdf, isOpen } from "./license";
import ADDRESSES from "./printed-addresses.json";
import REMOVED from "./removed.json";
import { onlyFunding, onlyInterests } from "./statements";
import CHECKED from "./study-types.json";
import { countsPeople } from "./summary";
import { aboutHomeopathy, otherMeaning, recheckStudy, recheckTopics } from "./taxonomy";
import { journalName, sentenceCase, slug, tidySections } from "./text";
import { markRetractedTrials } from "./trials";
import type { Paper, Sources, StudyType, Summary } from "./types";

/** Changes when a paper is retracted, when another report of its trial is, or when its text is corrected. The second counts only where it is so, and leaves all other fingerprints as they were. */
export const sourceHash = (p: Paper) => createHash("sha256").update(JSON.stringify([p.title, p.abstract, p.isRetracted, p.isPreprint, ...(p.retractedTrial ? ["trial retracted"] : [])])).digest("hex").slice(0, 16);
/** The same for the full text. Spacing does not count. */
export const fullTextHash = (text: string | null) => (text ? createHash("sha256").update(text.replace(/\s+/g, " ").trim()).digest("hex").slice(0, 16) : null);

/**
 * A summary is shown once a second model has checked it against the paper. Those written from an abstract before that step existed
 * stay until their turn comes. Those written then from a full paper do not: of 40 read by hand, 13 got something important wrong.
 */
export const mayShow = (s: Summary) => !!s.check || (s.promptVersion < 5 && s.basis === "abstract");

/** A summary written from something the paper no longer says is dropped, so it is never shown and `summarize` writes a new one. */
export function current(p: Paper): Paper {
  if (!p.summary) return p;
  if (!mayShow(p.summary) || (p.summary.basis === "full-text" && p.fullTextHash && p.summary.fullTextHash !== p.fullTextHash)) return { ...p, summary: null };
  const now = sourceHash(p);
  // Summaries made before fingerprints existed are trusted once, against the text beside them.
  if (!p.summary.sourceHash) return { ...p, summary: { ...p.summary, sourceHash: now } };
  if (p.summary.sourceHash === now) return p;
  // Written when the fingerprint left out that a report of the trial was retracted. It stands if its first lines say so.
  return p.retractedTrial && /\bretract/i.test(p.summary.tldr) && p.summary.sourceHash === sourceHash({ ...p, retractedTrial: null }) ? { ...p, summary: { ...p.summary, sourceHash: now } } : { ...p, summary: null };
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

/**
 * Filed under homeopathy by mistake. The full text of the first never mentions it, and the second is on methods for reviews of any subject. The
 * others name it once or twice as background and say nothing of it: plant compounds against a virus, essential oils, the regulation of yoga and
 * naturopathy, court cases on vaccination, and medicinal plants. A paper is never put here for what it found.
 */
const OFF_SUBJECT = new Set(["34264330", "11451790", "39896883", "32163451", "36694394", "29978637", "34132429",
  // Herbs, home remedies, one other system of medicine, or traditional medicine at large, with homeopathy only in a list.
  "31937731", "36610811", "26423465", "20189002", "27657370", "28867936", "31752655", "34178413", "16960457", "16408522"]);
/** The index names a funder that cannot be right: a space laboratory, for a review of side effects from Norway. */
const WRONG_FUNDER = new Set(["33303386"]);
/** A part of the paper on what patients disclosed, once read as the authors' own disclosure, and what stands under "Competing interests". `readJats` gets it right now, so this can go once the paper has been fetched again. */
const MISREAD: Record<string, { was: RegExp; is: string }> = { "17101037": { was: /^(?:Disclosure )?theory sets out/, is: "TT is employed as a homeopathic practitioner by the UK NHS." } };

/** A name in which the source left half an HTML character behind. */
const MISPRINTED: Record<string, string> = { "Andr Eacute Thurneysen": "André Thurneysen" };

/**
 * Addresses that the rules once dropped, because they name a company and none of the words by which an institution is known, copied from
 * the paper as printed. One paper had lost all of its addresses. `parseAffiliation` reads them now, so this can go after a full `ingest`.
 */
function addressed(p: Paper): Paper {
  const printed = new Map(Object.entries((ADDRESSES as Record<string, Record<string, string>>)[p.id] ?? {}));
  if (!printed.size) return p;
  const institutions = [...p.institutions];
  const authors = p.authors.map((a) => {
    const place = parseAffiliation(printed.get(a.name) ?? "");
    if (!place || a.institutionIds.includes(place.id)) return a;
    if (!institutions.some((i) => i.id === place.id)) institutions.push(place);
    return { ...a, institutionIds: [...a.institutionIds, place.id] };
  });
  return { ...p, authors, institutions };
}

/** Papers taken out by hand, each with the reason. Neither the site nor the next `ingest` brings them back. A retracted paper stays, with its notice. */
export const isRemoved = (id: string) => Object.hasOwn(REMOVED, id);

/**
 * Puts right what a source, or a file from before the latest rules, says about its papers. Doing it again changes nothing, so a file can
 * hold what comes out, and a fresh check of the sources differs from it only where a source has changed.
 */
export function settle(papers: Paper[]): Paper[] {
  // Which trials have a retracted report comes first, because a summary that does not say so is dropped.
  return markRetractedTrials(joinRecords(papers.filter((p) => !isRemoved(p.id)))).map((raw) => {
    const p = { ...raw };
    p.journal = journalName(p.journal);
    p.authors = p.authors.map((a) => { const name = MISPRINTED[a.name]; return name ? { ...a, name, ...(a.orcid ? {} : { id: slug(name) }) } : a; });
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
    p.conflicts = onlyInterests(MISREAD[p.id]?.was.test(p.conflicts ?? "") ? MISREAD[p.id].is : p.conflicts);
    p.funding = WRONG_FUNDER.has(p.id) ? null : onlyFunding(p.funding);
    p.isOpenAccess ||= isOpen(p.license);
    p.retractionNotice ??= null; // older files leave it out
    return withheld(tidied(current(addressed(p))));
  });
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
