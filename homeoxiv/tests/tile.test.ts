import { describe, expect, it } from "vitest";
import { cardOf, tileOf } from "../src/lib/card";
import { againstOf, pooled } from "../src/lib/taxonomy";
import type { Paper, StudyType, Summary } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

const [bare, summarised] = fixturePapers;
const make = (studyType: StudyType, said: Partial<Summary> = {}, more: Partial<Paper> = {}): Paper => ({ ...summarised, aboutHomeopathy: true, studyType, summary: { ...summarised.summary!, participants: null, reportedResult: "unclear", ...said }, ...more });
const tile = (...p: Parameters<typeof make>) => tileOf(cardOf(make(...p)));
const blinded = { tldr: "A double-blind trial.", studyDesign: "Randomised, double-blind trial", blinding: "Double-blind", control: "Placebo" };

describe("the drawing on a card without a figure", () => {
  it("shows people, comparison, blinding and the authors' result, in plain words", () => {
    expect(tile("rct", { ...blinded, participants: 1240, reportedResult: "no-difference" })).toEqual({ count: ["1,240", "people"], lines: ["Double-blind", "Vs placebo"], warn: false, result: "no difference" });
    expect(tile("rct", { ...blinded, participants: 1 }).count).toEqual(["1", "person"]);
  });

  it("never claims a comparison or blinding that is not on record", () => {
    expect(tile("rct", { blinding: "Open label", control: "Usual care", studyDesign: "Open trial", tldr: "An open trial." }).lines).not.toContain("Double-blind");
    expect(againstOf(make("observational", { control: "No control group" }))).toBeNull();
    expect(againstOf(make("observational", { control: null }))).toBeNull();
    expect(againstOf(make("observational", { control: "Usual care" }))).toBe("group");
    expect(againstOf(make("clinical-trial", { control: "Identical placebo" }))).toBe("placebo");
    expect(tile("systematic-review").lines).toEqual(["Appraises other studies"]);
  });

  it("warns where a study has no comparison group", () => {
    const t = tile("case-report", { control: null, participants: 1 });
    expect([t.lines[0], t.warn]).toEqual(["No comparison group", true]);
  });

  it("says what kind of paper it is when it is not a study of people", () => {
    expect([tile("laboratory", { control: null }).lines[0], tile("protocol").lines[0], tile("commentary").lines[0]]).toEqual(["Not in people", "No results yet", "Not a study"]);
  });

  it("repeats nothing from a retracted paper", () => {
    expect(tile("rct", { ...blinded, participants: 90, reportedResult: "favours-homeopathy" }, { isRetracted: true })).toEqual({ count: null, lines: ["Withdrawn by the journal"], warn: true, result: null });
  });

  it("has a kind of study for a paper without a summary", () => {
    expect(tileOf(cardOf({ ...bare, abstract: [], summary: null } as Paper))).toMatchObject({ count: null, result: null });
  });

  it("counts the studies of a review in the summary's own word, and only when it gives a number that was included", () => {
    const n = (sampleSize: string) => pooled(make("systematic-review", { sampleSize }));
    expect([n("32 trials with 1,778 people"), n("Six systematic reviews"), n("1,204 records and 75 randomised controlled trials")]).toEqual([{ n: 32, of: "trials" }, { n: 6, of: "reviews" }, expect.objectContaining({ n: 75, of: "trials" })]);
    expect([n("Not stated"), n("Total not stated; 110 trials"), n("400 participants")]).toEqual([null, null, null]);
    expect(pooled(make("rct", { sampleSize: "2 trials" }))).toBeNull();
  });
});
