import { readdirSync, readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { siteAddress } from "../src/lib/brand";
import { policy } from "../src/lib/csp";
import { acronym, excerpt, identifier, marks, respell, terms, vocabulary } from "../src/lib/find";
import { readBody } from "../src/lib/origin";
import { readFeed, searchOf } from "../src/lib/params";
import { memoryCatalog } from "../src/lib/catalog/memory";
import { toStart } from "../src/lib/suggest";
import proxy, { config } from "../src/proxy";
import { fixturePapers } from "./fixtures/papers";

const marked = (text: string, q: string) => marks(text, terms(q)).filter((m) => m.hit).map((m) => m.text);

describe("search words", () => {
  it("marks whole words, other forms of them, and the start of the last one", () => {
    expect(marked("Homœopathic treatment of childhood asthma", "homeopathy asth")).toEqual(["Homœopathic", "asthma"]);
    expect(marked("Randomised trials of the remedy", "randomized trial")).toEqual(["Randomised", "trials"]);
    expect(marked("The rate of healing", "rat healing")).toEqual(["healing"]); // "rat" is finished, so "rate" is another word
    expect(marked("of the and", "of the")).toEqual([]);
    expect(marks("Größe & <b>", terms("grosse")).map((m) => m.text).join("")).toBe("Größe & <b>");
  });
  it("cuts the part of an abstract that matches best", () => {
    const text = `${"Filler words here. ".repeat(30)}Then arnica was compared with placebo in surgery. ${"More filler. ".repeat(30)}`;
    const cut = excerpt(text, terms("arnica placebo"))!;
    expect(cut).toContain("arnica was compared with placebo");
    expect(cut.length).toBeLessThan(240);
    expect(cut).toMatch(/^\.\.\. .* \.\.\.$/);
    expect(excerpt(text, terms("belladonna"))).toBeNull();
  });
  it("knows a number from a word", () => {
    for (const [q, out] of [["PMC3183531", "pmc3183531"], ["https://pubmed.ncbi.nlm.nih.gov/21622302/", "21622302"], ["https://pmc.ncbi.nlm.nih.gov/articles/PMC12345/", "pmc12345"], ["https://dx.doi.org/10.1016/J.homp.2010.", "10.1016/j.homp.2010"], ["pmid: 21622302", "21622302"], ["j.homp.2010.11", "j.homp.2010.11"]]) expect(identifier(q), q).toBe(out);
    for (const q of ["arnica", "covid-19", "2010", "arnica 30C", "St. John's", "back pain"]) expect(identifier(q), q).toBeNull();
  });
  it("makes initials from a name", () => {
    expect(acronym("Central Council for Research in Homoeopathy")).toBe("ccrh");
    expect(acronym("National Center for Complementary and Integrative Health (NCCIH)")).toBe("nccih");
    expect(acronym("Charité")).toBe("");
  });
  it("suggests a spelling and keeps the other words as typed", () => {
    const known: [string, number][] = [["belladonna", 5], ["arnica", 20], ["asthma", 9], ["manchanda", 3]];
    expect(respell("Belladona in Asthma", known)).toBe("belladonna in Asthma");
    expect(respell("manchnada", known)).toBe("manchanda");
    // A word in one abstract alone may be a slip of its writer: known when plenty was found, unknown when not, and never offered.
    const words = vocabulary(["Asthma in children", "Asthma"], ["Migrane and asthma.", "Median time, median", "The median"]);
    expect(Object.fromEntries(words)).toMatchObject({ asthma: 3, migrane: 0, median: 2 });
    expect([respell("migrane", [...words, ["migraine", 4]]), respell("migrane", [...words, ["migraine", 4]], false), respell("migrand", words), respell("median", [...words, ["media", 90]])]).toEqual(["migraine", null, null, null]);
    expect(respell("arni", known)).toBeNull(); // the start of a word that is there
  });
});

describe("the search box", () => {
  it("offers the largest topics before anything is typed", async () => {
    const start = await toStart(memoryCatalog(fixturePapers)), sizes = start.topics.map((t) => Number(t.note));
    expect(start.topics.length).toBeGreaterThan(1);
    expect(sizes).toEqual([...sizes].sort((x, y) => y - x));
    expect([start.people, start.places, start.papers]).toEqual([[], [], []]);
  });
});

describe("requests", () => {
  it("refuses a null byte and gives every page its own nonce", async () => {
    expect((await proxy(new NextRequest("https://x.test/paper/a%00b"))).status).toBe(404);
    expect((await proxy(new NextRequest("https://x.test/search?q=a%00"))).status).toBe(404);
    const [a, b] = await Promise.all([1, 2].map(async () => (await proxy(new NextRequest("https://x.test/"))).headers.get("content-security-policy")!));
    expect(a).toMatch(/script-src 'self' 'nonce-[\w+/=]+' 'strict-dynamic'/);
    expect(a).not.toBe(b);
  });
  it("answers an address that cannot be read with 404, whatever it ends in, and guards every page", async () => {
    for (const path of ["/paper/%00.jpg", "/author/%00.png", "/u/%00.css", "/paper/%E0%A4%A", "/paper/%E0%A4%A.jpg", "/topic/%ff"]) expect((await proxy(new NextRequest(`https://x.test${path}`))).status, path).toBe(404);
    expect((await proxy(new NextRequest("https://x.test/search?q=100%"))).status).toBe(200);
    // Next anchors a matcher at both ends.
    const guarded = (path: string) => config.matcher.some((m) => new RegExp(`^${m}$`).test(path));
    for (const path of ["/", "/paper/x.jpg", "/author/x.png", "/u/x.css", "/paper/1/opengraph-image", "/feed.xml", "/api/suggest", "/_next/x"]) expect(guarded(path), path).toBe(true);
    for (const path of ["/_next/static/chunks/a.js", "/_next/image", "/pdfjs/cmaps/78-H.bcmap", "/logo-mark.svg", "/icon.svg"]) expect(guarded(path), path).toBe(false);
  });
  it("never allows inline scripts, plugins or framing by other sites", () => {
    const csp = policy("n");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    for (const x of ["object-src 'none'", "frame-ancestors 'self'", "base-uri 'none'", "form-action 'self'"]) expect(csp).toContain(x);
  });
  it("drops null bytes from a body", async () => {
    expect(await readBody(new Request("http://x", { method: "POST", body: JSON.stringify({ a: "x\u0000y", b: ["\u0000"] }) }))).toEqual({ a: "xy", b: [""] });
    expect(await readBody(new Request("http://x", { method: "POST", body: "{" }))).toBeNull();
  });
  it("gives a shared link its picture, the name of the site and the address from the site's setting", async () => {
    vi.resetModules(); vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://papers.test");
    const { BRAND } = await import("../src/lib/brand"), { shareTags } = await import("../src/lib/share-tags");
    expect(BRAND.url).toBe("https://papers.test"); // the layout hands it to Next, which puts it before every path
    expect(shareTags("/paper/1")).toMatchObject({ siteName: BRAND.name, url: "/paper/1", images: [{ url: "/opengraph-image", width: 1200, height: 630 }] });
    expect(shareTags("/paper/1", { url: "/paper/1/opengraph-image", alt: "x" }).images).toMatchObject([{ url: "/paper/1/opengraph-image", alt: "x" }]);
    vi.unstubAllEnvs();
  });
  it("sends people back only to an address of this site", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://papers.test");
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_BRANCH_URL", "branch.vercel.test");
    const { siteOrigin } = await import("../src/lib/origin");
    expect(["https://papers.test", "https://branch.vercel.test", "https://evil.test", "http://localhost:3000", "https://papers.test.evil.test", null].map(siteOrigin)).toEqual(["https://papers.test", "https://branch.vercel.test", "https://papers.test", "https://papers.test", "https://papers.test", "https://papers.test"]);
    vi.unstubAllEnvs();
  });
});

