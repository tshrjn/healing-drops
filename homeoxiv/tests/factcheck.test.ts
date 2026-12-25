import { describe, expect, it } from "vitest";
import { check, CHECK_VERSION, occurs, parseReply, readCheck, statementsOf, stillStands, summarise, type Ask, type Question, type Request } from "../src/lib/factcheck";
import { mayShow, sourceHash } from "../src/lib/store";
import { PROMPT_VERSION, SummarySchema, type Draft } from "../src/lib/summary";
import type { Summary } from "../src/lib/types";
import audit from "./fixtures/summary-audit.json";
import { fixturePapers } from "./fixtures/papers";

// The paper, its text and every reply are invented.
const paper = { ...fixturePapers[0], abstract: [{ label: null, text: "Sixty adults with hay fever were randomised to Testum 30c or placebo. Symptom scores did not differ at 4 weeks (p = 0.41)." }] };
const text = "Sixty adults were randomised. Both arms could take antihistamines, and more people did so in the Testum arm (22 vs 9). The primary outcome, the symptom score at 4 weeks, did not differ (p = 0.41).";
const draft: Draft = {
  tldr: "Randomised trial of 60 adults with hay fever. The authors report no difference in symptom scores at 4 weeks.", studyDesign: "Randomised trial", sampleSize: "60 adults", participants: 60, blinding: null, control: "Placebo",
  primaryOutcome: "Symptom score at 4 weeks", question: "Does Testum ease hay fever?", methods: "Adults were randomised to Testum or placebo.", findings: "The authors report that scores did not differ (p = 0.41).", limitations: ["The trial was small."], reportedResult: "no-difference",
};
type Entry = { n: number; quotes: string[]; verdict: string; problem: string | null; serious: boolean };
const NONE = { quotes: [], why: null, yes: false };
const reply = (s: Draft, change: Record<number, Partial<Entry>> = {}, questions: Partial<Record<Question, object>> = {}) => JSON.stringify({
  statements: statementsOf(s).map(({ n }) => ({ n, quotes: ["Sixty adults"].map(() => "adults were randomised"), verdict: "supported", problem: null, serious: false, ...change[n] })),
  questions: { notStudied: NONE, primaryNotFirst: NONE, nullPlayedDown: NONE, limitsLeftOut: NONE, countedTwice: NONE, creditedWrongly: NONE, ...questions },
});
const LEFT_OUT = { limitsLeftOut: { quotes: ["more people did so in the Testum arm (22 vs 9)"], why: "The arms also differed in antihistamine use.", yes: true } };
/** Answers in turn, and keeps what it was asked. */
const script = (...replies: string[]) => { const asked: Request[] = []; const ask: Ask = async (r) => { asked.push(r); const x = replies[asked.length - 1]; if (x === undefined) throw new Error("asked too often"); return x; }; return { ask, asked }; };
const models = { writer: "writer-1", checker: "checker-1" };

describe("passages the checker quotes", () => {
  const source = "Scores fell by 1.4\u00a0points (95% CI \u22120.2 to 2.5) in the \u201coffer\u201d group. No patient was with\u00addrawn. The effect did not last.";
  it.each([
    ["scores fell by 1.4 points (95% CI -0.2 to 2.5)", true], ["in the \"offer\" group.", true], ["No patient was withdrawn", true], ["Scores fell by 1.4 points ... The effect did not last", true],
    ["The effect did not last ... Scores fell by 1.4 points", false], ["scores fell by 1.5 points", false], ["The effect lasted", false], ["the effect", false], ["", false], ["...", false], ["2.5", true],
  ])("%s: %s", (quote, there) => expect(occurs(quote, source)).toBe(there));
});

