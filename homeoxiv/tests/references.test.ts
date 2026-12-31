import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { citedByHref, inEuropePmc } from "../src/lib/format";
import { cited, fromEuropePmc, joinHere, referenceText } from "../src/lib/ingest/references";
import { readJats } from "../src/lib/ingest/pmc-oa";
import { citedHereBy, citingOf, readReferences, referenceLine, referencesOf } from "../src/lib/references";
import { readPapers } from "../src/lib/store";
import { partAt } from "../src/components/section-bar";
import { fixturePapers } from "./fixtures/papers";

const jats = (refs: string) => readJats(`<article><front><article-meta/></front><body><sec><p>Invented.</p></sec></body><back><ref-list>${refs}</ref-list></back></article>`).references;

describe("the reference list of a paper", () => {
  it("is put in one form when the source marks the parts", () => {
    expect(jats(`<ref id="1"><label>1</label><element-citation publication-type="journal"><person-group person-group-type="author"><name><surname>Muster</surname><given-names>A. B.</given-names></name><name><surname>Sample</surname><given-names>C</given-names></name><name><surname>Prova</surname><given-names>D</given-names></name><name><surname>Exemplo</surname><given-names>E</given-names></name></person-group>
      <article-title>An <italic>invented</italic> title</article-title><source>Fixture J</source><year>1999</year><volume>12</volume><issue>3</issue><fpage>4</fpage><lpage>9</lpage><pub-id pub-id-type="doi">https://doi.org/10.9999/HX.1.</pub-id><pub-id pub-id-type="pmid">123</pub-id></element-citation></ref>`))
      .toEqual([{ text: "Muster AB, Sample C, Prova D, et al. An invented title. Fixture J. 1999;12(3):4–9.", doi: "10.9999/HX.1", pmid: "123" }]);
  });
  it("stays in the words of the paper when it does not, and an empty entry is left out", () => {
    expect(jats(`<ref id="1"><mixed-citation>Muster A: A book on dilution. Berlin, 1890.</mixed-citation></ref><ref id="2"><mixed-citation></mixed-citation></ref><ref id="3"/>`)).toEqual([{ text: "Muster A: A book on dilution. Berlin, 1890." }]);
  });
  it("is read from Europe PMC in the order of the paper, with a PubMed number only where it is one", () => {
    expect(fromEuropePmc([
      { id: "456", source: "MED", citedOrder: 2, title: "Second title?", authorString: "Muster A, Sample B, et al.", journalAbbreviation: "Fixture J", pubYear: 2001, volume: "5", pageInfo: "1-2" },
      { id: "PPR1", source: "PPR", citedOrder: 1, unstructuredInformation: "First, as it stands. doi: 10.9999/a", doi: "10.9999/a" }, { citedOrder: 3 },
    ])).toEqual([{ text: "First, as it stands. doi: 10.9999/a", doi: "10.9999/a" }, { text: "Muster A, Sample B, et al. Second title? Fixture J. 2001;5:1-2.", pmid: "456" }]);
  });
  it("carries no markup, no number that is not one, and no endless text", () => {
    expect(cited("<b>Bold</b> &amp; <script>x</script>plain words", { doi: "javascript:x", pmid: "12/../3" })).toEqual({ text: expect.not.stringMatching(/<|script>/) });
    expect(cited("x".repeat(2000), {})!.text).toHaveLength(600); expect(cited(" ", {})).toBeNull(); expect(cited("", { pmid: "77" })).toEqual({ text: "PubMed 77", pmid: "77" });
    expect(referenceText({ authors: [], title: "Only a title" })).toBe("Only a title.");
  });
  it("leads to a paper here by its number or DOI, never by its title, and never to itself", () => {
    const lists = new Map([["9002", [{ text: "a", pmid: "9001" }, { text: "b", doi: "10.9999/HX.9003" }, { text: "Eczema: a case report" }, { text: "itself", pmid: "9002" }, { text: "old", pmid: "1", here: "1" }]]]);
    expect(joinHere(lists, fixturePapers).get("9002")!.map((r) => r.here)).toEqual(["9001", "9003", undefined, undefined, undefined]);
    expect(referenceLine("9002", joinHere(lists, fixturePapers).get("9002")!).split("\t").slice(0, 2)).toEqual(["9002", "9001,9003"]);
  });
});

describe("the reference lists that come with the site", () => {
  const file = "data/references.tsv", lists = readReferences(file), papers = new Map(readPapers("data/papers.ndjson").map((p) => [p.id, p]));
  it("belong to papers here, lead only to papers here, and are the same however they are read", () => {
    expect(existsSync(file)).toBe(true); expect(lists.size).toBeGreaterThan(300);
    let links = 0;
    for (const [id, refs] of lists) { expect(papers.has(id), id).toBe(true); expect(referencesOf(id)).toEqual(refs); for (const r of refs) if (r.here) { links++; expect(papers.has(r.here), `${id} to ${r.here}`).toBe(true); expect(r.here).not.toBe(id); expect(citedHereBy(r.here)).toContain(id); } }
    expect(links).toBeGreaterThan(500);
  });
  it("say of an unknown paper that there is nothing", () => { expect([referencesOf("x"), citedHereBy("x"), citingOf("x")]).toEqual([[], [], { by: 0, references: 0 }]); });
});

describe("the papers that cite one, in Europe PMC", () => {
  it("are asked for by its source and number, and by nothing when there is none", () => {
    expect(citedByHref({ pmid: "9001", sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/9001/" })).toBe("https://europepmc.org/search?query=CITES%3A9001_MED");
    expect(inEuropePmc({ pmid: null, sourceUrl: "https://europepmc.org/article/PPR/PPR123" })).toEqual(["PPR", "PPR123"]);
    expect(citedByHref({ pmid: null, sourceUrl: "https://example.org/x" })).toBeNull();
  });
});

describe("the part of a page that is marked as being read", () => {
  const at = (...parts: [string, number, number][]) => parts.map(([id, top, bottom]) => ({ id, top, bottom }));
  it("is the one that began last among those still running, in either column", () => {
    expect(partAt(at(["summary", 100, 900], ["figure", 300, 700], ["discussion", 950, 1400]), 50)).toBe("summary"); // above all of them, the first
    expect(partAt(at(["summary", -500, 900], ["figure", 20, 700], ["discussion", 950, 1400]), 50)).toBe("figure"); // in the right column, beside a long summary
    expect(partAt(at(["summary", -900, 400], ["figure", -700, 10], ["discussion", 450, 1400]), 50)).toBe("summary"); // the figure is over, the summary runs on
    expect(partAt(at(["summary", -900, -20], ["figure", -700, 10], ["discussion", 450, 1400]), 50)).toBe("figure"); // between two parts
  });
  it("is the last in sight once the page cannot go further", () => {
    expect(partAt(at(["summary", -900, -20], ["discussion", -10, 600], ["related", 610, 760]), 50, 800)).toBe("related"); expect(partAt([], 50)).toBeUndefined();
  });
});
