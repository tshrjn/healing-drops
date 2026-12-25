import { describe, expect, it } from "vitest";
import { outlineOf } from "../src/lib/outline";

type Item = { title: string; dest: string | unknown[] | null; items: Item[] };
const at = (page: number, ...how: unknown[]) => [{ num: page, gen: 0 }, ...how], line = (title: string, dest: Item["dest"], ...items: Item[]): Item => ({ title, dest, items });
/** A PDF with five pages, whose page references are their numbers. */
const pdf = (items: Item[] | null, named: Record<string, unknown[]> = {}) => ({
  numPages: 5, getOutline: async () => items, getDestination: async (n: string) => { if (!named[n]) throw new Error("no such place"); return named[n]; }, getPageIndex: async (r: { num: number }) => r.num - 1,
}) as unknown as Parameters<typeof outlineOf>[0];

describe("the contents of a PDF", () => {
  it("are read with their page, depth and place on the page", async () => {
    const list = await outlineOf(pdf([line("Methods ", at(2, { name: "XYZ" }, 0, 700, null), line("People", "people")), line("Results", at(3, { name: "FitH" }, 500)), line("References", at(5, { name: "Fit" }))], { people: at(2, { name: "FitR" }, 0, 0, 9, 300) }));
    expect(list).toEqual([{ title: "Methods", depth: 0, page: 2, top: 700 }, { title: "People", depth: 1, page: 2, top: 300 }, { title: "Results", depth: 0, page: 3, top: 500 }, { title: "References", depth: 0, page: 5, top: null }]);
  });
  it("leave out the title that holds all the rest", async () => {
    const list = await outlineOf(pdf([line("The paper", at(1), line("Aim", at(1)), line("Results", at(2), line("Table", at(3))))]));
    expect(list.map((h) => [h.title, h.depth])).toEqual([["Aim", 0], ["Results", 0], ["Table", 1]]);
  });
  it("are not offered when there is nothing to choose, and lines that lead nowhere are dropped", async () => {
    expect(await outlineOf(pdf(null))).toEqual([]);
    expect(await outlineOf(pdf([line("Only line", at(1))]))).toEqual([]);
    expect((await outlineOf(pdf([line("A", at(1)), line("Lost", "nowhere"), line("No place", null), line("Past the end", at(9)), line("_mark", at(2)), line("B", at(2))]))).map((h) => h.title)).toEqual(["A", "B"]);
  });
});