describe("reading a check", () => {
  it("numbers every part of the summary, and keeps abbreviations and decimals whole", () => {
    const list = statementsOf({ ...draft, findings: "Scores were 1.4 vs. 2.8 points. Exemplo et al. report no harm." });
    expect(list.filter((s) => s.field === "Findings").map((s) => s.text)).toEqual(["Scores were 1.4 vs. 2.8 points.", "Exemplo et al. report no harm."]);
    expect(list.map((s) => s.n)).toEqual(list.map((_, i) => i + 1));
    for (const words of [draft.tldr, draft.question, draft.methods, draft.limitations[0], "60 adults", "Placebo"]) expect(list.map((s) => s.text).join(" ")).toContain(words);
  });
  it("puts the result label to the checker as a comparison with placebo, or with something else where there was none", () => {
    const label = (reportedResult: Draft["reportedResult"]) => statementsOf({ ...draft, reportedResult }).find((s) => s.field === "Result label")!.text;
    for (const r of ["favours-homeopathy", "no-difference", "mixed", "favours-comparator"] as const) expect(label(r)).toMatch(/placebo.*if there was no placebo/);
    expect(label("unclear")).toContain("too little evidence to tell");
    expect(label("not-applicable")).toContain("a review that gives no result for homeopathy");
    expect(label("not-applicable")).not.toContain("pooled"); // a review can reach an answer without pooling, and a null one must not lose its label
    expect(new Set(SummarySchema.shape.reportedResult.options.map(label)).size).toBe(6);
  });
  it("finds nothing wrong with a sound one", () => expect(readCheck(reply(draft), text, draft)).toEqual({ objections: [], faults: [] }));
  it("throws the check out when a passage is made up, an entry is missing, or nothing backs a statement up", () => {
    const f = (r: string) => readCheck(r, text, draft).faults.join();
    expect(f(reply(draft, { 1: { quotes: ["seventy adults were randomised"] } }))).toContain("not in the source");
    expect(f(reply(draft, {}, { nullPlayedDown: { quotes: ["scores rose sharply later"], why: null, yes: false } }))).toContain("not in the source");
    expect(f(reply(draft, { 1: { quotes: [] } }))).toContain("no passage is quoted");
    expect(f(reply(draft, { 1: { quotes: ["not differ"] } }))).toContain("too short to show anything"); // it is there, so say what is wrong with it
    const short = JSON.parse(reply(draft)); short.statements.pop();
    expect(f(JSON.stringify(short))).toContain("has no entry");
  });
  it("needs no passage for silence in the source or for a limit of the design, but does for a result", () => {
    const s = { ...draft, blinding: "Not stated for assessors", findings: "The authors report no significant difference.", limitations: ["The trial was small.", "The authors note that it was short."] }, list = statementsOf(s);
    const bare = (field: string, i = 0) => readCheck(reply(s, { [list.filter((x) => x.field === field)[i].n]: { quotes: [] } }), text, s).faults.length;
    expect([bare("Blinding"), bare("Limit"), bare("Limit", 1), bare("Findings")]).toEqual([0, 0, 1, 1]);
  });
  it("takes a statement the source does not support as serious, whatever the checker calls it", () => {
    const [o] = readCheck(reply(draft, { 2: { verdict: "not-supported", problem: "It says otherwise." } }), text, draft).objections;
    expect(o).toMatchObject({ about: "One-line summary", serious: true, problem: "It says otherwise." });
    expect(readCheck(reply(draft, { 2: { verdict: "missing-context", problem: "Minor." } }), text, draft).objections[0].serious).toBe(false);
  });
  it("finds the JSON inside a code block", () => { expect(parseReply("Here it is:\n```json\n{\"a\": 1}\n```")).toEqual({ a: 1 }); expect(() => parseReply("I cannot do that.")).toThrow(); });
});

