import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { connect } from "../src/db";
import { memoryCatalog } from "../src/lib/catalog/memory";
import { postgresCatalog } from "../src/lib/catalog/postgres";
import type { Catalog } from "../src/lib/catalog/types";
import { loadCatalogue } from "../src/lib/load";
import { fixturePapers } from "./fixtures/papers";

const url = process.env.TEST_DATABASE_URL;
if (url && !/test/.test(new URL(url).pathname)) throw new Error("TEST_DATABASE_URL must name a test database. It is wiped.");

function contract(name: string, make: () => Promise<Catalog>) {
  describe(name, () => {
    let c: Catalog;
    beforeAll(async () => { c = await make(); });
    const ids = async (q: Parameters<Catalog["list"]>[0]) => (await c.list(q)).items.map((p) => p.id);

    it("sorts by date and by citations", async () => {
      expect(await ids({ sort: "new" })).toEqual(["9001", "9002", "9003", "9005", "9004"]);
      expect((await ids({ sort: "cited" })).slice(0, 3)).toEqual(["9004", "9002", "9001"]);
    });
    it("filters", async () => {
      expect(await ids({ sort: "new", topic: "skin" })).toEqual(["9003", "9005", "9004"]);
      expect(await ids({ sort: "new", study: "rct" })).toEqual(["9001"]);
      expect(await ids({ sort: "new", from: 2024 })).toEqual(["9001", "9002"]);
      expect(await ids({ sort: "new", from: 2010, to: 2022 })).toEqual(["9005", "9004"]);
      expect(await ids({ sort: "new", openAccess: true })).toEqual(["9001"]);
      expect(await ids({ sort: "new", institution: "beta-hospital" })).toEqual(["9001", "9003", "9004"]);
      expect(await ids({ sort: "starred" })).toEqual([]);
      expect(await ids({ sort: "trending" })).toEqual([]);
      expect(await ids({ sort: "new", outcome: "no-difference" })).toEqual(["9002"]);
    });
    it("can leave out papers that only mention homeopathy, whatever they found", async () => {
      expect(await ids({ sort: "new", about: true })).toEqual(["9001", "9005", "9004"]); // title, keyword, subject heading
      expect(await ids({ sort: "cited", about: true })).toEqual(["9004", "9001", "9005"]);
      expect(await c.stats()).toMatchObject({ papers: 3, mentions: 2, outcomes: {} });
      expect(await c.stats(true)).toMatchObject({ papers: 5, mentions: 2, outcomes: { "no-difference": 1 } });
    });
    it("pages", async () => {
      const r = await c.list({ sort: "new", page: 2, pageSize: 2 });
      expect([r.total, r.items.map((p) => p.id)]).toEqual([5, ["9003", "9005"]]);
    });
    it("searches titles, people and either spelling of homeopathy", async () => {
      expect(await ids({ sort: "relevance", q: "homeopathy asthma" })).toEqual(["9001"]);
      expect(await ids({ sort: "relevance", q: "homoeopathy" })).toEqual(["9001"]);
      expect((await ids({ sort: "relevance", q: "muster" }))).toEqual(["9003"]);
      expect(await ids({ sort: "relevance", q: "nothingmatches" })).toEqual([]);
      for (const q of ["'", "a & | !", "((", "%", "\\", ":*"]) await expect(c.list({ sort: "relevance", q })).resolves.toBeDefined();
    });
    it("joins one person's records only when the institution also matches", async () => {
      expect((await c.author("0000-0000-0000-0001"))?.paperCount).toBe(2); // 9001 and 9002, same university
      expect((await c.author("ana-exemplo-9004"))?.paperCount).toBe(1); // 9004, a different institution
    });
    it("finds people and places, treating % as text", async () => {
      expect((await c.institutions({ q: "beta", limit: 5 })).map((i) => [i.name, i.country, i.paperCount])).toEqual([["Beta Hospital", "India", 3]]);
      expect(await c.authors({ q: "%", limit: 5 })).toEqual([]);
      expect((await c.authors({ institution: "beta-hospital", limit: 9 })).map((a) => a.name).sort()).toEqual(["Ana Exemplo", "Bo Sample", "Cy Muster"]);
    });
    it("relates papers by topic and author, never to themselves", async () => {
      const r = (await c.related((await c.get("9001"))!, 5)).map((p) => p.id);
      expect(r[0]).toBe("9002");
      expect(r).not.toContain("9001");
    });
    it("counts", async () => {
      expect((await c.ids()).map((p) => p.id)).toEqual((await c.list({ sort: "new" })).items.map((p) => p.id));
      const s = await c.stats(true);
      expect(s).toMatchObject({ papers: 5, institutions: 2, newest: "2025-01-10" });
      expect(s.topics.skin).toBe(3);
    });
    it("returns null for unknown ids", async () => {
      expect([await c.get("x"), await c.author("x"), await c.institution("x")]).toEqual([null, null, null]);
    });
  });
}

contract("seed file", async () => memoryCatalog(fixturePapers));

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
    expect(await loadCatalogue(db, fixturePapers)).toEqual({ added: 0, total: 5 });
    expect((await postgresCatalog(db).get("9001"))?.stars).toBe(7);
    await db.execute(sql`update papers set star_count = 0 where id = '9001'`);
  });
} else it.skip("postgres (set TEST_DATABASE_URL to run)", () => {});
