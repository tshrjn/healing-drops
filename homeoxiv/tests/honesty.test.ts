import { describe, expect, it } from "vitest";
import { cardOf, tileOf } from "../src/lib/card";
import { memoryCatalog } from "../src/lib/catalog/memory";
import { facts } from "../src/lib/quotes";
import { current, readPapers, sourceHash } from "../src/lib/store";
import { checkSummary, countsTooMany } from "../src/lib/summary";
import { againstOf, caveatsIn, caveatsOf, classifyTopics, designWords, isPlain, noComparison, resultDisputed, resultOf, studyLabel, underRetraction } from "../src/lib/taxonomy";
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

describe("a summary written before another report of its trial was retracted", () => {
  const said = (tldr: string, p: Paper = trial({})) => ({ ...p, summary: { ...p.summary!, tldr, sourceHash: sourceHash(p) } }), linked = { retractedTrial: { number: "NCT09999991", report: "9005" } };
  it("is dropped, unless it says so itself, and no other summary changes", () => {
    const silent = said("An invented trial."), says = said("An invented trial. Another report of it was retracted.");
    expect([silent, says].map((p) => !!current(p).summary)).toEqual([true, true]);
    expect([silent, says].map((p) => !!current({ ...p, ...linked }).summary)).toEqual([false, true]);
    // One written since then holds, and falls again when the link turns out to be wrong.
    const p = said("An invented trial.", { ...trial({}), ...linked });
    expect([!!current(p).summary, !!current({ ...p, retractedTrial: null }).summary]).toEqual([true, false]);
    expect(sourceHash({ ...silent, retractedTrial: null })).toBe(sourceHash(silent));
  });
});

describe("what sets a randomised trial apart from a double-blind one against placebo", () => {
  it("is read from the summary", () => {
    for (const [blinding, control, design, caveat] of [
      ["Double-blind", "Placebo", "Randomised trial", ""], ["Blinded: participants, investigators and analyst", "Placebo", "Randomised trial", ""], [null, "Placebo", "Double-blind randomised trial", ""],
      ["Double-blind for homeopathy and placebo; no-intervention arm open-label", "Placebo, plus an open-label group", "Randomised trial", ""],
      ["Open label", "Usual care", "Randomised trial", "open no-placebo"], ["Non-blind (open label)", "Placebo", "Randomised trial", "open"], ["Carer ratings were unblinded", "Usual care", "Randomised trial", "open no-placebo"], [null, "Usual care", "Open-label randomised trial", "open no-placebo"],
      ["Double-blind", "Ibuprofen", "Randomised trial", "no-placebo"], ["Double-blind", "Another gel; no placebo", "Randomised trial", "no-placebo"], [null, "Usual care", "Randomised trial", "unstated no-placebo"], ["Assessor-blinded", "Usual care", "Randomised trial", "single no-placebo"],
      ["Single-blind (participants only)", "Placebo", "Randomised trial", "single"], ["Observer-blinded", "Placebo", "Randomised trial", "single"], [null, "Placebo", "Randomised trial", "unstated"], [null, null, "Randomised placebo-controlled trial", "unstated"],
    ] as const) expect(caveatsOf(trial({ blinding, control, studyDesign: design })).join(" "), `${blinding} / ${control} / ${design}`).toBe(caveat);
  });
  it("is the same whatever the result, and changes no label", () => {
    for (const reportedResult of ["favours-homeopathy", "no-difference", "mixed", "unclear"] as const) {
      const p = trial({ reportedResult, blinding: "Open label", control: "Usual care" });
      expect([caveatsOf(p), resultOf(p), isPlain(cardOf(p)), designWords(cardOf(p)), tileOf(cardOf(p)).lines]).toEqual([["open", "no-placebo"], reportedResult, true, ["Randomised trial", "open label", "no placebo"], ["Open label", "No placebo"]]);
    }
    expect(caveatsOf(trial({ blinding: "Open label" }, { studyType: "observational" }))).toEqual([]);
    expect(isPlain(cardOf(trial({})))).toBe(false);
  });
  it("is read from the title alone when there is nothing else, and never taken for granted", () => {
    const only = (title: string) => { const p = { ...trial({}), title, abstract: [], summary: null }; return [caveatsOf(p), cardOf(p).against]; };
    expect(only("A randomised single-blind trial")).toEqual([["single"], undefined]);
    expect(only("Homeopathy in chronic invented pain")).toEqual([["unstated"], undefined]);
    expect(only("A double-blind placebo-controlled trial")).toEqual([[], "blind"]);
  });
  it("still reads a card that holds one of them, from before all were kept", () => {
    const { caveats, ...old } = { ...cardOf(trial({ blinding: "Open label" })), caveat: "open" as const };
    expect([caveats, caveatsIn(old), isPlain(old), designWords(old), tileOf(old).lines]).toEqual([["open"], ["open"], true, ["Randomised trial", "open label"], ["Open label, placebo"]]);
  });
});