describe("a word from the address", () => {
  it("finds only what was put there, and never what every object knows", async () => {
    const { known, whyAccount } = await import("../src/lib/format");
    for (const word of ["constructor", "toString", "__proto__", "hasOwnProperty", "", undefined]) { expect(known({ reset: 1 }, word), String(word)).toBeUndefined(); expect(whyAccount(word ?? "")).toBeUndefined(); }
    expect(known({ reset: 1 }, "reset")).toBe(1);
  });
});

describe("drafts", () => {
  it("keeps one per box, finds unposted replies, and forgets them all on signing out", async () => {
    const kept = new Map<string, string>();
    vi.stubGlobal("sessionStorage", new Proxy({ getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) }, { ownKeys: () => [...kept.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }));
    const { drafts } = await import("../src/lib/drafts");
    drafts.set("1", undefined, { text: "Main", on: { anchor: "abstract" } }); drafts.set("1", "c-9", { text: "Reply", on: null }); drafts.set("12", "c-3", { text: "Elsewhere", on: null });
    expect(drafts.get("1")).toEqual({ text: "Main", on: { anchor: "abstract" } });
    expect(drafts.replies("1")).toEqual(["c-9"]);
    drafts.set("1", "c-9", { text: "  ", on: null });
    expect(drafts.replies("1")).toEqual([]);
    sessionStorage.setItem("other", "stays");
    drafts.clear();
    expect([...kept.keys()]).toEqual(["other"]);
    vi.unstubAllGlobals();
  });
});

