import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { joinRecords, keepIds } from "../src/lib/ingest/carry";
import { readPapers, sourceHash, writePapers } from "../src/lib/store";
import type { Paper, Summary } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

/** A file from before the rules in store.ts, which `writePapers` would put right. */
const older = (file: string, list: Paper[]) => writeFileSync(file, list.map((p) => JSON.stringify(p)).join("\n"));
const make = (o: Partial<Paper>): Paper => ({ ...fixturePapers[0], pmid: null, pmcid: null, doi: null, ...o });

describe("ids that survive a refresh", () => {
  it("keeps the first id when a PMC record or preprint gains a PMID", () => {
    const before = [make({ id: "PMC9", pmcid: "PMC9" }), make({ id: "PPR7", doi: "10.1/x" })];
    const after = [make({ id: "501", pmid: "501", pmcid: "PMC9" }), make({ id: "502", pmid: "502", doi: "10.1/X" }), make({ id: "503", pmid: "503" })];
    expect(keepIds(before, after).map((p) => p.id)).toEqual(["PMC9", "PPR7", "503"]);
    expect(keepIds(keepIds(before, after), after).map((p) => p.id)).toEqual(["PMC9", "PPR7", "503"]); // and again next time
  });
  it("does not join records on a DOI that several of them share", () => {
    const before = [make({ id: "1", pmid: "1", doi: "10.1/issue" })];
    const after = [make({ id: "1", pmid: "1", doi: "10.1/issue" }), make({ id: "2", pmid: "2", doi: "10.1/issue" })];
    expect(keepIds(before, after).map((p) => p.id)).toEqual(["1", "2"]);
    expect(keepIds([before[0]], [after[1], make({ id: "3", pmid: "3", doi: "10.1/issue" })]).map((p) => p.id)).toEqual(["2", "3"]);
  });
  it("never gives two records one id", () => {
    const before = [make({ id: "PMC9", pmcid: "PMC9", doi: "10.1/x" })];
    const after = [make({ id: "8", pmid: "8", pmcid: "PMC9" }), make({ id: "9", pmid: "9", doi: "10.1/x" })];
    expect(new Set(keepIds(before, after).map((p) => p.id)).size).toBe(2);
  });
});

describe("two records of one paper", () => {
  const title = "Management of non-organic sleep disorders: a cohort study";
  const thin = make({ id: "42", pmid: "42", doi: "10.1/s", title, institutions: [], abstract: [{ label: null, text: "One block." }], citedBy: 3 });
  const full = make({ id: "43", pmid: "43", doi: "10.1/S", title: "Management of Nonorganic Sleep Disorders: A Cohort Study", citedBy: 1 });
  it("become the fuller one, which keeps the number of the other", () => {
    expect(joinRecords([thin, full])).toEqual([{ ...full, also: ["42"], citedBy: 3 }]);
    expect(joinRecords([full, thin]).map((p) => p.id)).toEqual(["43"]);
  });
  it("keep the one chosen first, whatever the source says later", () => {
    const before = joinRecords([thin, full]), richer = { ...thin, institutions: full.institutions, abstract: full.abstract }, poorer = { ...full, institutions: [], abstract: [] };
    expect(joinRecords([richer, poorer], before).map((p) => [p.id, p.also])).toEqual([["43", ["42"]]]);
    expect(joinRecords([poorer], before)[0].also).toEqual(["42"]); // the source has dropped the other one
    expect(joinRecords(before)).toEqual(before);
  });
  it("are retracted if either is", () => {
    const notice = { url: "https://example.org/n", reference: null };
    expect(joinRecords([{ ...thin, isRetracted: true, retractionNotice: notice }, full])[0]).toMatchObject({ id: "43", isRetracted: true, retractionNotice: notice });
  });
  it("stay apart when only the DOI or only the title is shared", () => {
    expect(joinRecords([full, { ...thin, title: `Erratum: ${title}` }])).toHaveLength(2);
    expect(joinRecords([full, { ...thin, doi: "10.1/other" }])).toHaveLength(2);
    expect(joinRecords([{ ...full, doi: null }, { ...thin, doi: null }])).toHaveLength(2);
  });
});

