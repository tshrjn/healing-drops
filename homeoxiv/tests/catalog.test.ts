import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { connect } from "../src/db";
import { loads } from "../src/db/schema";
import { memoryCatalog } from "../src/lib/catalog/memory";
import { postgresCatalog } from "../src/lib/catalog/postgres";
import type { Catalog } from "../src/lib/catalog/types";
import { CITED, referenceFile } from "../src/lib/cite";
import { respell } from "../src/lib/find";
import { loadCatalogue } from "../src/lib/load";
import { activityOf } from "../src/lib/social";
import { readPapers } from "../src/lib/store";
import { didYouMean } from "../src/lib/suggest";
import { TOPICS } from "../src/lib/taxonomy";
import { KNOWN_BY_NAME } from "./fixtures/known";
import { fixturePapers } from "./fixtures/papers";

const url = process.env.TEST_DATABASE_URL;
if (url && !/test/.test(new URL(url).pathname)) throw new Error("TEST_DATABASE_URL must name a test database. It is wiped.");

function contract(name: string, make: () => Promise<Catalog>) {
  describe(name, () => {
    let c: Catalog;
    beforeAll(async () => { c = await make(); });
    const ids = async (q: Parameters<Catalog["list"]>[0]) => (await c.list(q)).items.map((p) => p.id);

    it("sorts by date and by citations", async () => {
      expect(await ids({ sort: "new" })).toEqual(["9001", "9002", "9003", "9005", "9006", "9004"]);
      expect((await ids({ sort: "cited" })).slice(0, 3)).toEqual(["9004", "9002", "9001"]);
    });
    it("filters", async () => {
      expect(await ids({ sort: "new", topic: ["skin"] })).toEqual(["9003", "9005", "9004"]);
      expect(await ids({ sort: "new", study: ["rct"] })).toEqual(["9001"]);
      expect(await ids({ sort: "new", study: ["rct", "case-report"] })).toEqual(["9001", "9003"]); // either of them
      expect(await ids({ sort: "new", topic: ["skin", "respiratory-allergy"], study: ["rct", "case-report"] })).toEqual(["9001", "9003"]); // and both kinds of filter at once
      expect(await ids({ sort: "new", study: [] })).toHaveLength(6);
      expect(await ids({ sort: "new", pdf: true })).toEqual(["9006"]);
      expect([await ids({ sort: "new", discussed: true }), await c.discussed({ sort: "new" })]).toEqual([[], 0]);
      expect(await ids({ sort: "new", from: 2024 })).toEqual(["9001", "9002"]);
      expect(await ids({ sort: "new", from: 2010, to: 2022 })).toEqual(["9005", "9006", "9004"]);
      expect(await ids({ sort: "new", openAccess: true })).toEqual(["9001"]);
      expect(await ids({ sort: "new", institution: "beta-hospital" })).toEqual(["9001", "9003", "9004"]);
      expect(await ids({ sort: "starred" })).toEqual([]);
      expect(await ids({ sort: "trending" })).toEqual([]);
      expect(await ids({ sort: "discussed" })).toEqual([]);
      expect(await ids({ sort: "new", outcome: "no-difference" })).toEqual(["9004"]); // 9002 only mentions homeopathy
    });
    it("filters by journal, under its short name, and by whether a remedy company is named", async () => {
      const rest = ["9001", "9002", "9003", "9005", "9004"];
      expect(await c.journals()).toEqual([{ name: "Fixture Journal", n: 5 }, { name: "Second Journal", n: 1 }]);
      expect([await ids({ sort: "new", journal: "Second Journal" }), await ids({ sort: "new", journal: "Fixture Journal" }), await ids({ sort: "new", journal: "Second" }), await ids({ sort: "new", journal: "%" })]).toEqual([["9006"], rest, [], []]);
      expect([await ids({ sort: "new", company: "yes" }), await ids({ sort: "new", company: "no" })]).toEqual([["9006"], rest]);
      const all = await c.facets({ sort: "new" }), chosen = await c.facets({ sort: "new", journal: "Second Journal", company: "yes" });
      expect([all.journal, all.company]).toEqual([[{ id: "Fixture Journal", name: "Fixture Journal", n: 5 }, { id: "Second Journal", name: "Second Journal", n: 1 }], { yes: 1, no: 5 }]);
      expect(chosen.company).toEqual({ yes: 1, no: 0 }); // the other choice stays on offer, within the journal
      expect(chosen.journal).toEqual([{ id: "Second Journal", name: "Second Journal", n: 1 }]);
    });
    it("lists the papers behind a number beside a name: those of two people, of two places, and of a person at a place", async () => {
      for (const [kind, id, list] of [["author", "0000-0000-0000-0001", (x: string) => ids({ sort: "new", author: "0000-0000-0000-0001", with: x })], ["institution", "alpha-university", (x: string) => ids({ sort: "new", institution: "alpha-university", partner: x })]] as const)
        for (const p of await c.partners(kind, id, 9)) expect(await list(p.id), p.id).toHaveLength(p.shared);
      for (const place of ["beta-hospital", "alpha-university"]) for (const a of await c.authorsAt(place, 9)) expect(await ids({ sort: "new", institution: place, by: a.id }), `${place} ${a.id}`).toHaveLength(a.n);
      expect(await ids({ sort: "new", institution: "beta-hospital", by: "0000-0000-0000-0001" })).toEqual([]); // on a paper of the hospital, with the address of the university
      expect([await ids({ sort: "new", author: "0000-0000-0000-0001", with: "x" }), await ids({ sort: "new", institution: "alpha-university", partner: "'" })]).toEqual([[], []]);
    });
    it("can leave out papers that only mention homeopathy, whatever they found", async () => {
      expect(await ids({ sort: "new", about: true })).toEqual(["9001", "9005", "9006", "9004"]); // title, keyword, subject heading
      expect(await ids({ sort: "cited", about: true })).toEqual(["9004", "9001", "9006"]);
      expect(await ids({ sort: "relevance", q: "eczema", about: true })).toEqual(["9004"]);
      expect(await c.stats()).toMatchObject({ about: 4, mentions: 2, topics: { skin: 2 } });
    });
    it("still finds a paper that only mentions homeopathy by its own number", async () => {
      expect(await ids({ sort: "relevance", q: "10.9999/hx.9003", about: true })).toEqual(["9003"]);
    });
    it("keeps retracted papers out of the lists that count readers or citations, and out of related papers", async () => {
      expect(await ids({ sort: "cited" })).not.toContain("9005");
      expect((await c.facets({ sort: "cited" })).study).toEqual({ rct: 1, "case-report": 1, "systematic-review": 1, observational: 1, other: 1 });
      expect((await c.related((await c.get("9003"))!, 9)).map((p) => p.id)).toEqual(["9004"]); // 9005 is on skin too
    });
    it("says who wrote from an institution, without their other papers", async () => {
      expect(await c.authorsAt("beta-hospital", 9)).toEqual([{ id: "ana-exemplo-9004", name: "Ana Exemplo", n: 1 }, { id: "bo-sample-9001", name: "Bo Sample", n: 1 }, { id: "cy-muster-9003", name: "Cy Muster", n: 1 }]);
      expect(await c.authorsAt("alpha-university", 1)).toEqual([{ id: "0000-0000-0000-0001", name: "Ana Exemplo", n: 2 }]);
    });
    it("pages", async () => {
      const r = await c.list({ sort: "new", page: 2, pageSize: 2 });
      expect([r.total, r.items.map((p) => p.id)]).toEqual([6, ["9003", "9005"]]);
    });
    it("searches titles, people and either spelling of homeopathy", async () => {
      expect(await ids({ sort: "relevance", q: "homeopathy asthma" })).toEqual(["9001"]);
      expect((await ids({ sort: "relevance", q: "homoeopathy" })).slice(0, 2).sort()).toEqual(["9001", "9006"]);
      expect((await ids({ sort: "relevance", q: "muster" }))).toEqual(["9003"]);
      expect(await ids({ sort: "relevance", q: "nothingmatches" })).toEqual([]);
      for (const q of ["'", "a & | !", "((", "%", "\\", ":*"]) await expect(c.list({ sort: "relevance", q })).resolves.toBeDefined();
    });
    it("finds a paper while the last word is still being typed", async () => {
      expect(await ids({ sort: "relevance", q: "homeopathy asth" })).toEqual(["9001"]);
      expect(await ids({ sort: "relevance", q: "ecz" })).toEqual(["9004", "9003"]);
      expect(await ids({ sort: "relevance", q: "czema" })).toEqual([]); // only from the start of a word
      // OR, exact words and a word to leave out, also with a last word that is only half typed
      for (const q of ["asthma OR eczema", "asthma or ecz", "eczema OR asth"]) expect((await ids({ sort: "relevance", q })).sort(), q).toEqual(["9001", "9002", "9003", "9004"]);
      expect(await ids({ sort: "relevance", q: "eczema -homeopathy asthma" })).toEqual([]);
      expect([await ids({ sort: "relevance", q: "\"randomised trial\"" }), await ids({ sort: "relevance", q: "\"trial randomised\"" })]).toEqual([["9001"], []]);
      expect(await ids({ sort: "relevance", q: "eczema 2010" })).toEqual(["9004"]); // by its year
    });
    it("finds a paper by its numbers, whole or in part", async () => {
      for (const q of ["PMC7001", "pmc7001", "PMCID: PMC7001", "10.9999/hx.9001", "https://doi.org/10.9999/hx.9001", "doi:10.9999/HX.9001", "10.9999/hx.90"]) expect((await ids({ sort: "relevance", q }))[0], q).toBe("9001");
    });
    it("finds an institution by its initials", async () => {
      expect((await c.institutions({ q: "ccrh", limit: 5 })).items.map((i) => i.name)).toEqual(["Central Council for Research in Homoeopathy"]);
      expect(await ids({ sort: "relevance", q: "CCRH" })).toEqual(["9006"]);
    });
    it("lists retracted papers and passing mentions last, whatever a paper found", async () => {
      expect(await ids({ sort: "relevance", q: "eczema" })).toEqual(["9004", "9003"]); // 9003 only mentions homeopathy
      expect((await ids({ sort: "relevance", q: "dilution" })).at(-1)).toBe("9005"); // retracted
      // However well they match, except by their own number. The count says whether there is anything to tell the reader.
      const all = await c.list({ sort: "relevance", q: "invented" });
      expect([all.last, all.items.slice(-all.last).map((p) => p.id).sort()]).toEqual([2, ["9002", "9003"]]);
      expect((await c.list({ sort: "cited", q: "invented" })).last).toBe(0);
      const own = await c.list({ sort: "relevance", q: "10.9999/hx.9005" });
      expect([own.items[0].id, own.last]).toEqual(["9005", 0]);
    });
    it("shows the part of the abstract that matched", async () => {
      const [p] = (await c.list({ sort: "relevance", q: "invented 9003" })).items;
      expect(p.blurb).toEqual({ label: "From the abstract", text: "Invented abstract number 9003." });
      const [s] = (await c.list({ sort: "relevance", q: "number 9002" })).items; // its card shows an AI summary without these words
      expect([s.blurb!.label, s.match]).toEqual(["AI summary", "Invented abstract number 9002."]);
    });
    it("counts what each filter would show in the current list", async () => {
      const all = await c.facets({ sort: "new" });
      expect(all.study).toEqual({ rct: 1, "case-report": 1, "systematic-review": 1, observational: 1, other: 2 });
      expect([all.openAccess, all.pdf, all.mentions, all.outcome]).toEqual([1, 1, 2, { "no-difference": 1 }]);
      const skin = await c.facets({ sort: "new", topic: ["skin"], study: ["case-report"] });
      expect(skin.study).toEqual({ "case-report": 1, "systematic-review": 1, other: 1 }); // the other study types stay on offer
      expect(skin.topic.skin).toBe(1);
      expect(skin.institution).toEqual([{ id: "beta-hospital", name: "Beta Hospital", n: 1 }]);
      for (const q of [{ q: "eczema" }, { about: true }, { from: 2020 }, { author: "cy-muster-9003" }] as const) {
        const f = await c.facets({ sort: "relevance", ...q }), base = { sort: "relevance" as const, ...q };
        expect(Object.keys(f.study).length, JSON.stringify(q)).toBeGreaterThan(0);
        for (const [k, n] of Object.entries(f.study)) expect((await c.list({ ...base, study: [k as "rct"] })).total, `${JSON.stringify(q)} ${k}`).toBe(n);
        for (const [k, n] of Object.entries(f.topic)) expect((await c.list({ ...base, topic: [k] })).total, `${JSON.stringify(q)} ${k}`).toBe(n);
        for (const i of f.institution) expect((await c.list({ ...base, institution: i.id })).total, `${JSON.stringify(q)} ${i.id}`).toBe(i.n);
      }
    });
    it("lists people by papers, by recent papers and by name, in pages", async () => {
      const names = async (o: Omit<Parameters<Catalog["authors"]>[0], "limit">) => (await c.authors({ limit: 3, ...o })).items.map((a) => a.name);
      expect((await names({}))[0]).toBe("Ana Exemplo");
      expect((await c.authors({ sort: "recent", limit: 1 })).items[0]).toMatchObject({ recentCount: 1 });
      const byName = [...await names({ sort: "name" }), ...await names({ sort: "name", offset: 3 })];
      expect(byName).toEqual([...byName].sort((a, b) => a.localeCompare(b)));
      expect((await c.authors({ limit: 1 })).total).toBe(byName.length);
      expect((await c.authors({ topic: "skin", limit: 9 })).items.map((a) => a.name).sort()).toEqual(["Ana Exemplo", "Cy Muster"]);
      expect(await names({ q: "exem" })).toEqual(["Ana Exemplo", "Ana Exemplo"]);
      expect(await names({ q: "xemplo" })).toEqual([]);
    });
    it("counts citations only of papers on homeopathy, for people and for places", async () => {
      const of = async (kind: "authors" | "institutions") => (await c[kind]({ sort: "cited", limit: 9 })).items.map((x) => [x.name, x.citations]);
      expect(await of("authors")).toEqual([["Ana Exemplo", 200], ["Ana Exemplo", 5], ["Bo Sample", 5], ["Cy Muster", 0], ["Di Prova", 0]]); // the 50 of 9002, which only mentions it, are left out
      expect(await of("institutions")).toEqual([["Beta Hospital", 205], ["Alpha University", 5], ["Central Council for Research in Homoeopathy", 0]]);
      expect((await c.authors({ sort: "cited", limit: 2, offset: 1 })).items.map((a) => a.id)).toEqual(["0000-0000-0000-0001", "bo-sample-9001"]);
    });
    it("says who shares papers", async () => {
      expect(await c.partners("author", "0000-0000-0000-0001", 5)).toEqual([{ id: "bo-sample-9001", name: "Bo Sample", shared: 1 }]);
      expect(await c.partners("institution", "alpha-university", 5)).toEqual([{ id: "beta-hospital", name: "Beta Hospital", shared: 1 }]);
    });
    it("counts the papers of each year, of a person and of a place", async () => {
      expect(await c.years({ sort: "new", institution: "beta-hospital" })).toEqual({ 2010: 1, 2023: 1, 2025: 1 });
      expect(await c.years({ sort: "new", author: "cy-muster-9003" })).toEqual({ 2023: 1 });
      expect(await c.years({ sort: "new", author: "x" })).toEqual({});
    });
    it("counts the retracted papers of a person and of a place", async () => {
      expect((await Promise.all([c.counts("author", "0000-0000-0000-0001"), c.counts("institution", "beta-hospital"), c.counts("author", "x")])).map((x) => x.retracted)).toEqual([0, 0, 0]);
    });
    it("counts the citations and the kinds of study of a person and of a place, as their lists have them", async () => {
      const all = await c.counts("author", "0000-0000-0000-0001"), place = await c.counts("institution", "beta-hospital");
      expect([all.citations, place.citations]).toEqual([5, 205]); // not the 50 of a paper that only mentions homeopathy
      for (const [got, scope] of [[all, { author: "0000-0000-0000-0001" }], [place, { institution: "beta-hospital" }]] as const) {
        expect(Object.keys(got.study).length).toBeGreaterThan(1);
        for (const [k, n] of Object.entries(got.study)) expect((await c.list({ sort: "new", page: 1, pageSize: 20, ...scope, study: [k as "rct"] })).total, k).toBe(n);
      }
      expect(await c.counts("author", "x")).toEqual({ retracted: 0, trials: 0, notices: 0, citations: 0, study: {} });
    });
    it("lists the people of one institution", async () => {
      expect((await c.authors({ institution: "beta-hospital", limit: 9 })).items.map((a) => a.name).sort()).toEqual(["Ana Exemplo", "Bo Sample", "Cy Muster"]);
      expect((await c.authors({ institution: "beta-hospital", q: "cy", limit: 9 })).total).toBe(1);
      expect((await c.authors({ institution: "nowhere", limit: 9 })).total).toBe(0);
    });
    it("shows the closest papers only when asked, by how much the words they have say", async () => {
      const q = "does homeopathy work for asthma in dentists";
      expect(await ids({ sort: "relevance", q })).toEqual([]);
      expect(await ids({ sort: "relevance", q, any: true })).toEqual(expect.arrayContaining(["9001"]));
      expect((await ids({ sort: "relevance", q, any: true }))[0]).toBe("9001"); // the only paper with both "homeopathy" and "asthma"
      expect(await ids({ sort: "relevance", q, any: true })).not.toContain("9003"); // shares only the word that nearly every paper has
      expect(await ids({ sort: "relevance", q: "zebra unicorn", any: true })).toEqual([]);
      expect((await c.facets({ sort: "relevance", q, any: true })).study.rct).toBe(1);
    });
    it("needs a word that tells papers apart for a closest paper, and says where it stands", async () => {
      // 9002 and 9004 have "invented", "survey" or "review" and are on asthma and eczema. No paper here is about unicorns.
      expect(await ids({ sort: "relevance", q: "does homeopathy treatment work in a trial for unicorns", any: true })).toEqual([]);
      const found = await ids({ sort: "relevance", q: "does homeopathy work in a trial for asthma in dentists", any: true });
      expect(found).toEqual(expect.arrayContaining(["9001", "9002"]));
      expect(found.filter((id) => id !== "9001" && id !== "9002")).toEqual([]);
      // A search with none of those has only general words to go by.
      expect(await ids({ sort: "relevance", q: "does homeopathy work in a trial", any: true })).toContain("9001");
    });
    it("judges the closest papers within the filters, so that a better one outside them hides nothing", async () => {
      const q = "homeopathy asthma dentists", all = await ids({ sort: "relevance", q, any: true });
      expect(all).toContain("9001"); expect(all).not.toContain("9006"); // has only the word that most papers have
      const near = { sort: "relevance" as const, q: "does an invented review help asthma", any: true };
      const wide = await ids(near), left = (await c.list({ sort: "new" })).items.filter((p) => !wide.includes(p.id));
      // Some paper that the whole list leaves out is the closest there is once its own filter is on.
      const own = await Promise.all(left.map((p) => ids({ ...near, study: [p.studyType] })));
      expect(own.flat().length).toBeGreaterThan(0);
    });
    it("counts for each filter what the list has that choosing it leads to, also for the closest papers", async () => {
      const total = async (q: Parameters<Catalog["list"]>[0]) => (await c.list(q)).total;
      for (const base of [{ sort: "relevance", q: "does an invented review help asthma", any: true }, { sort: "relevance", q: "homeopathy eczema review", any: true, about: true }, { sort: "relevance", q: "homeopathy" }, { sort: "new", about: true }] as Parameters<Catalog["list"]>[0][]) {
        const f = await c.facets(base), saw = JSON.stringify(base);
        for (const [k, n] of Object.entries(f.study)) expect(await total({ ...base, study: [k as "rct"] }), `${saw} ${k}`).toBe(n);
        for (const [k, n] of Object.entries(f.topic)) expect(await total({ ...base, topic: [k] }), `${saw} ${k}`).toBe(n);
        for (const [k, n] of Object.entries(f.outcome)) expect(await total({ ...base, outcome: k as "mixed" }), `${saw} ${k}`).toBe(n);
        for (const i of f.institution) expect(await total({ ...base, institution: i.id }), `${saw} ${i.id}`).toBe(i.n);
        for (const j of f.journal) expect(await total({ ...base, journal: j.name }), `${saw} ${j.name}`).toBe(j.n);
        for (const k of ["yes", "no"] as const) expect(await total({ ...base, company: k }), `${saw} company ${k}`).toBe(f.company[k]);
        for (const k of ["openAccess", "pdf", "figures", "fullText"] as const) expect(await total({ ...base, [k]: true }), `${saw} ${k}`).toBe(f[k]);
        expect((await c.list({ ...base, about: false, pageSize: 50 })).items.filter((p) => !p.aboutHomeopathy).length, `${saw} mentions`).toBe(f.mentions);
        const years = await c.years({ ...base, from: 2024 });
        expect(Object.values(years).reduce((a, b) => a + b, 0), `${saw} years`).toBe(await total(base)); // the years that are chosen do not hide the others
        if (!base.any) for (const [y, n] of Object.entries(years)) expect(await total({ ...base, from: Number(y), to: Number(y) }), `${saw} ${y}`).toBe(n);
        // With one kind of study chosen, the count beside another is what it adds.
        const [a, b] = Object.keys(f.study) as "rct"[], two = b && await c.facets({ ...base, study: [a] });
        if (two) expect((await c.list({ ...base, study: [a, b], pageSize: 50 })).items.filter((p) => p.studyType === b).length, `${saw} ${a}+${b}`).toBe(two.study[b] ?? 0);
      }
    });
    it("gives whole papers in the order asked, and skips what it does not have", async () => {
      expect((await c.full(["9004", "x", "9001"])).map((p) => [p.id, p.journal])).toEqual([["9004", "Fixture Journal"], ["9001", "Fixture Journal"]]);
      expect(await c.full([])).toEqual([]);
    });
    it("gives only what a reference says, for a list in its order and for papers by name", async () => {
      const listed = await c.references({ sort: "cited", pageSize: 3 });
      expect(listed.map((p) => p.id)).toEqual((await c.list({ sort: "cited", pageSize: 3 })).items.map((p) => p.id));
      expect((await c.references({ sort: "cited", pageSize: 3, page: 2 })).map((p) => p.id)).toEqual((await c.list({ sort: "cited", pageSize: 3, page: 2 })).items.map((p) => p.id));
      expect((await c.references(["9003", "nope", "9001"])).map((p) => p.id)).toEqual(["9003", "9001"]);
      expect(await c.references([])).toEqual([]);
      const whole = await c.full(["9001", "9005"]);
      for (const as of ["bib", "ris"] as const) expect(await referenceFile(await c.references(["9001", "9005"]), as, "x").text()).toBe(await referenceFile(whole, as, "x").text());
      for (const [i, p] of (await c.references(["9001", "9005"])).entries()) { for (const k of CITED) expect(p[k] ?? null, k).toEqual(whole[i][k] ?? null); expect(p.authors.map((a) => a.name)).toEqual(whole[i].authors.map((a) => a.name)); }
    });
    it("knows the words it holds, for spelling", async () => {
      const known = await c.vocabulary();
      expect(respell("homeopahty astma", known)).toBe("homeopathy asthma");
      expect(respell("exemplo asthma", known)).toBeNull();
      expect(respell("zzzzzzzz", known)).toBeNull();
    });
    it("joins one person's records only when the institution also matches", async () => {
      expect((await c.author("0000-0000-0000-0001"))?.paperCount).toBe(2); // 9001 and 9002, same university
      expect((await c.author("ana-exemplo-9004"))?.paperCount).toBe(1); // 9004, a different institution
    });
    it("finds people and places, treating % as text", async () => {
      expect((await c.institutions({ q: "beta", limit: 5 })).items.map((i) => [i.name, i.country, i.paperCount])).toEqual([["Beta Hospital", "India", 3]]);
      expect(await c.countries()).toEqual([{ name: "Germany", n: 1 }, { name: "India", n: 2 }]);
      expect((await c.institutions({ country: "India", limit: 5 })).items.map((i) => i.id)).toContain("beta-hospital");
      expect((await c.institutions({ sort: "name", limit: 2, offset: 1 })).items.map((i) => i.name)).toEqual((await c.institutions({ limit: 9 })).items.map((i) => i.name).sort().slice(1, 3));
      expect(await c.authors({ q: "%", limit: 5 })).toEqual({ items: [], total: 0 });
      expect((await c.authors({ institution: "beta-hospital", limit: 9 })).items.map((a) => a.name).sort()).toEqual(["Ana Exemplo", "Bo Sample", "Cy Muster"]);
    });
    it("relates papers by topic and author, never to themselves", async () => {
      const r = (await c.related((await c.get("9001"))!, 5)).map((p) => p.id);
      expect(r[0]).toBe("9002");
      expect(r).not.toContain("9001");
    });
    it("counts", async () => {
      expect((await c.ids()).map((p) => p.id)).toEqual((await c.list({ sort: "new" })).items.map((p) => p.id));
      expect(await c.stats()).toMatchObject({ institutions: 3, newest: "2025-01-10" });
    });
    it("returns null for unknown ids", async () => {
      expect([await c.get("x"), await c.author("x"), await c.institution("x")]).toEqual([null, null, null]);
    });
  });
}

