import { describe, expect, it } from "vitest";
import { normalizeAuthors } from "../src/lib/ingest/europepmc";
import { resolveAuthors } from "../src/lib/people";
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
});