describe("writing with a check", () => {
  const w = JSON.stringify(draft), better = { ...draft, limitations: ["More people took antihistamines in the Testum arm."] }, b = JSON.stringify(better);
  it("keeps a summary that passes, and records who checked it", async () => {
    const { ask, asked } = script(w, reply(draft)), { summary, rounds } = await summarise(paper, text, ask, models);
    expect(asked.map((r) => [r.task, r.model])).toEqual([["write", "writer-1"], ["check", "checker-1"]]);
    expect(asked[1].user).toContain("more people did so in the Testum arm"); // it reads the full text, not only the abstract
    expect(summary).toMatchObject({ tldr: draft.tldr, basis: "full-text", model: "writer-1", promptVersion: PROMPT_VERSION, sourceHash: sourceHash(paper), check: { model: "checker-1", version: CHECK_VERSION, rewritten: false, notes: [] } });
    expect(summary!.fullTextHash).toMatch(/^[0-9a-f]{16}$/);
    expect(rounds).toEqual([[]]);
  });
  it("rewrites once with the objections, and keeps the second when it passes", async () => {
    const { ask, asked } = script(w, reply(draft, {}, LEFT_OUT), b, reply(better)), { summary } = await summarise(paper, text, ask, models);
    expect(asked[2].user).toContain("The arms also differed in antihistamine use.");
    expect(asked[2].user).toContain("more people did so in the Testum arm (22 vs 9)");
    expect(summary).toMatchObject({ limitations: better.limitations, check: { rewritten: true } });
  });
  it("leaves the paper without a summary when the second fails too", async () => {
    const { ask, asked } = script(w, reply(draft, {}, LEFT_OUT), b, reply(better, {}, LEFT_OUT)), r = await summarise(paper, text, ask, models);
    expect(r.summary).toBeNull();
    expect(r.rounds.map((x) => x.length)).toEqual([1, 1]);
    expect(asked).toHaveLength(4);
  });
  it("keeps the first when only small gaps were found and the rewrite made it worse", async () => {
    const small = { 1: { verdict: "missing-context", problem: "Hay fever season is not named." } }, { ask } = script(w, reply(draft, small), b, reply(better, {}, LEFT_OUT));
    expect((await summarise(paper, text, ask, models)).summary).toMatchObject({ limitations: draft.limitations, check: { rewritten: false, notes: ["One-line summary: Hay fever season is not named."] } });
  });
  it("asks again when a reply breaks a rule, and gives up the second time", async () => {
    const bad = reply(draft, { 1: { quotes: ["seventy adults were randomised"] } });
    const again = script(bad, reply(draft));
    expect((await check(text, draft, again.ask)).objections).toEqual([]);
    expect(again.asked[1].user).toContain("seventy adults were randomised");
    await expect(check(text, draft, script(bad, bad).ask)).rejects.toThrow("not in the source");
    await expect(summarise(paper, null, script("no", "no").ask, models)).rejects.toThrow("no JSON");
    const ours = script(JSON.stringify({ ...draft, limitations: ["The supplied text has no tables."] }), w, reply(draft));
    expect((await summarise(paper, text, ours.ask, models)).summary?.limitations).toEqual(draft.limitations);
    expect(ours.asked[1].user).toContain('instead of the paper: "supplied text"');
  });
});

describe("which summaries are shown", () => {
  const s = fixturePapers.find((p) => p.summary)!.summary!, checked = { model: "checker-1", version: 1, checkedAt: "2026-01-01T00:00:00.000Z", rewritten: false, notes: [] };
  it.each<[string, Partial<Summary>, boolean]>([
    ["checked, full paper", { promptVersion: 5, basis: "full-text", check: checked }, true], ["not checked, full paper", { promptVersion: 4, basis: "full-text" }, false],
    ["not checked, abstract, from before", { promptVersion: 4 }, true], ["not checked, abstract, new", { promptVersion: 5 }, false],
  ])("%s", (_, change, shown) => expect(mayShow({ ...s, check: undefined, ...change })).toBe(shown));
  it("a changed prompt or question leaves the checked summaries alone, back to the version that was read by hand", () => {
    const at = (promptVersion: number, version?: number) => stillStands({ ...s, promptVersion, check: version === undefined ? undefined : { ...checked, version } });
    expect([at(PROMPT_VERSION, CHECK_VERSION), at(6, 2), at(6, 1), at(5, 2), at(PROMPT_VERSION), stillStands(null)]).toEqual([true, true, false, false, false, false]);
  });
});

it("the answer key holds 40 readable summaries and says what is wrong with each", () => {
  expect(audit).toHaveLength(40);
  for (const x of audit) { SummarySchema.parse(x.summary); expect(["ok", "small", "serious"]).toContain(x.verdict); expect(x.note.length).toBeGreaterThan(10); }
});
