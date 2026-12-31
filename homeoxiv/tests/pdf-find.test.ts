import { describe, expect, it } from "vitest";
import { count, firstFrom, fold, hits, plain } from "../src/lib/pdf-find";

describe("search inside a PDF", () => {
  it("sees through capitals, accents, line breaks, hyphens and joined letters", () => {
    expect(fold("Homöo-\npathic “Effi\u00adcacy”")).toBe("homoopathicefficacy");
    expect(fold("eﬃcacy")).toBe("efficacy");
    expect(plain("−")).toBe("");
    expect(fold("p = 0.05")).toBe("p=0.05");
  });
  it("counts places that do not overlap, and nothing for no words", () => {
    expect([count("aaaa", "aa"), count("abc", "x"), count("abc", "")]).toEqual([2, 0, 0]);
  });
  it("lists every place, and starts from the page being read", () => {
    const found = hits(["placebo placebo", "", "placebo"], "placebo");
    expect(found).toEqual([{ page: 1, nth: 0 }, { page: 1, nth: 1 }, { page: 3, nth: 0 }]);
    expect(firstFrom(found, 2, 3, 3)).toEqual({ page: 3, nth: 0 });
    expect(firstFrom(found.slice(0, 2), 2, 3, 3)).toEqual({ page: 1, nth: 0 }); // round to the start
    expect(firstFrom(found.slice(0, 2), 2, 2, 3)).toBeNull(); // the last page is not read yet
    expect(firstFrom([], 1, 3, 3)).toBeNull();
  });
});
