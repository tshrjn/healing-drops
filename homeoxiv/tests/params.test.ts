import { describe, expect, it } from "vitest";
import { filtersIn } from "../src/lib/filters";
import { localPath, param } from "../src/lib/format";
import { exportHref, feedHref, filtersOn, narrows, NO_FILTERS, pageHref, readFeed, readLibrary, readPeople, readPlaces } from "../src/lib/params";

describe("a new search", () => {
  it("keeps the filters of the list, and neither its order, its page nor its words", () => {
    expect(filtersIn(new URLSearchParams("q=old&sort=cited&page=3&study=rct,case-report&from=2020&oa=1&other=x"))).toBe("study=rct,case-report&from=2020&oa=1");
    expect(filtersIn(new URLSearchParams("study=rct&study=case-report&topic="))).toBe("study=rct,case-report");
    expect(filtersIn(new URLSearchParams("q=a&sort=new"))).toBe("");
    // As the page itself writes them
    const s = readFeed({ q: "x", study: "rct", topic: "skin", institution: "a b", mentions: "1", sort: "cited" }, "relevance"), href = feedHref("/search", s, { sort: "relevance" }, "relevance");
    expect(`/search?q=x&${filtersIn(new URLSearchParams(feedHref("/search", s, {}, "relevance").split("?")[1]))}`).toBe(href);
  });
});

