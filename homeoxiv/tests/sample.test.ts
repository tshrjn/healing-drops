import { describe, expect, it } from "vitest";
import { peopleIn } from "../src/lib/sample";
import { readPapers } from "../src/lib/store";
import type { StudyType } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

const p = fixturePapers[1], of = (sampleSize: string | null, participants: number | null, studyType: StudyType = "rct", isRetracted = false) => peopleIn({ ...p, studyType, isRetracted, summary: { ...p.summary!, sampleSize, participants } });

describe("the number of people in a study", () => {
  it("is said to be of those analysed when more joined, or when only that number is given", () => {
    expect(of("90 randomised; 74 analysed", 74)).toEqual({ n: 74, analysed: true });
    expect(of("134 enrolled, of whom 74 completed", 74)).toEqual({ n: 74, analysed: true });
    expect(of("86 participants analysed (43 per group)", null)).toEqual({ n: 86, analysed: true });
    expect(of("1,240 patients analysed", null)).toEqual({ n: 1240, analysed: true });
  });
  it("is not when it is the number randomised, or when nothing says that anyone left", () => {
    expect(of("90 randomised; 74 analysed", 90)).toEqual({ n: 90, analysed: false });
    expect(of("60 patients randomised and analysed", 60)).toEqual({ n: 60, analysed: false });
    expect(of("60 patients", 60)).toEqual({ n: 60, analysed: false });
    expect(of("60 completed", 60)).toEqual({ n: 60, analysed: false });
  });
  it("is not made up from a number of something else, from two numbers, or for a study without people of its own", () => {
    for (const text of ["957 doses analysed", "541 case reports analysed", "74 analysed at 6 weeks", "40 patients analysed for pain; 35 patients analysed for sleep", "86% of patients analysed", null]) expect(of(text, null), text ?? "").toBeNull();
    for (const type of ["systematic-review", "review", "laboratory", "protocol", "commentary"] as const) expect(of("86 patients analysed", null, type), type).toBeNull();
    expect(of("86 patients analysed", 86, "rct", true)).toBeNull();
  });
  it("fills in the catalogue only where the text gives the number analysed", () => {
    const filled = readPapers("data/papers.ndjson").filter((x) => x.summary && x.summary.participants === null).flatMap((x) => { const n = peopleIn(x); return n ? [[x.id, n.n, n.analysed]] : []; });
    for (const [, n, analysed] of filled) expect([Number(n) > 0, analysed]).toEqual([true, true]);
    expect(filled).toEqual(expect.arrayContaining([["35339397", 86, true], ["37399802", 14, true]]));
  });
});
