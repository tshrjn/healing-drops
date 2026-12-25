import { describe, expect, it } from "vitest";
import { normalizeAuthors } from "../src/lib/ingest/europepmc";
import { compatible, nameKey, nearly, splitName } from "../src/lib/names";
import SAME from "../src/lib/same-authors.json";
import { readPapers } from "../src/lib/store";
import { directory, maybeSame, nameSearch, resolveAuthors, sameName } from "../src/lib/people";
import type { Paper } from "../src/lib/types";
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
  it("writing alone and without an affiliation join within a journal, unless two people there have the name", () => {
    const at = (journal: string, p: ReturnType<typeof paper>) => ({ ...p, journal });
    expect(new Set(idsOf("Sam Lee", [at("J", paper("1", 2020, ["Sam Lee", null, null])), at("J", paper("2", 2021, ["Sam Lee", null, null])), at("J", paper("3", 2022, ["Sam Lee", null, "Alpha University"]))])).size).toBe(1);
    expect(new Set(idsOf("Sam Lee", [at("J", paper("1", 2020, ["Sam Lee", null, null])), at("K", paper("2", 2021, ["Sam Lee", null, null]))])).size).toBe(2);
    expect(new Set(idsOf("Sam Lee", [at("J", paper("1", 2020, ["Sam Lee", null, "Alpha University"])), at("J", paper("2", 2021, ["Sam Lee", null, "Beta University"])), at("J", paper("3", 2022, ["Sam Lee", null, null]))])).size).toBe(3);
    expect(new Set(idsOf("S Lee", [at("J", paper("1", 2020, ["S Lee", null, null])), at("J", paper("2", 2021, ["S Lee", null, null]))])).size).toBe(2);
    // Here there are co-authors to compare, and none is shared.
    const teams = [at("J", paper("1", 2020, ["Sam Lee", null, null], ["Kit Roe", null, null])), at("J", paper("2", 2021, ["Sam Lee", null, null], ["Lou Poe", null, null]))];
    expect(new Set(idsOf("Sam Lee", teams)).size).toBe(2);
    expect(new Set(idsOf("Sam Lee", [...teams, at("J", paper("3", 2022, ["Sam Lee", null, null]))])).size).toBe(3); // could be either of them
    expect(new Set(idsOf("Sam Lee", [teams[0], at("J", paper("3", 2022, ["Sam Lee", null, null]))])).size).toBe(1);
  });
});