contract("seed file", async () => memoryCatalog(fixturePapers));

/** 9004 as another report of a trial that a retraction was about. It is the most cited paper, on skin, with a result label. */
const second = fixturePapers.map((p) => (p.id === "9004" ? { ...p, retractedTrial: { number: "NCT09999991", report: "9005" } } : p));
async function keepsBack(c: Catalog) {
  const list = async (q: Parameters<Catalog["list"]>[0]) => { const r = await c.list(q); return { ids: r.items.map((p) => p.id), last: r.last }; };
  expect((await list({ sort: "cited" })).ids).not.toContain("9004");
  expect((await list({ sort: "new", outcome: "no-difference" })).ids).toEqual([]);
  expect((await c.facets({ sort: "new" })).outcome).toEqual({});
  expect((await c.related((await c.get("9003"))!, 9)).map((p) => p.id)).toEqual([]);
  expect(await list({ sort: "relevance", q: "eczema", about: true })).toEqual({ ids: ["9004"], last: 1 }); // found, but counted with those listed last
  expect((await list({ sort: "new" })).ids).toContain("9004");
  expect(Object.fromEntries((await c.institutions({ sort: "cited", limit: 9 })).items.map((i) => [i.id, i.citations]))).toMatchObject({ "beta-hospital": 5, "alpha-university": 5 }); // the 200 of 9004 no longer count
  expect(await Promise.all([c.counts("institution", "beta-hospital"), c.counts("author", "0000-0000-0000-0001")]).then((x) => x.map((n) => [n.retracted, n.trials]))).toEqual([[0, 1], [0, 0]]); // said beside the retracted ones
}
it("keeps other reports of a retracted trial out of the same lists, from the seed file", () => keepsBack(memoryCatalog(second)));

