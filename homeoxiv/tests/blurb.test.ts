import { describe, expect, it } from "vitest";
import { blurb, description, partialSample, parts } from "../src/lib/blurb";
import { withheld } from "../src/lib/store";
import { noComparison, resultOf } from "../src/lib/taxonomy";
import type { Paper, StudyType } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

const [bare, summarised] = fixturePapers;
const long: Paper = { ...summarised, aboutHomeopathy: true, studyType: "rct", summary: { ...summarised.summary!, tldr: `${"Invented words about a trial ".repeat(9)}and it found no difference.`, reportedResult: "favours-homeopathy", check: { model: "invented", version: 1, checkedAt: "2025-01-01", rewritten: false, notes: [] } } };

describe("short text about a paper", () => {
  it("says who wrote it and never cuts a summary before its result", () => {
    expect(blurb(long)).toEqual({ label: "AI summary", text: long.summary!.tldr });
    expect(description(long)).toBe(`AI summary: ${long.summary!.tldr} Not medical advice.`);
    expect(description({ ...long, studyType: "case-report" })).toMatch(/^No comparison group\. AI summary: .* Not medical advice\.$/);
    expect(blurb(bare)).toEqual({ label: "From the abstract", text: "Invented abstract number 9001." });
    const cut = description({ ...bare, abstract: [{ label: null, text: "word ".repeat(100) }] });
    expect(cut).toMatch(/^From the abstract: .*word\.\.\. Not medical advice\.$/);
    expect(cut.length).toBeLessThan(225);
    expect(blurb({ ...bare, abstract: [] })).toBeNull();
  });
  it("repeats no result of a retracted paper", () => {
    const gone = { ...long, isRetracted: true };
    expect(JSON.stringify([blurb(gone), description(gone), withheld(gone).summary])).not.toMatch(/Invented|difference/);
    expect(description(gone)).toMatch(/^Retracted\. /);
  });
});

describe("a card", () => {
  const lead = "Randomised trial of Arnica in 40 adults. ", rest = "The authors report no difference from placebo.";
  it("leaves out the opening on a phone only when its tags give the design and the sample", () => {
    expect(parts("rct", 40, lead + rest)).toEqual([lead, rest]);
    expect(parts("rct", null, lead + rest)).toEqual(["", lead + rest]); // no tag shows the 40
    expect(parts("systematic-review", null, `Review of nine trials. ${rest}`)).toEqual(["", `Review of nine trials. ${rest}`]);
    expect(parts("laboratory", null, `Study of wheat seedlings. ${rest}`)).toEqual(["Study of wheat seedlings. ", rest]);
    expect(parts("rct", 40, "Arnica did no better than placebo in 40 adults.")).toEqual(["", "Arnica did no better than placebo in 40 adults."]);
  });
  it("gives the part of a sample that is known, unless the summary has it", () => {
    const of = (sampleSize: string | null, tldr = rest, participants: number | null = null) => partialSample({ ...long, summary: { ...long.summary!, sampleSize, tldr, participants } });
    expect(of("30 in the homeopathy group; total not stated")).toBe("30 in the homeopathy group; total not stated");
    expect(of("30 in the homeopathy group; total not stated", `A trial with 30 on homeopathy. ${rest}`)).toBeNull();
    expect(of("7 sheep", `Seven sheep. ${rest}`)).toBeNull();
    expect(of("4183 articles", `Analysis of 4,183 articles. ${rest}`)).toBeNull();
    expect(of("120 people", rest, 120)).toBeNull();
    for (const none of [null, "Not stated", "Not stated; 3 centres", "Unclear"]) expect(of(none)).toBeNull();
  });
});

describe("reported results", () => {
  it("count only studies that can show one", () => {
    const of = (studyType: StudyType, isRetracted = false) => resultOf({ ...long, studyType, isRetracted });
    for (const t of ["rct", "systematic-review"] as StudyType[]) expect(of(t), t).toBe("favours-homeopathy");
    for (const t of ["clinical-trial", "observational", "other", "case-report", "laboratory", "commentary", "review", "protocol"] as StudyType[]) expect(of(t), t).toBeNull();
    expect(resultOf({ ...long, aboutHomeopathy: false }), "a paper that only mentions homeopathy").toBeNull();
    expect(resultOf({ ...long, summary: { ...long.summary!, control: "No comparison group" } }), "nothing to compare with").toBeNull();
    expect(of("rct", true)).toBeNull();
    expect(resultOf({ ...long, summary: { ...long.summary!, check: undefined } }), "a summary no second model has checked").toBeNull();
  });
  it("are marked when there was nothing to compare with", () => {
    const of = (studyType: StudyType, control: string | null, text = "", extra: Partial<Paper> = {}) => noComparison({ ...long, studyType, abstract: [{ label: null, text }], summary: { ...long.summary!, control }, ...extra });
    expect(of("clinical-trial", "No comparison group")).toBe(true);
    expect(of("observational", "None")).toBe(true);
    expect(of("case-report", null)).toBe(true);
    expect(of("clinical-trial", "Placebo")).toBe(false);
    for (const c of ["No treatment", "No homeopathy, usual care only", "Non-users"]) expect(of("clinical-trial", c), c).toBe(false);
    expect(of("rct", null, "There was no control group.")).toBe(false);
    expect(of("rct", "No placebo or untreated comparison group described; the two groups differ by diabetes status, and both received homeopathy")).toBe(true);
    expect(of("rct", "No group without homeopathy; periodontitis without systemic conditions compared with periodontitis plus type 2 diabetes")).toBe(true);
    for (const c of ["No non-homeopathy control; three homeopathic regimens compared, all with lifestyle changes", "No group without homeopathy; two potencies compared", "Oral midazolam; no placebo group", "No placebo; two ointments of different strengths compared", "No placebo or separate control arm. Two remedies and both combined were compared with each other.", "Placebo; plus a group without homeopathy"]) expect(of("rct", c), c).toBe(false);
    expect(of("laboratory", "None")).toBe(false);
    expect(of("case-report", null, "", { isRetracted: true })).toBe(false);
    expect(of("clinical-trial", null, "An open, single-arm study.")).toBe(true);
    expect(of("clinical-trial", null, "Patients had uncontrolled asthma.")).toBe(false);
    expect(of("observational", null, "", { summary: null })).toBe(false);
  });
});