describe("figures and PDFs in an older file", () => {
  it("are shown only under a licence that lets this site show them", () => {
    const file = join(mkdtempSync(join(tmpdir(), "hx-")), "p.ndjson"), base = fixturePapers.find((p) => p.id === "9001")!;
    const figure = (license: string) => ({ url: "https://example.org/f.png", caption: "Flow chart of the trial", license, attribution: "Invented" });
    const read = (license: string | null, own = "CC BY") => { older(file, [{ ...base, license, figure: figure(own), moreFigures: [figure("CC BY-NC")], pdfUrl: "https://example.org/f.pdf" }]); const p = readPapers(file)[0]; return [!!p.figure, !!p.moreFigures, !!p.pdfUrl]; };
    expect(read("CC BY")).toEqual([true, false, true]);
    expect(read("CC BY", "CC BY-NC")).toEqual([false, false, true]);
    expect(read("CC BY-ND")).toEqual([false, false, true]);
    for (const l of ["CC BY-NC", null]) expect(read(l)).toEqual([false, false, false]);
  });
});

describe("summaries tied to their source", () => {
  const file = join(mkdtempSync(join(tmpdir(), "hx-")), "p.ndjson");
  const done = fixturePapers.find((p) => p.summary)!;
  const through = (p: Paper) => { older(file, [p]); return readPapers(file)[0]; };
  it("are dropped after a retraction or a corrected abstract, and kept otherwise", () => {
    const p = { ...done, summary: { ...done.summary!, sourceHash: sourceHash(done) } };
    expect(through(p).summary?.tldr).toBe(done.summary!.tldr);
    expect(through({ ...p, citedBy: 99, funding: "New" }).summary).not.toBeNull();
    expect(through({ ...p, isRetracted: true }).summary).toBeNull();
    expect(through({ ...p, abstract: [{ label: null, text: "Corrected." }] }).summary).toBeNull();
  });
  it("stay with a title that was only printed in capitals", () => {
    const loud = { ...done, title: "TESTUM FOR HAY FEVER: AN INVENTED TRIAL" }, once = through({ ...loud, summary: { ...done.summary!, sourceHash: sourceHash(loud) } });
    expect(once.title).toBe("Testum for hay fever: an invented trial");
    expect(once.summary).not.toBeNull();
    expect(through(once)).toEqual(once);
  });
  it("stay with an abstract whose section names were tidied", () => {
    const twice = { ...done, abstract: [{ label: "Introduction", text: "Background: Invented words." }, { label: "Background", text: "and purpose. Why it was done." }, { label: "Methods", text: "Design: A survey." }, { label: "Results", text: "Background: noise was low." }, { label: "Conclusion", text: "The MO: dified NAR: anjo C: riteria." }] };
    const once = through({ ...twice, summary: { ...done.summary!, sourceHash: sourceHash(twice) } });
    expect(once.abstract).toEqual([{ label: "Introduction", text: "Invented words." }, { label: "Background and purpose", text: "Why it was done." }, { label: "Methods", text: "Design: A survey." }, { label: "Results", text: "Background: noise was low." }, { label: "Conclusion", text: "The MOdified NARanjo Criteria." }]);
    expect(once.summary).not.toBeNull();
    expect(through(once)).toEqual(once);
  });
  it("are hidden when they were written from a full paper and never checked, or the full paper has changed since", () => {
    const by = (o: Partial<Summary>, p: Partial<Paper> = {}) => through({ ...done, ...p, summary: { ...done.summary!, sourceHash: sourceHash(done), check: undefined, ...o } }).summary !== null;
    const check = { model: "x", version: 1, checkedAt: "2026-01-01T00:00:00.000Z", rewritten: false, notes: [] }, full = { basis: "full-text", promptVersion: 5, check, fullTextHash: "a" } as const;
    expect([by({ basis: "full-text", promptVersion: 4 }), by({ promptVersion: 4 }), by({ promptVersion: 5 })]).toEqual([false, true, false]);
    expect([by(full), by(full, { fullTextHash: "a" }), by(full, { fullTextHash: "b" })]).toEqual([true, true, false]);
  });
  it("made before fingerprints existed are stamped once", () => {
    const old = through({ ...done, summary: { ...done.summary!, sourceHash: "" } });
    expect(old.summary?.sourceHash).toBe(sourceHash(done));
    expect(through({ ...old, isRetracted: true }).summary).toBeNull();
  });
});