/** 9002 as the correction of a paper. */
const corrected = fixturePapers.map((p) => (p.id === "9002" ? { ...p, title: "Corrigendum to \"Asthma and allergy survey\"" } : p));
async function noticesApart(c: Catalog) {
  const a = (await c.author("0000-0000-0000-0001"))!, n = await c.counts("author", a.id);
  expect([a.paperCount, n.notices, n.study.commentary ?? 0, (await c.list({ sort: "new", author: a.id })).total]).toEqual([1, 1, 0, 2]); // still in the list
}
it("counts a correction apart from an author's papers, from the seed file", () => noticesApart(memoryCatalog(corrected)));

/** 9004 with a figure and a summary of the full paper, and 9005, which is retracted, with both as well. The figure is a flow chart, which is not on the card, and the paper is still one with figures. */
const pictured = fixturePapers.map((p) => (["9004", "9005"].includes(p.id) ? { ...p, figure: { url: "https://example.org/x.png", caption: "Flow chart, invented.", license: "CC BY", attribution: "Invented" }, summary: { ...fixturePapers[3].summary!, basis: "full-text" as const } } : p));
async function filtersBySource(c: Catalog) {
  const ids = async (q: Parameters<Catalog["list"]>[0]) => (await c.list(q)).items.map((p) => p.id), f = await c.facets({ sort: "new" });
  expect([await ids({ sort: "new", figures: true }), await ids({ sort: "new", fullText: true }), f.figures, f.fullText]).toEqual([["9004"], ["9004"], 1, 1]);
  expect((await c.cards(["9004"]))[0]).toMatchObject({ figure: null, pictured: true });
}
it("filters by figures and by what a summary was made from, from the seed file", () => filtersBySource(memoryCatalog(pictured)));

