import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "../src/db";
import type { Catalog, ListQuery } from "../src/lib/catalog/types";

// Stands in for the store of Next, which works only inside it: it keeps what was returned, and nothing that failed.
const store = vi.hoisted(() => new Map<string, unknown>());
vi.mock("next/cache", () => ({ unstable_cache: (run: () => Promise<unknown>, key: string[]) => async () => { const k = key.join("|"); if (!store.has(k)) store.set(k, JSON.parse(JSON.stringify(await run()))); return store.get(k); } }));
const { kept, keepList, steady } = await import("../src/lib/catalog");

const loads = { select: () => ({ from: () => ({ orderBy: () => ({ limit: async () => [{ id: 7 }] }) }) }) } as unknown as Db;
const asked: string[] = [];
const says = <T,>(name: string, found: (x: string) => T) => async (x: unknown) => { asked.push(name); return found(typeof x === "string" ? x : ((x as ListQuery).q ?? "")); };
const fake = {
  get: says("get", (id) => (id === "real" ? { id } : null)), author: says("author", (id) => (id === "real" ? { id } : null)), institution: says("institution", (id) => (id === "real" ? { id } : null)),
  list: says("list", (q) => ({ items: q === "nothing" ? [] : [{ id: "1" }], total: 1, last: 0 })), facets: says("facets", () => ({ pdf: 3 })),
  references: says("references", () => [{ id: "1" }]), authors: says("authors", () => ({ items: [{ id: "a" }], total: 1 })), institutions: says("institutions", () => ({ items: [], total: 0 })),
} as unknown as Catalog;
const missing = new Proxy(fake, { get: (t, k) => t[k as keyof Catalog] ?? (async () => null), ownKeys: () => Reflect.ownKeys(fake) });

describe("what the site keeps between visits", () => {
  let c: Catalog;
  const times = (n: string) => asked.filter((a) => a === n).length;
  beforeEach(() => { store.clear(); asked.length = 0; c = kept(missing, loads); });

  it("keeps a page that exists, and leaves nothing behind for one that does not", async () => {
    for (let i = 0; i < 3; i++) expect(await c.get("real")).toEqual({ id: "real" });
    expect([times("get"), store.size]).toEqual([1, 1]);
    for (let i = 0; i < 300; i++) { expect(await c.get(`junk${i}`)).toBeNull(); expect(await c.author(`junk${i}`)).toBeNull(); }
    for (let i = 0; i < 300; i++) { await c.list({ sort: "new", institution: `junk${i}` }); await c.facets({ sort: "new", author: `junk${i}` }); }
    expect(store.size).toBe(1);
  });
  it("keeps the lists that many people open, and not every mix of filters", () => {
    const keep = (q: Partial<ListQuery>) => keepList({ sort: "new", about: true, page: 2, ...q });
    for (const q of [{}, { topic: ["skin"] }, { topic: ["skin"], study: ["rct" as const] }, { institution: "x" }, { pdf: true, sort: "cited" as const }]) expect(keep(q), JSON.stringify(q)).toBe("load");
    for (const q of [{ from: 1900 }, { to: 1999 }, { topic: ["a", "b", "c"] }, { topic: ["a"], pdf: true, fullText: true }, { institution: "x", topic: ["skin"] }, { sort: "starred" as const }, { sort: "trending" as const }, { sort: "discussed" as const }, { discussed: true }, { journal: "x", company: "yes" as const, with: "y" }]) expect(keep(q), JSON.stringify(q)).toBe("no");
    expect(keep({ q: "asthma", topic: ["a", "b", "c"] })).toBe("minute");
  });
  it("keeps the file of a list when it keeps the list, and never that of a search or of someone's library", async () => {
    const file = (q: Partial<ListQuery>) => c.references({ sort: "new", about: true, pageSize: 500, ...q });
    for (let i = 0; i < 3; i++) expect(await file({ topic: ["skin"] })).toEqual([{ id: "1" }]);
    expect(times("references")).toBe(1);
    for (const q of [{ q: "asthma" }, { from: 1999 }, { sort: "starred" as const }, { author: "junk" }]) { asked.length = 0; await file(q); await file(q); expect(times("references"), JSON.stringify(q)).toBe(2); }
    asked.length = 0; await c.references(["1"]); await c.references(["1"]);
    expect(times("references")).toBe(2);
  });
  it("asks for the words of the catalogue once in this server, and again after a failure", async () => {
    let ok = false; const d = kept(new Proxy(missing, { get: (t, k) => (k === "vocabulary" ? async () => { asked.push("vocabulary"); if (!ok) throw Error("down"); return [["asthma", 2]]; } : t[k as keyof Catalog]) }), loads);
    await expect(d.vocabulary()).rejects.toThrow("down"); ok = true;
    for (let i = 0; i < 3; i++) expect(await d.vocabulary()).toEqual([["asthma", 2]]);
    expect(times("vocabulary")).toBe(2);
  });
  it("holds a search for a minute, and only the last 200", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const ask = (q: string) => c.list({ sort: "relevance", q });
    await Promise.all([ask("asthma"), ask("asthma")]); await ask("asthma");
    expect([times("list"), store.size]).toEqual([1, 0]);
    vi.advanceTimersByTime(61_000);
    await ask("asthma");
    expect(times("list")).toBe(2);
    for (let i = 0; i < 200; i++) await ask(`word ${i}`);
    await ask("asthma");
    expect(times("list")).toBe(203);
    vi.useRealTimers();
  });
});

describe("the papers when the database is away", () => {
  const from = (what: string, fail?: unknown) => new Proxy({} as Catalog, { get: () => async () => { if (fail) throw fail; return what; }, ownKeys: () => ["get", "list"], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
  it("come from the file, also when it goes away while it is being asked", async () => {
    const c = (up: boolean, fail?: unknown) => steady(from("database", fail), () => from("file"), async () => up);
    expect([await c(true).get("1"), await c(false).get("1"), await c(true, { cause: { code: "ECONNREFUSED" } }).list({ sort: "new" })]).toEqual(["database", "file", "file"]);
    // A mistake of ours is not an outage, and is not hidden behind old data.
    await expect(c(true, new Error("no such column")).get("1")).rejects.toThrow("no such column");
  });
  it("are not read from the file while the database answers", async () => {
    const file = vi.fn(() => from("file"));
    await steady(from("database"), file, async () => true).get("1");
    expect(file).not.toHaveBeenCalled();
  });
});