describe("the address of the site", () => {
  it("may be given without https and with a last slash", () => {
    expect(["https://papers.test", "papers.test", " papers.test/ ", "http://localhost:3000", "localhost:3000", "www.papers.test"].map(siteAddress)).toEqual(["https://papers.test", "https://papers.test", "https://papers.test", "http://localhost:3000", "http://localhost:3000", "https://www.papers.test"]);
    expect([undefined, "", "  "].map(siteAddress)).toEqual([undefined, undefined, undefined]);
  });
  it("names the setting when it is something else", () => {
    for (const wrong of ["not a site", "https://", "ftp://papers.test", "papers.test/some/page", "https://me@papers.test"]) expect(() => siteAddress(wrong), wrong).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
});

describe("the address of an export", () => {
  it("keeps every value of a filter given more than once", () => {
    expect(readFeed(searchOf(new URLSearchParams("study=rct&study=systematic-review&topic=skin&q=a")), "new")).toMatchObject({ study: ["systematic-review", "rct"], topic: ["skin"], q: "a" });
  });
});

describe("the style sheet", () => {
  it("uses only the sizes of letters that the stylesheet names", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx") && !f.includes("share-image") && !f.includes("opengraph-image"));
    const odd = files.flatMap((f) => [...readFileSync(`src/${f}`, "utf8").matchAll(/text-\[[^\]]*\d(?:rem|px|em|vw)[^\]]*\]/g)].map((m) => `${f} ${m[0]}`));
    expect([files.length > 40, odd]).toEqual([true, []]);
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).not.toMatch(/text-\[[\d.]+rem\]/);
    expect([...css.matchAll(/--text-[a-z0-9]+: [\d.]+rem/g)].length).toBeLessThanOrEqual(8);
  });
  it("moves nothing for longer than a fifth of a second when something opens, and nothing at all for who asked for that", () => {
    const css = readFileSync("src/app/globals.css", "utf8"), times = [...css.matchAll(/animation: (?:rise|drop|fade|pop) (\d+)ms/g)].map((m) => Number(m[1]));
    expect(times.length).toBeGreaterThan(3); for (const t of times) expect(t >= 150 && t <= 200, `${t} ms`).toBe(true);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{ \*, ::before, ::after, ::backdrop \{ transition-duration: 0\.01ms !important; animation-duration: 0\.01ms !important/);
  });
  it("has no rule that makes the browser look at the whole page for every word of a PDF", () => {
    const css = readFileSync("src/app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    // Such a rule asks what is on the page and then styles something else on it: "html:has(.a) .b". On a phone it took ten seconds.
    const wide = css.split(/[{};]/).filter((s) => /(?:html|body|:root):has\((?:[^()]|\([^()]*\))*\)\s*[>+~]?\s*[^\s{,>+~]/.test(s.trim()));
    expect(wide).toEqual([]);
    expect("html:has(.reader-bar) :is(.a, .b) ").toMatch(/(?:html|body|:root):has\((?:[^()]|\([^()]*\))*\)\s*[>+~]?\s*[^\s{,>+~]/);
  });
});