/** 9006 as a plan of a study, and 9002 as retracted. The plan has the older date and the same words as a second paper. */
const planned = [...fixturePapers.map((p) => (p.id === "9002" ? { ...p, isRetracted: true } : p)), { ...fixturePapers[5], id: "9007", pmid: "9007", publishedAt: "2014-01-01" }, { ...fixturePapers[5], id: "9008", pmid: "9008", studyType: "protocol" as const, publishedAt: "2016-01-01" }];
async function plansLast(c: Catalog) {
  expect((await c.list({ sort: "relevance", q: "stability dilution" })).items.map((p) => p.id)).toEqual(["9006", "9007", "9008"]);
  expect((await c.list({ sort: "relevance", q: "stability of dilution in unicorns", any: true })).items.map((p) => p.id).filter((id) => id !== "9005")).toEqual(["9006", "9007", "9008"]);
  expect((await Promise.all([c.counts("author", "0000-0000-0000-0001"), c.counts("institution", "alpha-university"), c.counts("institution", "beta-hospital")])).map((x) => x.retracted)).toEqual([1, 1, 0]);
}
it("ranks a plan of a study after studies that fit as well, and counts retractions, from the seed file", () => plansLast(memoryCatalog(planned)));

/** One paper as every kind of study, the least telling kind the newest. What they found is mixed on purpose. */
const said = (blinding: string, control: string) => ({ summary: { ...fixturePapers[1].summary!, tldr: "Invented.", studyDesign: "Randomised trial", blinding, control, reportedResult: "no-difference" as const } });
const kinds = (["systematic-review", "rct", "review", "laboratory", "protocol"] as const).map((studyType, i) => ({ ...fixturePapers[5], id: `902${i}`, pmid: `902${i}`, studyType, publishedAt: `20${10 + i}-01-01`, ...(studyType === "rct" ? said("Double-blind", "Placebo") : {}) }));
/** Older than the review, and with results that a reader may like better. */
const limited = [["9025", "Open label", "Placebo"], ["9026", "Double-blind", "Usual care"], ["9027", "Double-blind", "No comparison group"]].map(([id, blinding, control], i) => { const x = said(blinding, control); return { ...fixturePapers[5], id, pmid: id, studyType: "rct" as const, publishedAt: `200${3 - i}-01-01`, summary: { ...x.summary, reportedResult: "favours-homeopathy" as const } }; });
const better = { ...fixturePapers[5], id: "9029", pmid: "9029", title: "Crystal oscillation in a cell line", abstract: [{ label: null, text: "Crystal oscillation." }], studyType: "laboratory" as const, publishedAt: "2001-01-01" };
const worse = { ...fixturePapers[5], id: "9028", pmid: "9028", title: "Something else", abstract: [{ label: null, text: "A long text on other things, in which a crystal comes up once, and much later an oscillation does." }], studyType: "rct" as const, publishedAt: "2020-01-01" };
async function peopleFirst(c: Catalog) {
  const ids = async (q: string) => (await c.list({ sort: "relevance", q })).items.map((p) => p.id);
  // Reviews and randomised trials are level, so the newer one is first. Then other work, the laboratory and a plan.
  expect(await ids("stability dilution")).toEqual(["9021", "9020", "9022", "9023", "9024"]);
  // It is a small lift. A laboratory paper on the very subject stays before a trial that mentions it.
  expect(await ids("crystal oscillation")).toEqual(["9029", "9028"]);
}
/** An open-label trial, one without a placebo and one without a comparison group stand among the other studies, whatever they found. */
const limitedLater = async (c: Catalog) => expect((await c.list({ sort: "relevance", q: "stability dilution" })).items.map((p) => p.id)).toEqual(["9021", "9020", "9022", "9025", "9026", "9027", "9023", "9024"]);
it("puts reviews and randomised trials a little before laboratory work, from the seed file", () => peopleFirst(memoryCatalog([...kinds, better, worse])));
it("does not lift a randomised trial that carries a caveat, from the seed file", () => limitedLater(memoryCatalog([...kinds, ...limited])));

