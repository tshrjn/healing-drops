import { describe, expect, it } from "vitest";
import { cardOf, tileOf } from "../src/lib/card";
import { memoryCatalog } from "../src/lib/catalog/memory";
import { facts } from "../src/lib/quotes";
import { readPapers } from "../src/lib/store";
import { checkSummary, countsTooMany } from "../src/lib/summary";
import { againstOf, caveatOf, classifyTopics, designWords, isPlain, noComparison, resultDisputed, resultOf, studyLabel, underRetraction } from "../src/lib/taxonomy";
import type { Paper, Summary } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

const said = fixturePapers[1].summary!;
const trial = (summary: Partial<Summary>, more: Partial<Paper> = {}): Paper => ({ ...fixturePapers[1], aboutHomeopathy: true, studyType: "rct", ...more, summary: { ...said, studyDesign: "Randomised trial", blinding: "Double-blind", reportedResult: "favours-homeopathy", ...summary } });
const noted = (...notes: string[]) => ({ check: { ...said.check!, notes } });

describe("a result label", () => {
  it("is not given to another report of a retracted trial", () => {
    const p = trial({}, { retractedTrial: { number: "NCT09999991", report: "9005" } });
    expect([resultOf(trial({})), resultOf(p), cardOf(p).result, isPlain(cardOf(p))]).toEqual(["favours-homeopathy", null, undefined, true]);
  });
  it("is not given while the check questions it, for a benefit and for no difference alike", () => {
    for (const reportedResult of ["favours-homeopathy", "no-difference"] as const) {
      const p = trial({ reportedResult, ...noted("Result label: The authors do not say so.") });
      expect([resultOf(p), resultDisputed(p), facts(p)[0].text]).toEqual([null, true, "Not labelled"]);
      expect(resultOf(trial({ reportedResult, ...noted("Findings: One detail is missing.") }))).toBe(reportedResult);
    }
  });
});

describe("what sets a randomised trial apart from a double-blind one against placebo", () => {
  it("is read from the summary", () => {
    for (const [blinding, control, design, caveat] of [
      ["Double-blind", "Placebo", "Randomised trial", null], ["Blinded: participants, investigators and analyst", "Placebo", "Randomised trial", null], [null, "Placebo", "Double-blind randomised trial", null],
      ["Double-blind for homeopathy and placebo; no-intervention arm open-label", "Placebo, plus an open-label group", "Randomised trial", null],
      ["Open label", "Usual care", "Randomised trial", "open"], ["Non-blind (open label)", "Placebo", "Randomised trial", "open"], ["Carer ratings were unblinded", "Usual care", "Randomised trial", "open"], [null, "Usual care", "Open-label randomised trial", "open"],
      ["Double-blind", "Ibuprofen", "Randomised trial", "no-placebo"], ["Double-blind", "Another gel; no placebo", "Randomised trial", "no-placebo"], [null, "Usual care", "Randomised trial", "no-placebo"],
      ["Single-blind (participants only)", "Placebo", "Randomised trial", "single"], ["Observer-blinded", "Placebo", "Randomised trial", "single"], [null, "Placebo", "Randomised trial", "unstated"], [null, null, "Randomised placebo-controlled trial", "unstated"],
    ] as const) expect(caveatOf(trial({ blinding, control, studyDesign: design })), `${blinding} / ${control} / ${design}`).toBe(caveat);
  });
  it("is the same whatever the result, and changes no label", () => {
    for (const reportedResult of ["favours-homeopathy", "no-difference", "mixed", "unclear"] as const) {
      const p = trial({ reportedResult, blinding: "Open label" });
      expect([caveatOf(p), resultOf(p), isPlain(cardOf(p)), designWords(cardOf(p))]).toEqual(["open", reportedResult, true, ["Randomised trial", "open label"]]);
    }
    expect(caveatOf(trial({ blinding: "Open label" }, { studyType: "observational" }))).toBeNull();
    expect(isPlain(cardOf(trial({})))).toBe(false);
  });
});

describe("a treatment study without a comparison group", () => {
  it("is not called a trial", () => {
    const p = trial({ control: "No comparison group" }, { studyType: "clinical-trial" });
    expect([noComparison(p), studyLabel("clinical-trial", true), studyLabel("clinical-trial", false), studyLabel("rct", true)]).toEqual([true, "Uncontrolled study", "Clinical trial", "Randomised trial"]);
    expect(isPlain(cardOf(p))).toBe(true);
  });
  it("is known also when it sets its patients beside each other", () => {
    const alone = (control: string) => noComparison(trial({ control }, { studyType: "observational" }));
    expect(["No non-homeopathy comparison group; 2020 cases compared with 2021 cases", "No placebo or untreated comparison group"].map(alone)).toEqual([true, true]);
    expect(["No treatment comparison; users and non-users were compared", "No homeopathic medicine"].map(alone)).toEqual([false, false]);
  });
});

