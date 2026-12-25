import { beforeAll, describe, expect, it } from "vitest";
import { memoryCatalog } from "../src/lib/catalog/memory";
import { citation, LIFT, loose, parse } from "../src/lib/find";
import { readPapers } from "../src/lib/store";
import type { Catalog } from "../src/lib/catalog/types";
import { KNOWN_BY_NAME } from "./fixtures/known";

describe("what the words of a search ask for", () => {
  it("reads a surname and a year as one paper", () => {
    expect([citation("linde 1997"), citation("Shang et al., 2005"), citation("2014 mathie"), citation("van Wassenhoven 2017")]).toEqual([{ names: ["linde"], year: 1997 }, { names: ["shang"], year: 2005 }, { names: ["mathie"], year: 2014 }, { names: ["van", "wassenhoven"], year: 2017 }]);
    for (const q of ["linde", "1997", "1997 2005", "\"linde 1997\"", "linde -1997", "linde 1997 or shang", "trial 30c 2015", "a b c d e f 2015"]) expect(citation(q), q).toBeNull();
  });
  it("reads exact words, OR and a minus sign", () => {
    const said = (q: string) => parse(q).map((g) => g.map((a) => `${a.not ? "-" : ""}${a.whole ? "=" : ""}${a.words.trim()}`));
    expect(said("migraine OR homeop")).toEqual([["migraine"], ["homeop"]]);
    expect(said("asthma -children \"double blind\"")).toEqual([["asthma", "-children", "=double blind"]]);
    expect([said("or"), said("OR asthma or"), said("")]).toEqual([[[]], [["asthma"]], [[]]]);
  });
  it("leaves out of a question what only judges, and a year", () => {
    expect(loose("does homeopathy work better than placebo")).toEqual(["homeopathy", "placebo"]);
    expect([loose("migraine 2015"), loose("works better")]).toEqual([["migraine"], ["works", "better"]]);
  });
  it("lifts by the kind of study and by nothing else", () => {
    expect(Object.keys(LIFT).sort()).toEqual(["case-report", "laboratory", "protocol", "rct", "systematic-review"]);
  });
});

describe("the real catalogue, from the seed file", () => {
  let c: Catalog;
  beforeAll(() => { c = memoryCatalog(readPapers("data/papers.ndjson")); });
  it.each(KNOWN_BY_NAME)("finds %s first", async (q, id) => { expect((await c.list({ sort: "relevance", q, about: true })).items[0]?.id).toBe(id); });
});
