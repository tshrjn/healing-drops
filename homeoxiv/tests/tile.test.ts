import { describe, expect, it } from "vitest";
import { besideFigure, cardOf, tileOf } from "../src/lib/card";
import { groupsIn, pack, share, subjectIn } from "../src/lib/drawing";
import { againstOf, pooled } from "../src/lib/taxonomy";
import type { Paper, StudyType, Summary } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

const [bare, summarised] = fixturePapers;
const make = (studyType: StudyType, said: Partial<Summary> = {}, more: Partial<Paper> = {}): Paper => ({ ...summarised, aboutHomeopathy: true, studyType, summary: { ...summarised.summary!, participants: null, reportedResult: "unclear", ...said }, ...more });
const tile = (...p: Parameters<typeof make>) => tileOf(cardOf(make(...p)));
const blinded = { tldr: "A double-blind trial.", studyDesign: "Randomised, double-blind trial", blinding: "Double-blind", control: "Placebo" };

describe("the drawing on a card without a figure", () => {
  it("shows people, comparison, blinding and the authors' result, in plain words", () => {
    expect(tile("rct", { ...blinded, participants: 1240, reportedResult: "no-difference" })).toEqual({ count: ["1,240", "people"], kind: null, lines: ["Double-blind, placebo"], warn: false, result: ["Authors report", "no difference"], groups: [1240] });
    expect(tile("rct", { ...blinded, participants: 1 }).count).toEqual(["1", "person"]);
  });

  it("says that a result is unclear as plainly as it says that there was a benefit", () => {
    const of = (reportedResult: Summary["reportedResult"]) => tile("rct", { ...blinded, participants: 40, reportedResult }).result;
    expect([of("unclear"), of("favours-homeopathy")]).toEqual([["Result:", "unclear"], ["Authors report", "a benefit"]]);
  });
  it("loses no fact when a figure of the paper takes its place", () => {
    const of = (...p: Parameters<typeof make>) => besideFigure(cardOf(make(...p)));
    expect([of("laboratory", { control: null }), of("systematic-review", { sampleSize: "32 trials with 1,778 people" }), of("protocol"), of("rct", blinded)]).toEqual([["Not in people"], ["32 trials"], ["No results yet"], []]);
    expect(of("systematic-review", { sampleSize: "32 trials" }, { isRetracted: true })).toEqual([]);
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
    expect(tile("rct", { ...blinded, participants: 90, reportedResult: "favours-homeopathy" }, { isRetracted: true })).toEqual({ count: null, kind: null, lines: ["Withdrawn by the journal"], warn: true, result: null, groups: null });
  });

  it("names the kind of study and the topic of a paper without a summary, so that it is never empty", () => {
    expect(tileOf(cardOf({ ...bare, abstract: [], summary: null } as Paper))).toMatchObject({ count: null, kind: "Randomised trial", lines: ["Blinding not stated"], result: null, groups: null });
    expect(tileOf(cardOf({ ...bare, studyType: "other", summary: null, topics: ["skin"] } as Paper))).toMatchObject({ kind: "Other paper", lines: ["Skin"] });
  });

  it("splits the people into groups only when the sizes are on record, for a study that compared them", () => {
    const said = { ...blinded, participants: 60, sampleSize: "60 patients (30 homeopathy, 30 placebo)" };
    expect(tile("rct", said).groups).toEqual([30, 30]);
    expect(tile("rct", { ...said, sampleSize: "60 patients" }).groups).toEqual([60]);
    expect(tile("case-report", { ...said, control: null }).groups).toEqual([60]);
    expect(tile("rct", said, { isRetracted: true }).groups).toBeNull();
  });

  it("says what laboratory work was done in, only when the record says it", () => {
    const lab = (studyDesign: string | null, title = "An invented title") => tile("laboratory", { control: null, studyDesign: studyDesign as string }, { title, topics: [] }).kind;
    expect([lab("Experiment in rats"), lab("Wheat seedling assay"), lab("Cell culture experiment"), lab("Spectroscopy of dilutions")]).toEqual(["Study in animals", "Study in plants", "Study in cells", "Laboratory study"]);
  });

  it("counts the studies of a review in the summary's own word, and only when it gives a number that was included", () => {
    const n = (sampleSize: string) => pooled(make("systematic-review", { sampleSize }));
    expect([n("32 trials with 1,778 people"), n("Six systematic reviews"), n("1,204 records and 75 randomised controlled trials")]).toEqual([{ n: 32, of: "trials" }, { n: 6, of: "reviews" }, expect.objectContaining({ n: 75, of: "trials" })]);
    expect([n("Not stated"), n("Total not stated; 110 trials"), n("400 participants")]).toEqual([null, null, null]);
    expect(pooled(make("rct", { sampleSize: "2 trials" }))).toBeNull();
  });
});

describe("the numbers behind a drawing", () => {
  it("let one dot stand for one person, or for a round number of them", () => {
    expect(share([24])).toEqual({ each: 1, dots: [24] });
    expect(share([60, 60])).toEqual({ each: 2, dots: [30, 30] });
    expect(share([211])).toEqual({ each: 5, dots: [42] });
    expect(share([5000, 1]).dots[1]).toBe(1); // a small group never disappears
    for (const n of [1, 59, 61, 999, 18_754, 2_000_000]) expect(share([n]).dots[0], String(n)).toBeLessThanOrEqual(60);
  });
  it("stay in the box, each at a place of its own, with the groups apart", () => {
    for (const dots of [[1], [30, 30], [60], [7, 3, 12], [1, 59]]) {
      const { cell, at } = pack(dots, 136, 60);
      expect(at).toHaveLength(dots.reduce((a, b) => a + b, 0));
      expect(new Set(at.map(String)).size).toBe(at.length);
      for (const [x, y] of at) expect(x - cell / 2 >= -0.01 && x + cell / 2 <= 136.01 && y - cell / 2 >= -0.01 && y + cell / 2 <= 60.01, `${dots} ${x},${y}`).toBe(true);
    }
    const { cell, at } = pack([4, 4], 136, 60);
    expect(at[4][0] - Math.max(...at.slice(0, 4).map(([x]) => x))).toBeGreaterThan(cell + 5);
  });
  it("take group sizes only from groups that were compared and add up to everybody", () => {
    expect(groupsIn("60 patients (30 homeopathy, 30 placebo)", 60)).toEqual([30, 30]);
    expect(groupsIn("54 participants (27 per group)", 54)).toEqual([27, 27]);
    expect(groupsIn("1,200 people: 700 homeopathy group, 500 usual care", 1200)).toEqual([700, 500]);
    for (const [s, n] of [["60 patients (30 homeopathy, 28 placebo)", 60], ["60 adults (20 men, 40 women)", 60], ["60 patients", 60], ["100 people (60 per group)", 100], [null, 60], ["30 homeopathy, 30 placebo", null]] as const) expect(groupsIn(s, n), String(s)).toBeNull();
  });
  it("take the living thing from the design first, and nothing when it is unclear", () => {
    expect(subjectIn("In vitro study of a mouse cell line", "x")).toBe("cells");
    expect(subjectIn("Laboratory experiment", "Effect on rats")).toBeNull(); // the design is what we hold, and it does not say
    expect(subjectIn(null, "Effect on rats")).toBe("animals");
    expect(subjectIn("Study in rats and wheat seedlings", "x")).toBeNull();
    expect(subjectIn("Plant-derived remedy in broilers", "x")).toBe("animals");
  });
});