describe("different spellings of one name", () => {
  const fits = (a: string, b: string) => compatible(nameKey({ name: a }), nameKey({ name: b }));
  it("knows which names can be one person", () => {
    for (const [a, b] of [["Raj K Sample", "Raj Kumar Sample"], ["Rajkumar Sample", "Raj K Sample"], ["R K Sample", "Raj Kumar Sample"], ["E Sample", "Edzard Sample"], ["Corina Güthlin", "Corina Guethlin"], ["Klaus von Ammon", "K Von Ammon"], ["Susanne Ulbrich-Zürni", "Susanne Ulbrich Zuerni"], ["Ana Paula Ribeiro Rosa", "Ana P R Rosa"]]) expect(fits(a, b), `${a} / ${b}`).toBe(true);
    for (const [a, b] of [["Raj Sample", "Ram Sample"], ["Raj K Sample", "Raj P Sample"], ["Raj Sample", "Raj Exemplo"], ["E Jones", "Elaine Weatherley-Jones"], ["Claudia M Witt", "Claudia Becker-Witt"], ["Sample Study Group", "S Group"]]) expect(fits(a, b), `${a} / ${b}`).toBe(false);
  });
  it("takes the surname the source gives, and never cuts a group in two", () => {
    expect(splitName({ name: "Ana de Oliveira Souza", family: "de Oliveira Souza" })).toMatchObject({ given: "Ana", family: "de Oliveira Souza" });
    expect(splitName({ name: "Mieke van der Sample" })).toMatchObject({ given: "Mieke", family: "van der Sample" });
    expect(splitName({ name: "COVID-19 Study Group" })).toEqual({ given: "", family: "COVID-19 Study Group", group: true });
  });
  it("joins them on an institution or two co-authors, but not on one co-author", () => {
    const X: A = ["Kit Roe", null, null], Y: A = ["Lou Poe", null, null];
    const ids = (a: A, b: A, ...shared: A[]) => new Set(resolveAuthors([paper("1", 2020, a, ...shared), paper("2", 2021, b, ...shared)]).map((p) => p.authors[0].id)).size;
    expect(ids(["Raj K Sample", null, "Alpha University"], ["Raj Kumar Sample", null, "Alpha University"])).toBe(1);
    expect(ids(["E Sample", null, null], ["Edzard Sample", null, null], X, Y)).toBe(1);
    expect(ids(["E Sample", null, null], ["Edzard Sample", null, null], X)).toBe(2);
    expect(ids(["E Sample", O, null], ["Edzard Sample", O2, null], X, Y)).toBe(2);
  });
  it("leaves a short name alone when it would fit two people, or when the shared place is one of many branches", () => {
    const at = "Alpha University";
    expect(new Set(resolveAuthors([paper("1", 2020, ["R Sample", null, at]), paper("2", 2021, ["Raj Sample", null, at]), paper("3", 2022, ["Ravi Sample", null, at])]).map((p) => p.authors[0].id)).size).toBe(3);
    const branch = "Regional Research Institute (H), India";
    expect(new Set(resolveAuthors([paper("1", 2020, ["R K Sample", null, branch]), paper("2", 2021, ["Raj K Sample", null, branch])]).map((p) => p.authors[0].id)).size).toBe(2);
  });
  it("lists who else could be the same person", async () => {
    const all = [...directory(resolveAuthors([paper("1", 2020, ["Corina Güthlin", null, "Alpha University"]), paper("2", 2021, ["C Guethlin", null, "Beta University"]), paper("3", 2022, ["Carl Güthlin", null, "Gamma University"])])).authors.values()];
    const nobody = async () => []; expect((await maybeSame(all[0], all, nobody)).map((a) => a.name)).toEqual(["C Guethlin"]);
    expect((await maybeSame(all[1], all, nobody)).map((a) => a.name)).toEqual(["Corina Güthlin", "Carl Güthlin"]);
    expect(nameSearch("Corina Güthlin")).toBe(" corina guthlin"); // each word starts after a space
    expect(nameSearch("C Guethlin")).toBe(" c guethlin c guthlin");
  });
});

