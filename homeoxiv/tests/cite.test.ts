import { expect, it } from "vitest";
import { ama, apa, bibtex, ris } from "../src/lib/cite";
import { fixturePapers } from "./fixtures/papers";

const p = { ...fixturePapers[4], authors: [{ id: "a", name: "Ana María Exemplo", orcid: null, institutionIds: [] }], volume: "3", issue: "2", pages: "1-9", doi: "10.1/a_b" };
it("formats citations", () => {
  expect(ama(p)).toBe("Exemplo AM. [Retracted] Retracted: warts and 100% dilution. Fixture Journal. 2022;3(2):1-9. https://doi.org/10.1/a_b");
  expect(apa(p)).toBe("Exemplo, A. M. (2022). Retracted: warts and 100% dilution [Retracted]. Fixture Journal, 3(2), 1–9. https://doi.org/10.1/a_b");
  expect(bibtex(p)).toContain("title = {{Retracted: warts and 100\\% dilution}}");
  expect(bibtex(p)).toContain("author = {Exemplo, Ana María}");
  expect(bibtex(p)).toContain("pages = {1--9}");
  expect(ris(p).split("\r\n")[0]).toBe("TY  - JOUR");
  expect(ris(p)).toContain("N1  - Retracted");
  expect(ris({ ...p, isRetracted: false })).not.toContain("N1");
});