describe("the number of people", () => {
  const count = (participants: number, sampleSize: string, studyDesign = "Randomised trial") => countsTooMany({ participants, sampleSize, studyDesign, tldr: "" });
  it("is not the pool before exclusions", () => {
    expect([count(299, "299 patients included; 138 randomised"), count(138, "299 patients included; 138 randomised"), count(119, "119 patients (105 analysed per protocol)")]).toEqual([true, false, false]);
    expect([count(107, "107 patients; 103 mild cases analysed", "Case series"), count(103, "107 patients; 103 mild cases analysed", "Case series"), count(514, "514 COVID-19 cases analysed", "Case series")]).toEqual([true, false, false]);
    expect(count(150, "150 patients: 98 randomised and 52 non-randomised observed controls")).toBe(true);
    const { basis, model, sourceHash, promptVersion, generatedAt, check, ...draft } = trial({ participants: 299, sampleSize: "299 patients included; 138 randomised", tldr: "The authors report no difference." }).summary!;
    void [basis, model, sourceHash, promptVersion, generatedAt, check];
    expect(() => checkSummary(draft)).toThrow(/not randomised or analysed/);
  });
});

describe("child health", () => {
  it("is not the topic of a study of adults that an index filed under Adolescent", () => {
    const of = (title: string, abstract: string) => classifyTopics(title, ["Adolescent", "Adult", "Migraine"], abstract);
    expect(of("Homeopathy for migraine", "120 adults (18-60 years) took part.")).toEqual(["pain-musculoskeletal"]);
    expect(of("Homeopathy for migraine", "256 patients (6-60 years) took part.")).toContain("child-health");
    expect(of("Homeopathy for migraine in children", "")).toContain("child-health");
    expect(of("Homeopathy for migraine", "An 11-year-old girl was treated.")).toContain("child-health");
  });
});

describe("the papers in the catalogue", () => {
  const papers = readPapers("data/papers.ndjson"), by = new Map(papers.map((p) => [p.id, p]));
  it("are close to a question only when they have its condition or its people", async () => {
    const words = (p: Paper) => [p.title, p.summary?.tldr ?? "", ...p.abstract.map((s) => s.text)].join(" ").toLowerCase();
    const { items, total } = await memoryCatalog(papers).list({ sort: "relevance", q: "does homeopathy work for childhood diarrhoea", any: true, about: true });
    expect(items.slice(0, 3).map((c) => c.id)).toEqual(["12634583", "10784270", "8165068"]); // the three papers on just that
    expect(total).toBeGreaterThan(items.length);
    expect(items.filter((c) => !/childhood|diarrh/.test(words(by.get(c.id)!))).map((c) => c.id)).toEqual([]);
    // A review of many conditions is there because it names this one, and its card shows where.
    expect(items.find((c) => c.id === "12725250")?.match).toMatch(/childhood diarrhoea/);
  });
  it("show no count of people that holds more than were randomised or analysed", () => {
    expect(papers.filter((p) => p.summary && countsTooMany(p.summary)).map((p) => p.id)).toEqual([]);
    expect(["35736974", "30194492", "42720799"].map((id) => by.get(id)!.summary!.participants)).toEqual([null, 138, 98]);
  });
  it("label no result of a retracted trial, and none that the check questions", () => {
    const bad = papers.filter((p) => resultOf(p) && (p.isRetracted || p.retractedTrial || p.summary!.check!.notes.some((n) => n.startsWith("Result label"))));
    expect(bad.map((p) => p.id)).toEqual([]);
    expect(papers.filter((p) => p.retractedTrial).map((p) => p.id).sort()).toEqual(["28325221", "29871025", "33660386", "42720799"]);
    // What a paper compared is not printed as a plus for it either.
    expect(papers.filter((p) => underRetraction(p) && againstOf(p))).toEqual([]);
    for (const p of papers.filter((x) => x.retractedTrial)) expect(tileOf(cardOf(p)), p.id).toMatchObject({ lines: ["Linked to a retraction"], warn: true });
  });
  it("have no heading run into a statement, and no funder that is only a broken sentence", () => {
    expect(papers.filter((p) => /^(Declaration|Conflicts? of|Funding[:.]|StatementThe|funded by$)/i.test(p.conflicts ?? "") || /^(funded by$|Funding[:. ])/i.test(p.funding ?? "")).map((p) => p.id)).toEqual([]);
    expect(["37795998", "33303386"].map((id) => by.get(id)!.funding)).toEqual([null, null]);
  });
  it("have the types and subjects that reading them gives", () => {
    expect(["32610325", "10680199"].map((id) => by.get(id)!.studyType)).toEqual(["review", "review"]);
    expect([by.get("11451790")!.aboutHomeopathy, noComparison(by.get("36049774")!)]).toEqual([false, true]);
    expect(["42922208", "30194492"].filter((id) => by.get(id)!.topics.includes("child-health"))).toEqual([]);
  });
});