describe("a treatment study without a comparison group", () => {
  it("is not called a trial", () => {
    const p = trial({ control: "No comparison group" }, { studyType: "clinical-trial" });
    expect([noComparison(p), studyLabel("clinical-trial", true), studyLabel("clinical-trial", false), studyLabel("rct", true), studyLabel("rct", false)]).toEqual([true, "Uncontrolled study", "Clinical trial", "Uncontrolled study", "Randomised trial"]);
    expect(isPlain(cardOf(p))).toBe(true);
  });
  it("is known also when it sets its patients beside each other", () => {
    const alone = (control: string) => noComparison(trial({ control }, { studyType: "observational" }));
    expect(["No non-homeopathy comparison group; 2020 cases compared with 2021 cases", "No placebo or untreated comparison group"].map(alone)).toEqual([true, true]);
    expect(["No treatment comparison; users and non-users were compared", "No homeopathic medicine"].map(alone)).toEqual([false, false]);
  });
});

describe("the warning that nobody was compared", () => {
  const alone = (studyDesign: string, more: Partial<Summary> = {}, type: Paper["studyType"] = "observational") => noComparison(trial({ studyDesign, control: "No comparison group", ...more }, { studyType: type }));
  it("is not put on a survey, an interview study or a paper on a method, which try no treatment", () => {
    for (const d of ["Cross-sectional online survey", "Qualitative interview study with thematic analysis", "Three-round Delphi consensus study", "Psychometric validation study", "Retrospective analysis of general practice prescribing data"]) expect(alone(d), d).toBe(false);
    for (const d of ["Methodological analysis of prognostic factor research data", "Development and testing of a symptom-based algorithm", "Patent database survey"]) expect(alone(d, {}, "other"), d).toBe(false);
    const p = trial({ studyDesign: "Cross-sectional online survey", control: "No comparison group" }, { studyType: "observational" });
    // It does not become a study that compared something.
    expect([againstOf(p), cardOf(p).groups, designWords(cardOf(p)), tileOf(cardOf(p)).warn]).toEqual([null, undefined, ["Observational"], false]);
  });
  it("stays where people were treated and followed, or were asked how a treatment had gone", () => {
    for (const d of ["Prospective observational study", "Retrospective chart review", "Single-arm, before-and-after questionnaire study", "Patient survey with follow-up questionnaire", "Patient self-assessment outcome survey", "Observational study using likelihood ratios"]) expect(alone(d), d).toBe(true);
    expect(alone("Cross-sectional questionnaire survey", { tldr: "The authors report high satisfaction with homeopathic care." })).toBe(true);
    expect(alone("Small qualitative interview study", { tldr: "Five patients reported improved well-being." })).toBe(true);
    expect(alone("Cross-sectional online survey", {}, "clinical-trial")).toBe(true); // a treatment study by its type
  });
  it("is given where the comparison is not stated and the summary says that none is described", () => {
    const limits = (l: string) => alone("Retrospective analysis of prophylaxis data", { control: null, limitations: [l] });
    expect([limits("No clear untreated comparison group is described, so the study cannot show a cause."), limits("The groups differed in age."), limits("No comparison of doses was made.")]).toEqual([true, false, false]);
  });
  it("is part of the note on the kind of study, for a treatment study without the comparison", () => {
    const note = (control: string) => facts(trial({ control }, { studyType: "clinical-trial" })).find((f) => f.label === "Study type")!.note;
    expect(note("No comparison group")).toMatch(/nobody had a different treatment.*cannot show/);
    expect(note("Usual care")).toBe("A treatment study in people, not recorded as randomised.");
  });
});

