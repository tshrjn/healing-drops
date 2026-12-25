import { describe, expect, it } from "vitest";
import { outlineOf, targetOf } from "../src/lib/outline";
import { linksOf, pageIn, shortUrl } from "../src/lib/pdf-links";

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

describe("the links in a PDF", () => {
  // A page of 100 by 200 points, counted from the bottom left as in a PDF, shown at twice the size.
  const view = { width: 200, height: 400, convertToViewportPoint: (x: number, y: number) => [x * 2, (200 - y) * 2] }, rect = [10, 150, 60, 170];
  const links = (all: object[]) => linksOf(pdf(null, { ref12: at(5, { name: "XYZ" }, 0, 90, null) }), all as never, view);
  it("lead to a page outside or to a place in the file, and lie over their words", async () => {
    const box = [{ left: expect.closeTo(0.1), top: expect.closeTo(0.15), width: expect.closeTo(0.5), height: expect.closeTo(0.1) }];
    expect(await links([{ subtype: "Link", url: "https://doi.org/10.9999/x", rect }, { subtype: "Link", dest: "ref12", rect }, { subtype: "Link", dest: at(2, { name: "Fit" }), rect }])).toEqual([{ boxes: box, url: "https://doi.org/10.9999/x" }, { boxes: box, to: { page: 5, top: 90 } }, { boxes: box, to: { page: 2, top: null } }]);
  });
  it("have a box for each line that they run over", async () => {
    const line = (y: number) => [10, y + 10, 60, y + 10, 10, y, 60, y];
    const [link] = await links([{ subtype: "Link", url: "https://example.org/", rect: [10, 100, 60, 130], quadPoints: [...line(120), ...line(100)] }]);
    expect(link.boxes.map((b) => [b.top, b.height].map((n) => Number(n.toFixed(3))))).toEqual([[0.35, 0.05], [0.45, 0.05]]);
  });
  it("are left out when they would run a script, open a file, or lead nowhere", async () => {
    const no = ["javascript:alert(1)", "file:///etc/passwd", "data:text/html,x", "not an address", "ftp://example.org/x"].map((url) => ({ subtype: "Link", url, rect }));
    expect(await links([...no, { subtype: "Link", dest: "nowhere", rect }, { subtype: "Link", dest: at(9), rect }, { subtype: "Link", rect }, { subtype: "Link", url: "https://example.org/", rect: [10, 10, 10, 10] }, { subtype: "Link", url: "https://example.org/" }, { subtype: "Widget", url: "https://example.org/", rect }])).toEqual([]);
  });
  it("are named by their address, cut when it is long", () => {
    expect([shortUrl("https://www.example.org/a/"), shortUrl("mailto:ana@example.org"), shortUrl(`https://example.org/${"x".repeat(90)}`).length]).toEqual(["example.org/a", "ana@example.org", 60]);
  });
  it("find a place by its name or its page, and nothing outside the file", async () => {
    const doc = pdf(null, { a: at(3, { name: "FitH" }, 40) });
    expect(await Promise.all(["a", [1], at(5), "b", null, [], [7], [-1]].map((d) => targetOf(doc, d as never)))).toEqual([{ page: 3, top: 40 }, { page: 2, top: null }, { page: 5, top: null }, null, null, null, null, null]);
  });
});

describe("the page in the address of a PDF", () => {
  it("is a whole number from 1, or none", () => {
    expect(["5", ["7", "8"], "9999", "0", "-1", "1.5", "05", "10000", "x", "", undefined, null].map(pageIn)).toEqual([5, 7, 9999, null, null, null, null, null, null, null, null, null]);
  });
});