/** Someone looks for a funder, for a company or for a word that only the longer summary has. */
const funded = fixturePapers.map((p) => (p.id === "9002" ? { ...p, title: "Asthma and allergy survey", funding: "Supported by the Invented Carstens Foundation (No. 393).", conflicts: "The authors declare no conflict of interest. A.B. is a consultant to Heel GmbH.", summary: { ...p.summary!, findings: "Fatigue fell.", methods: "Questionnaires by post.", limitations: ["Low turnout."] } } : p));
async function fundersFound(c: Catalog) {
  const list = async (q: string, any = false) => (await c.list({ sort: "relevance", q, any })).items;
  for (const q of ["Carstens", "heel", "fatigue", "questionnaires post", "turnout", "asthma carstens", "\"carstens foundation\""]) expect((await list(q)).map((p) => p.id), q).toEqual(["9002"]);
  expect((await list("carstens asthma unicorn", true))[0].id).toBe("9002");
  expect(await list("conflict of interest")).toEqual([]); // nearly every paper says that it has none
  // Below the words of a title, and the card says where the word was found.
  expect((await list("asthma"))[0].id).toBe("9001");
  expect((await list("Carstens"))[0]).toMatchObject({ match: expect.stringContaining("Carstens Foundation"), matchIn: "funding" });
  expect((await list("heel"))[0]).toMatchObject({ match: expect.stringContaining("consultant to Heel"), matchIn: "conflicts" });
  expect((await list("turnout"))[0]).toMatchObject({ match: expect.stringContaining("Low turnout"), matchIn: "summary" });
  expect((await list("asthma")).find((p) => p.id === "9002")!.match).toBeUndefined(); // its title shows why
  expect((await list("exemplo")).every((p) => !p.match)).toBe(true); // so does an author's name
}
it("finds a paper by its funder, by a declared company and by the rest of its summary, from the seed file", () => fundersFound(memoryCatalog(funded)));