describe("what is settled when the file is read", () => {
  const file = join(mkdtempSync(join(tmpdir(), "hx-")), "p.ndjson");
  const read = (...list: Paper[]) => { older(file, list); return new Map(readPapers(file).map((p) => [p.id, p])); };
  const [a, b, c, d] = fixturePapers, says = (p: Paper, text: string, more: Partial<Paper> = {}): Paper => ({ ...p, abstract: [{ label: null, text }], ...more });
  it("a Creative Commons licence makes a paper open access, and a retracted paper has no PDF here", () => {
    const m = read({ ...b, license: "CC BY-NC-ND", isOpenAccess: false }, { ...c, license: null, isOpenAccess: false }, { ...d, isRetracted: true, pdfUrl: "https://example.org/x.pdf" });
    expect([m.get("9002")!.isOpenAccess, m.get("9003")!.isOpenAccess, m.get("9004")!.pdfUrl]).toEqual([true, false, null]);
  });
  it("a paper on a trial with a retracted report points to that report, by the number both print", () => {
    const m = read(says(a, "Registered: NCT 09999991."), says(b, "ClinicalTrials.gov NCT09999991", { isRetracted: true }), says(c, "Registered as CTRI/2018/09/015641."), says(d, "Registry of India (2018/09/015641)", { isRetracted: true }));
    expect(m.get("9001")!.retractedTrial).toEqual({ number: "NCT09999991", report: "9002" });
    expect(m.get("9003")!.retractedTrial).toEqual({ number: "CTRI/2018/09/015641", report: "9004" });
    expect(m.get("9002")!.retractedTrial).toBeNull();
    writePapers(file, [...m.values()]); expect(readFileSync(file, "utf8")).not.toContain("retractedTrial");
    expect(read(says(a, "NCT09999991"), says(b, "NCT09999992", { isRetracted: true })).get("9001")!.retractedTrial).toBeNull();
  });
  it("a paper with the title of a retracted paper and an author in common points to it, with or without a number", () => {
    const title = "Healing of wounds under an invented remedy", with_ = (p: Paper, more: Partial<Paper>) => ({ ...p, title, ...more });
    const by = (p: Paper, ...names: string[]) => names.map((name, i) => ({ ...p.authors[0], id: `${name.toLowerCase().replaceAll(" ", "-")}`, name, institutionIds: [], position: i })) as Paper["authors"];
    const gone = with_(b, { isRetracted: true, authors: by(b, "Ada Fixture", "Bo Fixture") });
    expect(read(gone, with_(a, { title: `${title}.`, authors: by(a, "Bo Fixture") })).get("9001")!.retractedTrial).toEqual({ number: null, report: "9002" });
    // The same words from other people, a short title that many papers share, and the notice itself.
    expect(read(gone, with_(a, { authors: by(a, "Cy Other") })).get("9001")!.retractedTrial).toBeNull();
    expect(read({ ...gone, title: "Arnica in surgery" }, with_(a, { title: "Arnica in surgery", authors: by(a, "Bo Fixture") })).get("9001")!.retractedTrial).toBeNull();
    expect(read(gone, with_(a, { title: `Retraction: ${title}`, authors: by(a, "Bo Fixture") })).get("9001")!.retractedTrial ?? null).toBeNull();
  });
  it("the trials named by hand are still in the catalogue", () => {
    const seed = new Map(readPapers("data/papers.ndjson").map((p) => [p.id, p]));
    for (const id of ["42720799", "29871025", "28325221"]) expect(seed.has(seed.get(id)!.retractedTrial!.report), id).toBe(true);
    expect([...seed.values()].filter((p) => p.retractedTrial && (p.isRetracted || /^retraction/i.test(p.title)))).toEqual([]);
  });
});

describe("the file on disk", () => {
  it("holds what is read from it, in one order, whatever a source or an older file said", () => {
    const dir = mkdtempSync(join(tmpdir(), "hx-")), one = join(dir, "1.ndjson"), two = join(dir, "2.ndjson");
    // Every label that an index could give, on every real paper, with the fields the other way round.
    const real = readPapers("data/papers.ndjson"), types = [...new Set(real.map((p) => p.studyType))];
    expect(types.length).toBeGreaterThan(8);
    for (const studyType of [undefined, ...types]) {
      const raw = real.map((p) => ({ ...p, isOpenAccess: false, retractionNotice: p.retractionNotice ?? undefined, ...(studyType && { studyType }) }));
      older(one, raw.map((p) => Object.fromEntries(Object.entries(p).reverse()) as Paper));
      const read = readPapers(one); writePapers(one, raw); writePapers(two, readPapers(one));
      expect(readFileSync(two, "utf8") === readFileSync(one, "utf8"), `written twice as ${studyType}`).toBe(true);
      expect(new Map(readPapers(one).map((p) => [p.id, p])), String(studyType)).toEqual(new Map(read.map((p) => [p.id, p])));
    }
  }, 60_000);
});
