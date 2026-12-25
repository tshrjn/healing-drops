import { describe, expect, it } from "vitest";
import { localPath, param } from "../src/lib/format";
import { feedHref, narrows, NO_FILTERS, readFeed } from "../src/lib/params";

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
  it("ignores values it does not know", () => {
    expect(readFeed({ sort: "hot", study: "__proto__", topic: "x", from: "9999", page: "-1", outcome: ["mixed", "x"] }, "new")).toMatchObject({ sort: "new", study: undefined, topic: undefined, from: undefined, page: 1, outcome: "mixed" });
  });
});

it("sends people only to this site after sign-in", () => {
  expect(["/paper/1?x#y", "//evil.example", "/\\evil.example", "https://evil.example", "javascript:alert(1)", undefined].map(localPath)).toEqual(["/paper/1?x#y", "/", "/", "/", "/", "/"]);
  expect(["%E0%A4%A", "%00.jpg", "a%00", "%ff"].map(param)).toEqual(["", "", "", ""]);
  expect(param("caf%C3%A9")).toBe("café");
});
