import { prerender } from "react-dom/static";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Paper } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

vi.mock("../src/auth/session", () => ({ sessionUser: async () => null }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()), usePathname: () => "/", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {}, refresh() {}, replace() {} }),
}));
const people = Array.from({ length: 13 }, (_, i) => ({ id: `fixture-${i}`, name: `Fixture Person ${i}`, orcid: null, institutionIds: [`place-${i % 2}`] }));
const places = [0, 1].map((i) => ({ id: `place-${i}`, name: `Fixture Place ${i}`, country: "India" }));
/** Every optional part of the page switched on, so nothing goes unrendered. */
const full: Paper = {
  ...fixturePapers[1], id: "9100", pmid: "9100", authors: people, institutions: places, isRetracted: true, isPreprint: true, license: "CC BY", pdfUrl: "https://example.org/x.pdf", fullTextUrl: "https://example.org/x",
  abstract: [{ label: "Aim", text: "Invented." }, { label: "Results", text: "Invented." }], funding: "Invented.", conflicts: "Invented.", figure: { url: "https://example.org/x.png", caption: "Invented.", license: "CC BY", attribution: "Invented" },
};
vi.mock("../src/lib/catalog", async (original) => {
  const { memoryCatalog } = await import("../src/lib/catalog/memory");
  return { ...(await original<object>()), catalog: memoryCatalog([full, ...fixturePapers]) };
});

const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
/** Opening any of these ends an open paragraph, whatever the source says. */
const ENDS_P = /^(address|article|aside|blockquote|details|dialog|dd|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|menu|nav|ol|p|pre|search|section|summary|table|ul)$/;
/** Elements that may not contain another of their own kind. */
const NOT_IN_ITSELF = /^(a|button|form|label|option)$/;

/** Places where a browser would build a different page from the one React rendered. React then throws error 418. */
export function misnested(html: string): string[] {
  const open: string[] = [], bad: string[] = [];
  for (const [, end, name, attrs] of html.replace(/<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|[^">])*)>/g)) {
    if (end) { if (open.pop() !== name) bad.push(`</${name}> closes something else`); continue; }
    if ((ENDS_P.test(name) && open.includes("p")) || (NOT_IN_ITSELF.test(name) && open.includes(name))) bad.push(`<${name}> in ${open.slice(-4).join(" > ")}`);
    if (!VOID.test(name) && !attrs.endsWith("/")) open.push(name);
  }
  return bad;
}

async function html(node: React.ReactNode) {
  const errors: unknown[] = [];
  const { prelude } = await prerender(node, { onError: (e) => { errors.push(e); } });
  const text = (await new Response(prelude).text()).replaceAll("<!-- -->", ""); // React marks where two pieces of text meet
  expect(errors).toEqual([]);
  return text;
}

describe("page markup", () => {
  it("the check itself finds the mistakes it is for", () => {
    expect(misnested("<div><p>a<span>b</span><br/></p><ul><li><p>c</p></li></ul></div>")).toEqual([]);
    expect(misnested("<p>a<details><summary>b</summary></details></p>")).toHaveLength(2);
    expect(misnested('<a href="a>b"><span><a>c</a></span></a>')).toEqual(["<a> in a > span"]);
  });
  const search = (s: Record<string, string> = {}) => ({ searchParams: Promise.resolve(s) }), params = (id: string) => ({ params: Promise.resolve({ id }) });
  it.each<[string, () => Promise<React.ReactNode>, RegExp]>([
    ["a paper with 13 authors", async () => (await import("../src/app/paper/[id]/page")).default(params("9100")), /and 3 more/],
    ["a paper with little known about it", async () => (await import("../src/app/paper/[id]/page")).default(params("9005")), /warts/],
    ["the feed", async () => (await import("../src/app/page")).default(search({ mentions: "1" })), /Fixture Person 0/],
    ["search", async () => (await import("../src/app/search/page")).default(search({ q: "fixture" })), /Fixture Place/],
    ["an author", async () => (await import("../src/app/author/[id]/page")).default({ ...params("0000-0000-0000-0001"), ...search() }), /Ana Exemplo/],
    ["an institution", async () => (await import("../src/app/institution/[id]/page")).default({ ...params("beta-hospital"), ...search() }), /Beta Hospital/],
    ["a topic", async () => (await import("../src/app/topic/[id]/page")).default({ ...params("skin"), ...search() }), /Skin/],
    ["explore", async () => (await import("../src/app/explore/page")).default(), /Institutions/],
    ["the library, signed out", async () => (await import("../src/app/library/page")).default(search() as never), /library/i],
    ["about", async () => (await import("../src/app/about/page")).default(), /study type/i],
  ])("%s has nothing a browser would move", async (_, page, shows) => {
    const text = await html(await page());
    expect(text).toMatch(shows);
    expect(misnested(text)).toEqual([]);
  });
});