describe("a card", () => {
  it("says that a maker of the medicines is involved, whatever the paper found", () => {
    const of = (more: Partial<Paper>, reportedResult: Summary["reportedResult"] = "favours-homeopathy") => cardOf(trial({ reportedResult }, more)).company;
    for (const r of ["favours-homeopathy", "no-difference", "favours-comparator"] as const) expect(of({ funding: "The study was funded by Heel GmbH." }, r), r).toBe(true);
    expect([of({ funding: "Funded by a university." }), of({ funding: null, conflicts: "None declared." }), of({ conflicts: "A.B. received consultancy fees from Heel." })]).toEqual([undefined, undefined, true]);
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
  it("have no summary that is silent about a retraction in the same trial", () => {
    for (const p of papers.filter((x) => x.retractedTrial && x.summary)) expect(p.summary!.tldr, p.id).toMatch(/retract/i);
    // Their summaries were written before it was known, and wait for a new one. The third said it already.
    expect(["29871025", "28325221", "42720799"].map((id) => !!by.get(id)!.summary)).toEqual([false, false, true]);
  });
  it("tell of a trial without a summary or an abstract only what its title says", () => {
    expect(["35569230", "9137850", "2506969"].map((id) => caveatsOf(by.get(id)!))).toEqual([["single"], ["unstated"], ["unstated"]]);
    // Two groups that both had homeopathy, one of people with diabetes: nobody was allocated a treatment.
    const diabetes = by.get("34197339")!;
    expect([studyLabel(diabetes.studyType, noComparison(diabetes)), isPlain(cardOf(diabetes))]).toEqual(["Uncontrolled study", true]);
    expect(facts(diabetes).map((f) => f.note).join(" ")).not.toMatch(/random/);
  });
  it("say of an observational study that nobody was put into a group at random, not that nobody was treated for it", () => {
    for (const id of ["35768003", "37952513", "34666409"]) expect(facts(by.get(id)!).find((f) => f.label === "Study type")!.note, id).toMatch(/without putting them into groups at random, even where a treatment was given/);
  });
  it("are not on homeopathy when they name it once in passing", () => {
    for (const id of ["39896883", "32163451", "36694394", "29978637", "34132429", "31937731", "36610811", "26423465", "20189002", "27657370", "28867936", "31752655", "34178413", "16960457", "16408522"]) expect(by.get(id)!.aboutHomeopathy, id).toBe(false);
    // On policy or evidence that covers it, with a homeopath as one of two subjects, or on harm at a homeopathic centre. A safety report never drops out of view.
    for (const id of ["29699954", "37222411", "42060370", "29249723", "34394797"]) expect(by.get(id)!.aboutHomeopathy, id).toBe(true);
  });
  it("have no section twice, and no declaration that is about something else or begins in the middle of a word", () => {
    expect(papers.filter((p) => new Set(p.abstract.map((s) => `${s.label}|${s.text}`)).size < p.abstract.length).map((p) => p.id)).toEqual([]);
    expect(by.get("39778535")!.summary).not.toBeNull();
    expect(["17101037", "42054752", "30943821"].map((id) => [by.get(id)!.conflicts, by.get(id)!.funding].join("|"))).toEqual([expect.stringMatching(/^TT is employed as a homeopathic practitioner by the UK NHS\./), expect.stringMatching(/^\|/), expect.stringMatching(/Urmia University of Medical Sciences$/)]);
    expect(by.get("39529320")!.conflicts).toMatch(/^… company donated the water samples/);
    expect(papers.filter((p) => /^\p{Ll}/u.test(p.conflicts ?? "") || /^\p{Ll}/u.test(p.funding ?? "") || /Error!/.test(`${p.conflicts}${p.funding}`)).map((p) => p.id)).toEqual([]);
  });
  it("warn of a missing comparison where a treatment was tried, and not on a survey or a method", () => {
    const of = (...ids: string[]) => ids.map((id) => noComparison(by.get(id)!));
    // On a method, a survey of a population, one of pharmacists, a Delphi study, interviews with provers.
    expect(of("40446840", "36169510", "37105218", "39649353", "32052393")).toEqual([false, false, false, false, false]);
    // Prophylaxis on a mass scale, two cohorts of patients, a survey of patients' own gains, satisfied patients, a decision aid.
    expect(of("36074959", "16266440", "42722365", "11479784", "14960096", "42534408")).toEqual([true, true, true, true, true, true]);
    // "No homeopathic intervention" is what the other group had. No other answer that starts with "No" is shown as a comparison.
    expect(papers.filter((p) => ["observational", "other"].includes(p.studyType) && !noComparison(p) && /^\s*no\b/i.test(p.summary?.control ?? "") && againstOf(p)).map((p) => p.summary!.control)).toEqual(
      expect.arrayContaining(["No homeopathic intervention", "No homeopathy dispensing (no placebo)"]));
    for (const control of ["No comparison group", "No control group", "No placebo", "No placebo or untreated comparison group", "None", "No treatment comparison; users and non-users were compared", "Not stated"]) expect(againstOf(trial({ control }, { studyType: "observational" })), control).toBeNull();
    for (const control of ["No homeopathic intervention", "No specific therapy (no placebo)", "No homeopathic treatment"]) expect(againstOf(trial({ control }, { studyType: "observational" })), control).toBe("group");
  });
  it("have no heading run into a statement, and no funder that is only a broken sentence", () => {
    expect(papers.filter((p) => /^(Declaration|Conflicts? of|Funding[:.]|StatementThe|funded by$)/i.test(p.conflicts ?? "") || /^(funded by$|Funding[:. ])/i.test(p.funding ?? "")).map((p) => p.id)).toEqual([]);
    expect(["37795998", "33303386"].map((id) => by.get(id)!.funding)).toEqual([null, null]);
  });
  it("have the types and subjects that reading them gives", () => {
    expect(["32610325", "10680199"].map((id) => by.get(id)!.studyType)).toEqual(["review", "review"]);
    expect([by.get("11451790")!.aboutHomeopathy, noComparison(by.get("36049774")!)]).toEqual([false, true]);
    expect(by.get("37952513")!.studyType).toBe("observational"); // "Prospective, Open-Label, Community-Based, Parallel Cohort Study"
    expect(["42922208", "30194492"].filter((id) => by.get(id)!.topics.includes("child-health"))).toEqual([]);
  });
});