/** 9001 by the same author as 9002, on the same subject, once retracted and once the report of a retracted trial. 9006 is by the same author on another subject. */
const bond = (x: object) => fixturePapers.map((p) => (p.id === "9001" ? { ...p, ...x } : p.id === "9006" ? { ...p, authors: fixturePapers[0].authors, institutions: fixturePapers[0].institutions } : p));
async function noBonus(c: Catalog, ids: string[]) { expect((await c.related((await c.get("9001"))!, 9)).map((p) => p.id)).toEqual(ids); }
const BONDS = [[{}, ["9006", "9002"]], [{ isRetracted: true }, ["9002"]], [{ retractedTrial: { number: null, report: "9005" } }, ["9002"]]] as const;
it("does not put forward other work of the authors beside a paper that a retraction touches, from the seed file", async () => { for (const [x, ids] of BONDS) await noBonus(memoryCatalog(bond(x)), [...ids]); });

/** Trials on asthma by one person at one place: a sound one, a retracted one, another report of it, one in which everybody had the same, and a case report. */
const mixed = [["9011", {}], ["9012", { isRetracted: true }], ["9013", { retractedTrial: { number: "NCT09999991", report: "9012" } }], ["9014", { studyType: "clinical-trial" as const, summary: { ...fixturePapers[3].summary!, control: "No comparison group" } }], ["9015", { studyType: "case-report" as const }]]
  .map(([id, x]) => ({ ...fixturePapers[0], doi: null, pmcid: null, title: `Homeopathy for asthma, study ${id}`, ...(x as object), id: id as string, pmid: id as string }));
