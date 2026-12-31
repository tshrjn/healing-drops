import { describe, expect, it } from "vitest";
import { shareText, summaryText } from "../src/lib/blurb";
import { ama, apa, bibtex, citations, referenceFile, referenceFormat, ris, vancouver, quotation, textForms } from "../src/lib/cite";
import type { PaperAuthor } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

const by = (...names: (string | [string, string | null])[]): PaperAuthor[] => names.map((n) => ({ id: "a", orcid: null, institutionIds: [], ...(Array.isArray(n) ? { name: n[0], family: n[1] } : { name: n }) }));
const p = { ...fixturePapers[4], authors: by("Ana María Exemplo"), volume: "3", issue: "2", pages: "1-9", doi: "10.1/a_b" };
const ok = { ...p, isRetracted: false, title: "Does it dilute?" };

describe("citations", () => {
  it("follow Vancouver: six names, the short last page, and both numbers", () => {
    const names = by("Ana Exemplo", "Bo Sample", "Cy Muster", "Di Prova", "Ed Voorbeeld", "Flo Exemple", "Gus Przykład");
    const q = { ...ok, authors: names, pages: "123-129", pmid: "9005" };
    expect(vancouver(q)).toBe("Exemplo A, Sample B, Muster C, Prova D, Voorbeeld E, Exemple F, et al. Does it dilute? Fixture Journal. 2022;3(2):123-9. doi: 10.1/a_b. PMID: 9005");
    expect(vancouver({ ...q, authors: names.slice(0, 6) })).not.toContain("et al");
    const page = (pages: string | null) => vancouver({ ...q, pages }).match(/2022;3\(2\):?(.*?)\. doi/)![1];
    expect(["1-9", "98-105", "199-201", "S12-S19", "e101", "123-30", null].map(page)).toEqual(["1-9", "98-105", "199-201", "S12-S19", "e101", "123-30", ""]);
    expect(vancouver(p)).toMatch(/^Exemplo AM\. \[Retracted\] /);
  });
  it("carry a warning in every form", () => {
    const q = { ...ok, retractedTrial: { number: "NCT09999991", report: "9005" } };
    for (const [style, text] of Object.entries(citations(q))) expect(text, style).toContain("Another report of this trial (NCT09999991) was retracted.");
    for (const [style, text] of Object.entries(citations(p))) expect(style === "markdown" ? text.replaceAll("\\", "") : text, style).toContain("[Retracted]");
    for (const [style, text] of Object.entries(citations(ok))) expect(text, style).not.toMatch(/retracted/i);
  });
  it("make a Markdown link that a bracket in the title or the address cannot break", () => {
    const { markdown } = citations({ ...ok, title: "Dilution [part 1] of *Arnica*", doi: "10.1/a(b)c" });
    expect(markdown).toBe("[Dilution \\[part 1\\] of \\*Arnica\\*](https://doi.org/10.1/a%28b%29c). Exemplo AM. Fixture Journal, 2022.");
  });
  it("are formatted in the other styles", () => {
    expect(ama(p)).toBe("Exemplo AM. [Retracted] Retracted: warts and 100% dilution. Fixture Journal. 2022;3(2):1-9. https://doi.org/10.1/a_b");
    expect(apa(p)).toBe("Exemplo, A. M. (2022). Retracted: warts and 100% dilution [Retracted]. Fixture Journal, 3(2), 1–9. https://doi.org/10.1/a_b");
    expect(bibtex(p)).toContain("author = {Exemplo, Ana María}");
    expect(bibtex(p)).toContain("pages = {1--9}");
    expect(ris(p).split("\r\n")[0]).toBe("TY  - JOUR");
  });
  it("say in the title that a paper is retracted, because notes are often dropped on import", () => {
    expect(bibtex(p)).toContain("title = {{[Retracted] Retracted: warts and 100\\% dilution}}");
    expect(ris(p)).toContain("TI  - [Retracted] ");
    expect(ris(p)).toContain("N1  - Retracted");
    expect(ris(ok)).not.toMatch(/N1|Retracted/);
  });
  it("say in a note, and in the shared text, that another report of the trial was retracted", () => {
    const q = { ...ok, retractedTrial: { number: "NCT09999991", report: "9005" } };
    expect(bibtex(q)).toContain("note = {Another report of this trial (NCT09999991) was retracted.}");
    expect(ris(q)).toContain("N1  - Another report of this trial (NCT09999991) was retracted.\r\n");
    expect(ris(q)).toContain("TI  - Does it dilute?"); // the paper itself was not
    expect(shareText(q)).toContain("Another report of this trial was retracted.");
  });
  it("keep surname particles with the surname, from the source or from the name alone", () => {
    const q = { ...ok, authors: by("Klaus von Ammon", "Robbert van Haselen", ["Cidéli de Paula Coelho", "de Paula Coelho"], "Jens-Otto Andersen", "RK Sample") };
    expect(ama(q)).toMatch(/^von Ammon K, van Haselen R, de Paula Coelho C, Andersen JO, Sample RK\. /);
    expect(apa(q)).toMatch(/^von Ammon, K\., van Haselen, R\., de Paula Coelho, C\., Andersen, J\.-O\., & Sample, R\. K\. \(2022\)/);
    expect(bibtex(q)).toContain("author = {von Ammon, Klaus and van Haselen, Robbert and de Paula Coelho, Cidéli and");
    expect(ris(q)).toContain("AU  - von Ammon, Klaus");
  });
  it("keep a group whole", () => {
    const q = { ...ok, authors: by("COVID-19 Study Group", ["Sample Collaborators of Alpha", null]) };
    expect(ama(q)).toMatch(/^COVID-19 Study Group, Sample Collaborators of Alpha\. /);
    expect(bibtex(q)).toContain("author = {{COVID-19 Study Group} and {Sample Collaborators of Alpha}}");
    expect(ris(q)).toContain("AU  - COVID-19 Study Group\r\n");
  });
  it("put no full stop after a question mark", () => {
    expect(ama(ok)).toContain("Does it dilute? Fixture Journal. 2022");
    expect(apa(ok)).toContain("(2022). Does it dilute? Fixture Journal, 3(2)");
  });
  it("split the pages for RIS, and complete a shortened last page", () => {
    const pages = (s: string | null) => ris({ ...ok, pages: s }).split("\r\n").filter((l) => /^[SE]P/.test(l)).map((l) => l.slice(6));
    expect(pages("1-9")).toEqual(["1", "9"]);
    expect(pages("123-30")).toEqual(["123", "130"]);
    expect(pages("S12–S19")).toEqual(["S12", "S19"]);
    expect(pages("e101")).toEqual(["e101"]);
    expect(pages("12-5, 19")).toEqual(["12-5, 19"]);
    expect(pages(null)).toEqual([]);
  });
  it("make one file of many papers", async () => {
    expect(["bib", "ris", "exe", null].map(referenceFormat)).toEqual(["bib", "ris", null, null]);
    const r = referenceFile([p, ok], "ris", 'a "name"/x'), text = await r.text();
    expect(r.headers.get("content-disposition")).toBe('attachment; filename="a__name__x.ris"');
    expect(text.match(/^TY  - JOUR\r$/gm)).toHaveLength(2);
    expect(text.match(/^ER {2}-/gm)).toHaveLength(2);
    expect((await referenceFile([p, ok], "bib", "x").text()).match(/^@article\{/gm)).toHaveLength(2);
    expect(await referenceFile([], "bib", "x").text()).toBe("");
  });
});

describe("a quotation", () => {
  const forms = textForms(ok), said = (at: Parameters<typeof quotation>[1]) => quotation("Invented words", at, forms.apa);
  it("says where the words stand, with the page of the PDF, and has the reference below", () => {
    expect(said({ anchor: "pdf", page: 5, to: 5 })).toBe(`“Invented words” (page 5 of the PDF)\n\n${forms.apa}`);
    expect([said({ anchor: "pdf", page: 5, to: 6 }), said({ anchor: "pdf", page: null }), said({ anchor: "abstract", page: null }), said({ anchor: "figure", page: null })].map((t) => t.match(/\((.*?)\)\n/)![1])).toEqual(["pages 5 to 6 of the PDF", "PDF", "abstract", "caption of a figure"]);
  });
  it("never passes the words of our summary off as the authors' own", () => {
    expect(said({ anchor: "summary", page: null })).toMatch(/^“Invented words” \(AI-generated summary on .*, not the authors’ words\)\n\nIt is about: /);
  });
  it("carries the warning of a retracted paper in every form", () => { for (const t of Object.values(textForms(p))) expect(t).toMatch(/retracted/i); });
});

describe("the text people copy", () => {
  it("says what kind of study it is, who wrote the summary, and that it is not medical advice", () => {
    expect(shareText(fixturePapers[1])).toMatch(/^Asthma and allergy survey\n.*Fixture Journal, 2024\.\n\nAI-generated summary, not medical advice: FIXTURE/);
    expect(shareText(fixturePapers[0])).not.toMatch(/AI-generated/);
    for (const q of [fixturePapers[0], p, { ...ok, summary: null, abstract: [] }]) expect(shareText(q)).toMatch(/\bNot medical advice\.$/); // one without a summary, a retracted one, one with nothing but a title
  });
  it("warns first of a retraction, and never repeats what the paper reported", () => {
    const text = shareText({ ...p, summary: fixturePapers[1].summary });
    expect(text).toMatch(/^\[Retracted\] /);
    expect(text).not.toMatch(/FIXTURE/);
    expect(shareText({ ...ok, retractedTrial: { id: "1" } as never })).toContain("Another report of this trial was retracted.");
  });
  it("takes along with a summary who wrote it, from what, its limits, what is open, and the reference", () => {
    const q = fixturePapers[1], text = summaryText(q)!;
    expect(text).toMatch(/^Asthma and allergy survey\n/);
    expect(text).toContain("AI-generated summary, made from the abstract only. It can contain mistakes. Not medical advice. Do not stop or delay treatment because of a paper here. Talk to a doctor.\nFIXTURE:");
    for (const part of ["Study type: Survey.", "Sample size: 40 participants.", "Compared with: Placebo.", "Blinding: Not stated in the abstract.", "Question: Invented question.", "Methods: Invented methods.", "Findings: Invented findings.", "Limits:\n- Invented limit.", `Reference: ${vancouver(q)}`, "/paper/9002"]) expect(text).toContain(part);
    expect(text).not.toMatch(/open point/);
    const open = summaryText({ ...q, retractedTrial: { number: "NCT09999991", report: "9005" }, summary: { ...q.summary!, basis: "full-text", check: { ...q.summary!.check!, notes: ["Findings: One detail is missing."] } } })!;
    expect(open).toContain("One open point in this summary, from a second AI model that compared it with the paper:\n- Findings: One detail is missing.");
    expect(open).toContain("made from the full paper");
    expect(open.split("\n\n")[0]).toContain("Another report of this trial was retracted.");
    expect([summaryText({ ...q, isRetracted: true }), summaryText(fixturePapers[0])]).toEqual([null, null]);
  });
  it("takes along who paid, what the authors declared, and whether a remedy maker is among them", () => {
    const q = fixturePapers[1], text = summaryText({ ...q, funding: "Laboratoires Boiron", conflicts: "None declared." })!;
    expect(text).toContain("Funding: Laboratoires Boiron\nConflicts of interest, as declared: None declared.\nBoiron is named as a funder. This is a company that makes homeopathic medicines.");
    const bare = summaryText({ ...q, funding: null, conflicts: null })!;
    expect(bare).toContain("Funding: The record we hold does not state it.\nConflicts of interest, as declared: The record we hold does not state them.");
    expect(bare).not.toMatch(/company that makes/);
  });
});
