import { describe, expect, it } from "vitest";
import { normalizeAuthors } from "../src/lib/ingest/europepmc";
import { directory, resolveAuthors, sameName } from "../src/lib/people";
import { fixturePapers } from "./fixtures/papers";

type A = [name: string, orcid: string | null, place: string | null];
const paper = (id: string, year: number, ...authors: A[]) => ({ ...fixturePapers[0], id, publishedAt: `${year}-01-01`, ...normalizeAuthors(authors.map(([name, orcid, place]) => ({ name, orcid, affiliations: place ? [place] : [] }))) });
const O = "0000-0000-0000-0001", O2 = "0000-0000-0000-0002";
const idsOf = (name: string, ps: ReturnType<typeof paper>[]) => resolveAuthors(ps).map((p) => p.authors.find((a) => a.name === name)!.id);

describe("same-name authors", () => {
  it("stay apart when only the name matches", () => {
    const [a, b] = idsOf("Sam Lee", [paper("1", 2020, ["Sam Lee", null, "Alpha University"]), paper("2", 2021, ["Sam Lee", null, "Beta University"])]);
    expect(a).not.toBe(b);
  });
  it("join on a shared institution or co-author, including through a third paper", () => {
    const ids = idsOf("Sam Lee", [
      paper("1", 2020, ["Sam Lee", null, "Alpha University"], ["Kit Roe", null, null]),
      paper("2", 2021, ["Sam Lee", null, "Beta University"], ["Kit Roe", null, null]),
      paper("3", 2022, ["Sam Lee", null, "Beta University"]),
    ]);
    expect(new Set(ids)).toEqual(new Set(["sam-lee-1"]));
  });
  it("take the ORCID when joined, and never join two ORCIDs", () => {
    expect(idsOf("Sam Lee", [paper("1", 2020, ["Sam Lee", O, "Alpha University"]), paper("2", 2021, ["Sam Lee", null, "Alpha University"])])).toEqual([O, O]);
    expect(idsOf("Sam Lee", [paper("1", 2020, ["Sam Lee", O, "Alpha University"]), paper("2", 2021, ["Sam Lee", O2, "Alpha University"])])).toEqual([O, O2]);
  });
  it("without an affiliation join within a journal, unless two people there have the name", () => {
    const at = (journal: string, p: ReturnType<typeof paper>) => ({ ...p, journal });
    expect(new Set(idsOf("Sam Lee", [at("J", paper("1", 2020, ["Sam Lee", null, null])), at("J", paper("2", 2021, ["Sam Lee", null, null])), at("J", paper("3", 2022, ["Sam Lee", null, "Alpha University"]))])).size).toBe(1);
    expect(new Set(idsOf("Sam Lee", [at("J", paper("1", 2020, ["Sam Lee", null, null])), at("K", paper("2", 2021, ["Sam Lee", null, null]))])).size).toBe(2);
    expect(new Set(idsOf("Sam Lee", [at("J", paper("1", 2020, ["Sam Lee", null, "Alpha University"])), at("J", paper("2", 2021, ["Sam Lee", null, "Beta University"])), at("J", paper("3", 2022, ["Sam Lee", null, null]))])).size).toBe(3);
    expect(new Set(idsOf("S Lee", [at("J", paper("1", 2020, ["S Lee", null, null])), at("J", paper("2", 2021, ["S Lee", null, null]))])).size).toBe(2);
  });
});

describe("mistakes in the printed author list", () => {
  it("knows spellings of one name from two different people", () => {
    for (const [a, b] of [["R van Haselen", "Robbert van Haselen"], ["Lex Rutten", "Alexander L B Rutten"], ["Corina Güthlin", "Corina Guethlin"], ["Galib R", "Galib Ruknuddin"], ["D K L Cheuk", "Daniel Kl Cheuk"]]) expect(sameName(a, b)).toBe(true);
    for (const [a, b] of [["Robert Hahn", "Katharina Gaertner"], ["Subhas Singh", "Navin Kumar Singh"]]) expect(sameName(a, b)).toBe(false);
  });
  it("an ORCID beside the wrong name never puts two people on one page", () => {
    const out = resolveAuthors([paper("1", 2020, ["Kit Roe", O, null]), paper("2", 2021, ["Kit Roe", O, null]), paper("3", 2022, ["Sam Lee", O, null])]);
    expect(out[0].authors[0].id).toBe(O);
    expect(out[2].authors[0]).toMatchObject({ id: "sam-lee-3", orcid: null });
    // With one paper each, nobody can say whose it is.
    expect(resolveAuthors([paper("1", 2020, ["Kit Roe", O, null]), paper("2", 2021, ["Sam Lee", O, null])]).map((p) => p.authors[0].orcid)).toEqual([null, null]);
  });
  it("an author listed twice in a row is one person", () => {
    const out = resolveAuthors([paper("1", 2020, ["Sam Lee", O, "Alpha University"]), paper("2", 2021, ["Sam Lee", O2, "Alpha University"], ["Sam Lee", O, "Alpha University"], ["Kit Roe", null, null])]);
    expect(out[1].authors.map((a) => [a.name, a.id])).toEqual([["Sam Lee", O], ["Kit Roe", "kit-roe-2"]]);
  });
  it("shows the name most papers print", () => {
    const d = directory(resolveAuthors([paper("1", 2022, ["S Lee", O, null]), paper("2", 2021, ["Sam Lee", O, null]), paper("3", 2020, ["Sam Lee", O, null])]));
    expect(d.authors.get(O)!.name).toBe("Sam Lee");
  });
});