async function soundOnly(c: Catalog) {
  for (const scope of [{}, { topic: ["respiratory-allergy"] }, { author: "0000-0000-0000-0001" }, { institution: "alpha-university" }, { study: ["rct" as const, "clinical-trial" as const] }]) {
    expect((await c.list({ sort: "new", ...scope })).items.length, JSON.stringify(scope)).toBeGreaterThan(3);
    const sound = await c.list({ sort: "new", sound: true, ...scope });
    expect([sound.items.map((p) => p.id), sound.total], JSON.stringify(scope)).toEqual([["9011"], 1]);
  }
}
it("puts forward only trials with a comparison group and no retraction, in every scope, from the seed file", () => soundOnly(memoryCatalog(mixed)));
/** What people mistype, and words that are right though they stand only in abstracts. Both ways of searching have to agree. */
const typos = async (c: Catalog) => {
  const offered = async (q: string) => {
    const [all, near, people, places] = await Promise.all([c.list({ sort: "relevance", q, about: true, pageSize: 1 }), c.list({ sort: "relevance", q, pageSize: 1 }), c.authors({ q, limit: 1 }), c.institutions({ q, limit: 1 })]);
    return didYouMean(c, q, { found: all.total + people.total + places.total, few: near.total + people.total + places.total < 4, about: true });
  };
  for (const [q, right] of [["homeopaty", "homeopathy"], ["homoeopaty", "homeopathy"], ["homeopaty asthma", "homeopathy asthma"], ["belladona", "belladonna"], ["astma", "asthma"], ["migrane", "migraine"], ["alergic rhinitus", "allergic rhinitis"], ["placibo", "placebo"]]) expect(await offered(q), q).toBe(right);
  for (const q of ["homeopathy", "homoeopathy", "mortality", "massage", "median", "because", "natrum mur", "frequency", "35339397", "10.1016/j.joim.2022.02.001"]) expect(await offered(q), q).toBeNull();
};
it("offers another spelling for a word that stands nowhere, in the real catalogue from the seed file", () => typos(memoryCatalog(readPapers("data/papers.ndjson"))));
it("says how many summaries wait for a check and when the sources were asked, from the seed file", async () => {
  const unchecked = fixturePapers.map((p) => (p.id !== "9002" ? p : { ...p, summary: { ...p.summary!, check: undefined } }));
  expect((await memoryCatalog(fixturePapers, { checked: "2026-01-02", missed: 3 }).stats())).toMatchObject({ sources: { checked: "2026-01-02", missed: 3 } });
  expect((await memoryCatalog(unchecked).stats()).unchecked).toBe((await memoryCatalog(fixturePapers).stats()).unchecked + 1);
  expect((await memoryCatalog(readPapers("data/papers.ndjson")).stats()).unchecked).toBe(0);
});