describe("names one letter apart", () => {
  const near = (a: string, b: string) => { const [x, y] = [a, b].map((name) => nameKey({ name })); expect(nearly(y, x)).toBe(nearly(x, y)); return nearly(x, y); };
  it("are found in a first name and in a surname, when all else fits", () => {
    for (const [a, b] of [["Subhash Kaushik", "Subash Kaushik"], ["Sukhdeb Maiti", "Shukdeb Maiti"], ["Giovanni Bravin Peres", "Giovani Bravin Peres"], ["Dmitry Chabanov", "Dmitri Chabanov"], ["Dmitriy Chabanov", "Dmitry Chabanov"], ["Shashikant Vaidya", "Shashikant Vaidhya"], ["Aigerim Kukeyeva", "Aigerim A Kukeeva"], ["Alok Kumar Upadhyay", "Alok Upadhyaya"]]) expect(near(a, b), `${a}, ${b}`).toBe(true);
  });
  it("are not two people whose names only look alike, and never rest on an initial", () => {
    for (const [a, b] of [["Rajesh Shah", "Rajesh Sahu"], ["Umesh Kumar", "Udesh Kumar"], ["Marina Xavier da Cunha", "Maria de Lourdes da Cunha"], ["S Shaw", "Subhranil Saha"], ["M Egger", "Marianne Heger"], ["Eva Jansen", "Eva Hansen"], ["Subhash K Sample", "Subash P Sample"], ["Rajan Sample", "Rajan Sample"]]) expect(near(a, b), `${a}, ${b}`).toBe(false);
  });
  it("are pointed out at one institution or with four co-authors in common, are never two people with an ORCID each, and are never joined", async () => {
    const at = "Alpha University", two = (p: string, q: string, x: string | null = null, y: string | null = null) => [...directory(resolveAuthors([paper("1", 2020, ["Subhash Kaushik", x, p]), paper("2", 2021, ["Subash Kaushik", y, q])])).authors.values()];
    const all = two(at, at); expect(all).toHaveLength(2);
    let asked = 0; const withFour = async () => { asked++; return ["w", "x", "y", "z"]; };
    for (const [i, name] of ["Subash Kaushik", "Subhash Kaushik"].entries()) expect((await maybeSame(all[i], all, withFour)).map((a) => a.name)).toEqual([name]);
    expect(asked).toBe(0); // the institution has settled it
    const apart = two(at, "Beta University"), ids = apart.map((a) => a.id); expect(apart).toHaveLength(2);
    expect((await maybeSame(apart[0], apart, withFour)).map((a) => a.id)).toEqual([ids[1]]); expect(asked).toBe(2);
    // Three in common are too few, and so are four on each side of whom three are the same.
    expect(await maybeSame(apart[0], apart, async (id) => ["x", "y", "z", id])).toEqual([]);
    const known = two(at, at, O, O2); expect(known).toHaveLength(2); expect(await maybeSame(known[0], known, withFour)).toEqual([]);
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

describe("the people joined by hand", () => {
  const papers = resolveAuthors(readPapers("data/papers.ndjson")), byId = new Map(papers.map((p) => [p.id, p]));
  it("each have one page, a reason, and no other author of the same paper on it", () => {
    for (const x of SAME) {
      expect(x.why.length, x.name).toBeGreaterThan(20);
      const block = nameKey(x).block, pages = x.papers.flatMap((id) => byId.get(id) ?? []).map((p) => p.authors.filter((a) => nameKey(a).block === block).map((a) => a.id));
      expect(pages.reduce((all, ids) => all.filter((id) => ids.includes(id))), x.name).toHaveLength(1);
    }
    for (const p of papers) expect(new Set(p.authors.map((a) => a.id)).size, p.id).toBe(p.authors.length);
  });
  it("do not include others of that name", () => {
    const [first] = SAME.filter((x) => x.name === "Peter Fisher"), other = { ...paper("x1", 2020, ["Peter Fisher", null, "Alpha University"]), journal: "Another Journal" };
    const all = resolveAuthors([...papers, other]), page = (id: string) => all.find((p) => p.id === id)!.authors.find((a) => a.name.endsWith("Fisher"))!.id;
    expect(page("x1")).not.toBe(page(first.papers[0]));
  });
});

it("counts neither a notice nor a paper that a retraction touches as recent work, and no notice as a paper", () => {
  const of = (...extra: Paper[]) => { const e = directory([paper("1", 2024, ["Sam Lee", O, "Alpha University"]), ...extra]).authors.get(O)!; return [e.paperCount, e.recentCount]; };
  const more = (title: string, x: Partial<Paper> = {}): Paper => ({ ...paper("2", 2024, ["Sam Lee", O, "Alpha University"]), title, ...x });
  expect(of()).toEqual([1, 1]);
  expect(of(more("Testum for pain"))).toEqual([2, 2]);
  for (const t of ["Retraction Note: Testum for pain", "Retraction of: Testum for pain", "Correction to: Testum for pain", "Corrigendum to \"Testum\"", "Erratum: Testum", "Expression of Concern: Testum"]) expect(of(more(t)), t).toEqual([1, 1]);
  // The author's own writing, and papers that are kept with their marks.
  for (const t of ["Reply to the letter on Testum", "Comment on Testum", "Corrections in practice"]) expect(of(more(t)), t).toEqual([2, 2]);
  expect(of(more("Testum for pain", { isRetracted: true }))).toEqual([2, 1]);
  expect(of(more("Testum for pain", { retractedTrial: { number: "NCT1", report: "3" } }))).toEqual([2, 1]);
});

it("puts an author's institutions in the order of their own papers there, not of the size of the place", () => {
  const big = Array.from({ length: 4 }, (_, i) => paper(`b${i}`, 2010 + i, [`Other Person${i}`, null, "Beta University"]));
  const { authors } = directory([...big, paper("1", 2020, ["Sam Lee", O, "Alpha University"]), paper("2", 2021, ["Sam Lee", O, "Alpha University"]), paper("3", 2024, ["Sam Lee", O, "Beta University"])]);
  expect(authors.get(O)!.institutionIds).toEqual(["alpha-university", "beta-university"]);
});