describe("feed address", () => {
  it("survives a round trip and drops defaults", () => {
    const s = readFeed({ q: " asthma ", study: "rct", outcome: "no-difference", from: "2020", to: "2010", oa: "1", page: "3" }, "relevance");
    expect(s).toMatchObject({ q: "asthma", from: 2010, to: 2020, page: 3, sort: "relevance" });
    const href = feedHref("/search", s, {}, "relevance");
    expect(href).toBe("/search?q=asthma&study=rct&outcome=no-difference&from=2010&to=2020&oa=1");
    expect(feedHref("/search", s, { page: 3 }, "relevance")).toContain("page=3");
  });
  it("leaves out passing mentions where people browse and search", () => {
    const at = (s: Record<string, string>) => readFeed(s, "new");
    expect([at({}), at({ sort: "cited" }), at({ topic: "skin" }), at({ q: "x" }), readFeed({ q: "x" }, "relevance")].map((s) => narrows(s))).toEqual([true, true, true, true, true]);
    expect([at({ sort: "trending" }), at({ sort: "starred" }), at({ sort: "following" })].map((s) => narrows(s))).toEqual([false, false, false]);
    expect(narrows(at({}), { author: "a" })).toBe(false);
    expect(feedHref("/", at({ mentions: "1", study: "rct" }), {}, "new")).toBe("/?study=rct&mentions=1");
  });
  it("takes several topics and study types, from one value or from many", () => {
    const s = readFeed({ study: "rct,systematic-review,rct,nonsense", topic: ["skin", "sleep-nothing", "skin"], pdf: "1", discussed: "1" }, "new");
    expect(s).toMatchObject({ study: ["systematic-review", "rct"], topic: ["skin"], pdf: true, discussed: true });
    expect(feedHref("/", s, {}, "new")).toBe("/?topic=skin&study=systematic-review,rct&pdf=1&discussed=1");
    expect(readFeed(Object.fromEntries(new URLSearchParams(feedHref("/", s, {}, "new").slice(2))), "new")).toEqual(s);
    expect(feedHref("/", s, NO_FILTERS, "new")).toBe("/");
  });
  it("keeps the filters for figures and full papers, counts what is on, and clears it all", () => {
    const s = readFeed({ q: "x", study: "rct,case-report", institution: "a", from: "2020", figures: "1", full: "1", mentions: "1" }, "relevance");
    expect(feedHref("/search", s, {}, "relevance")).toBe("/search?q=x&study=rct,case-report&institution=a&from=2020&figures=1&full=1&mentions=1");
    expect(filtersOn(s)).toBe(6); // passing mentions add papers, so they are not a filter
    const none = readFeed({}, "new");
    expect([filtersOn(none), feedHref("/search", s, NO_FILTERS, "relevance")]).toEqual([0, "/search?q=x"]);
  });
  it("keeps the journal, the remedy company, and whose joint papers are listed, and carries only the first two to a new search", () => {
    const s = readFeed({ journal: " Second Journal ", company: "yes", with: "bo-sample", partner: "beta-hospital", by: "ana" }, "new"), href = feedHref("/author/ana", s, {}, "new");
    expect(s).toMatchObject({ journal: "Second Journal", company: "yes", with: "bo-sample", partner: "beta-hospital", by: "ana" });
    expect(readFeed(Object.fromEntries(new URL(href, "https://x.example").searchParams), "new")).toEqual(s);
    expect([filtersOn(s), feedHref("/author/ana", s, NO_FILTERS, "new"), filtersIn(new URL(href, "https://x.example").searchParams)]).toEqual([5, "/author/ana", expect.stringMatching(/^journal=Second(\+|%20)Journal&company=yes$/)]);
    expect(new URL(exportHref(s, "bib", { author: "ana" }), "https://x.example").searchParams.get("with")).toBe("bo-sample");
    expect([readFeed({ company: "maybe" }, "new").company, readFeed({ journal: "x".repeat(900) }, "new").journal!.length, readFeed({ sort: "discussed" }, "new").sort]).toEqual([undefined, 200, "discussed"]);
  });
  it("orders people and institutions by citations only when asked", () => {
    expect([readPeople({}).sort, readPeople({ sort: "cited" }).sort, readPlaces({ sort: "cited" }).sort, readPlaces({ sort: "recent" }).sort]).toEqual(["papers", "cited", "cited", "papers"]);
  });
  it("gives the file of a list the list's own filters", () => {
    const at = (s: Record<string, string>) => readFeed(s, "new"), q = (href: string) => Object.fromEntries(new URL(href, "https://x.example").searchParams);
    expect(q(exportHref(at({ study: "rct", from: "2020", page: "4", sort: "cited" }), "bib"))).toEqual({ sort: "cited", study: "rct", from: "2020", as: "bib" });
    expect(q(exportHref(at({}), "ris", { author: "ana" }))).toEqual({ mentions: "1", author: "ana", as: "ris" }); // a person's page leaves nothing out
    expect(q(exportHref(at({ q: "x" }), "ris", { topic: ["skin"] }))).toEqual({ q: "x", topic: "skin", as: "ris" });
  });
  it("ignores values it does not know", () => {
    expect(readFeed({ sort: "hot", study: "__proto__", topic: "x", from: "9999", page: "-1", outcome: ["mixed", "x"] }, "new")).toMatchObject({ sort: "new", study: undefined, topic: undefined, from: undefined, page: 1, outcome: "mixed" });
  });
});

it("sends people only to this site after sign-in", () => {
  expect(["/paper/1?x#y", "//evil.example", "/\\evil.example", "https://evil.example", "javascript:alert(1)", undefined].map(localPath)).toEqual(["/paper/1?x#y", "/", "/", "/", "/", "/"]);
  expect(["%E0%A4%A", "%00.jpg", "a%00", "%ff"].map(param)).toEqual(["", "", "", ""]);
  expect(param("caf%C3%A9")).toBe("café");
});

it("reads the search and the order of the library, and writes only what is not usual", () => {
  expect([readLibrary({}), readLibrary({ q: " arnica ", sort: "title", page: "2" }), readLibrary({ sort: "drop table" }).sort]).toEqual([{ q: undefined, sort: "starred", page: 1 }, { q: "arnica", sort: "title", page: 2 }, "starred"]);
  expect([pageHref("/library", readLibrary({})), pageHref("/library", readLibrary({ q: "a b", sort: "cited", page: "3" })), pageHref("/people", { ...readPeople({ institution: "x" }), page: 2 })]).toEqual(["/library", "/library?q=a+b&sort=cited&page=3", "/people?institution=x&page=2"]);
});