it("puts forward no paper under a retraction and no study without a comparison group, for any topic of the real catalogue", async () => {
  const c = memoryCatalog(readPapers("data/papers.ndjson"));
  for (const t of [undefined, ...TOPICS.map((t) => t.id)]) {
    const { items } = await c.list({ sort: "new", study: ["rct", "clinical-trial"], about: true, sound: true, pageSize: 50, topic: t ? [t] : undefined });
    expect(items.filter((p) => p.isRetracted || p.retractedTrial || p.alone).map((p) => p.id), t).toEqual([]);
  }
  const cancer = await c.list({ sort: "new", study: ["rct", "clinical-trial"], about: true, sound: true, pageSize: 50, topic: ["cancer-care"] });
  expect(cancer.items.map((p) => p.id)).not.toEqual(expect.arrayContaining(["33010094"]));
  expect(cancer.items.map((p) => p.id)).not.toEqual(expect.arrayContaining(["42720799"]));
  expect(cancer.items.length).toBeGreaterThan(4);
});

if (url) {
  const db = connect(url);
  contract("postgres", async () => {
    await db.execute(sql`drop schema public cascade`);
    await db.execute(sql`drop schema if exists drizzle cascade`);
    await db.execute(sql`create schema public`);
    await migrate(db, { migrationsFolder: "drizzle" });
    await loadCatalogue(db, fixturePapers);
    return postgresCatalog(db);
  });
  it("a second load adds nothing and keeps counts", async () => {
    await db.execute(sql`update papers set star_count = 7 where id = '9001'`);
    expect(await loadCatalogue(db, fixturePapers)).toEqual({ added: 0, total: 6, hidden: 0, joined: 0 });
    expect((await activityOf(db, null, ["9001"])).get("9001")).toEqual({ stars: 7, comments: 0, starred: false });
    expect((await db.select().from(loads)).length).toBe(2); // each load tells the site to drop what it kept
    await db.execute(sql`update papers set star_count = 0 where id = '9001'`);
  });
  it("keeps other reports of a retracted trial out of the same lists, from postgres", async () => {
    await loadCatalogue(db, second);
    await keepsBack(postgresCatalog(db));
    await loadCatalogue(db, corrected);
    await noticesApart(postgresCatalog(db));
    await loadCatalogue(db, funded);
    await fundersFound(postgresCatalog(db));
    for (const [x, ids] of BONDS) { await loadCatalogue(db, bond(x)); await noBonus(postgresCatalog(db), [...ids]); }
    await loadCatalogue(db, fixturePapers);
  });
  it("puts forward only trials with a comparison group and no retraction, in every scope, from postgres", async () => {
    await loadCatalogue(db, mixed);
    await soundOnly(postgresCatalog(db));
    await loadCatalogue(db, fixturePapers);
  });
  it("filters by figures and by what a summary was made from, from postgres", async () => {
    await loadCatalogue(db, pictured);
    await filtersBySource(postgresCatalog(db));
    await loadCatalogue(db, fixturePapers);
  });
  it("ranks a plan of a study after studies that fit as well, and counts retractions, from postgres", async () => {
    await loadCatalogue(db, planned);
    await plansLast(postgresCatalog(db));
    await loadCatalogue(db, fixturePapers);
  });
  it("puts reviews and randomised trials a little before laboratory work, from postgres", async () => {
    await loadCatalogue(db, [...kinds, better, worse], { allowRemovals: true });
    await peopleFirst(postgresCatalog(db));
    await loadCatalogue(db, [...kinds, ...limited], { allowRemovals: true });
    await limitedLater(postgresCatalog(db));
    await loadCatalogue(db, fixturePapers, { allowRemovals: true });
  });
  it("finds the papers people know by author and year first, and the great reviews for the great question, in the real catalogue from postgres", async () => {
    await loadCatalogue(db, readPapers("data/papers.ndjson"), { allowRemovals: true });
    const c = postgresCatalog(db), first = async (q: string, n: number, any?: boolean) => (await c.list({ sort: "relevance", q, about: true, any, pageSize: n })).items;
    for (const [q, id] of KNOWN_BY_NAME) expect((await first(q, 1))[0]?.id, q).toBe(id);
    expect((await first("does homeopathy work better than placebo", 10, true)).map((p) => p.id)).toEqual(expect.arrayContaining(["16125589", "9310601"]));
    expect((await first("lung cancer", 3)).map((p) => p.studyType)).not.toContain("laboratory");
    expect((await c.list({ sort: "relevance", q: "migraine OR homeop", about: true })).total).toBeGreaterThan((await c.list({ sort: "relevance", q: "homeopathy", about: true })).total);
    await typos(c);
    expect(await c.stats()).toEqual({ ...(await memoryCatalog(readPapers("data/papers.ndjson")).stats()), topics: expect.anything() });
    await loadCatalogue(db, fixturePapers, { allowRemovals: true });
  });
  it("says when the sources were asked, from the last load, and still works before that column is there", async () => {
    const c = postgresCatalog(db), sources = { checked: "2026-01-02", missed: 3 };
    expect((await c.stats()).sources).toBeNull();
    await loadCatalogue(db, fixturePapers, { sources });
    expect((await c.stats()).sources).toEqual(sources);
    await db.execute(sql`alter table catalogue_loads rename column sources to later`);
    expect(await c.stats()).toMatchObject({ about: 4, sources: null });
    await db.execute(sql`alter table catalogue_loads rename column later to sources`);
    await loadCatalogue(db, fixturePapers);
  });
  it("finds papers with a discussion as soon as there is one", async () => {
    const c = postgresCatalog(db);
    await db.execute(sql`update papers set comment_count = 2 where id = '9003'`);
    expect([(await c.list({ sort: "new", discussed: true })).items.map((p) => p.id), await c.discussed({ sort: "new" }), await c.discussed({ sort: "new", study: ["rct"] })]).toEqual([["9003"], 1, 0]);
    await db.execute(sql`update papers set comment_count = 0 where id = '9003'`);
  });
} else it.skip("postgres (set TEST_DATABASE_URL to run)", () => {});
