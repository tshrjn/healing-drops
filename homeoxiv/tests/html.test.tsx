import { prerender } from "react-dom/static";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { passages, type Anchor } from "../src/lib/quotes";
import type { Paper } from "../src/lib/types";
import { fixturePapers } from "./fixtures/papers";

vi.mock("../src/auth/session", () => ({ sessionUser: async () => null }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()), usePathname: () => "/", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {}, refresh() {}, replace() {} }),
}));
const people = Array.from({ length: 13 }, (_, i) => ({ id: `fixture-${i}`, name: `Fixture Person ${i}`, orcid: null, institutionIds: [`place-${i % 2}`] }));
const places = [0, 1].map((i) => ({ id: `place-${i}`, name: `Fixture Place ${i}`, country: "India" }));
const gone: Paper = { ...fixturePapers[1], id: "9101", pmid: "9101", isRetracted: true, title: "Withdrawn fixture" };
const SAID = `${"One author has invented interests. ".repeat(20)}A maker of remedies paid.`;
/** Every optional part of the page switched on, so nothing goes unrendered. */
const full: Paper = {
  ...fixturePapers[1], id: "9100", pmid: "9100", authors: people, institutions: places, isPreprint: true, license: "CC BY", pdfUrl: "https://example.org/x.pdf", fullTextUrl: "https://example.org/x",
  abstract: [{ label: "Aim", text: "Invented." }, { label: "Results", text: "Invented." }], funding: "Invented.", conflicts: SAID, figure: { url: "https://example.org/x.png", caption: "Flow diagram of invented people.", license: "CC BY", attribution: "Invented" },
};
const again: Paper = { ...fixturePapers[0], id: "9102", pmid: "9102", title: "Second report fixture", retractedTrial: { number: "NCT09999991", report: "9101" } };
const doubted: Paper = { ...fixturePapers[1], id: "9103", pmid: "9103", title: "Doubted fixture", aboutHomeopathy: true, studyType: "rct", summary: { ...fixturePapers[1].summary!, tldr: "FIXTURE: an invented trial.", studyDesign: "Trial", check: { ...fixturePapers[1].summary!.check!, notes: ["Result label: The authors do not say so.", "Findings: One detail is missing."] } } };
vi.mock("../src/lib/catalog", async (original) => {
  const { memoryCatalog } = await import("../src/lib/catalog/memory");
  return { ...(await original<object>()), catalog: memoryCatalog([full, gone, again, doubted, ...fixturePapers]) };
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
    ["a retracted paper", async () => (await import("../src/app/paper/[id]/page")).default(params("9101")), /This paper has been retracted/],
    ["a paper with little known about it", async () => (await import("../src/app/paper/[id]/page")).default(params("9005")), /warts/],
    ["the feed", async () => (await import("../src/app/(home)/page")).default(search({ mentions: "1" })), /Fixture Person 0/],
    ["search", async () => (await import("../src/app/search/page")).default(search({ q: "fixture", mentions: "1" })), /Fixture Place/],
    ["search that finds only passing mentions", async () => (await import("../src/app/search/page")).default(search({ q: "survey" })), /papers that only mention homeopathy do\./],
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

  /** The text a reader could select in each part marked with this anchor. */
  const anchored = (page: string, anchor: Anchor) => page.split(`data-anchor="${anchor}"`).slice(1).map((part) => {
    let depth = 1, text = "", at = part.indexOf(">") + 1;
    for (const m of part.slice(at).matchAll(/([^<]*)<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|[^">])*)>/g)) {
      text += m[1];
      if (!VOID.test(m[3]) && !m[4].endsWith("/")) depth += m[2] ? -1 : 1;
      if (!depth) break;
    }
    return text.replaceAll("&#x27;", "'").replaceAll("&amp;", "&").replace(/\s+/g, "");
  });
  const paperPage = async (id: string) => html(await (await import("../src/app/paper/[id]/page")).default(params(id)));

  it("shows exactly the passages that quotes are checked against", async () => {
    const { withheld } = await import("../src/lib/store");
    for (const p of [full, gone, ...fixturePapers]) {
      const page = await paperPage(p.id);
      for (const a of ["abstract", "summary", "figure"] as const) {
        const held = passages(withheld(p), a).map((t) => t.replace(/\s+/g, "")).filter(Boolean), shown = anchored(page, a);
        expect(shown.length, `${p.id} ${a}`).toBe(held.length);
        held.forEach((t, i) => expect(shown[i]).toContain(t)); // a figure's credit line follows its caption
      }
    }
  });

  it("labels AI text, and repeats nothing from a retracted paper but its record", async () => {
    const feed = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" })));
    expect(feed).toMatch(/>AI summary<\/span>FIXTURE/);
    expect(feed).toMatch(/>From the abstract<\/span>Invented abstract/);
    const card = feed.split("<article").find((a) => a.includes("Withdrawn fixture"))!;
    expect(card).not.toMatch(/FIXTURE|Invented|AI summary/);
    expect(await paperPage("9101")).not.toMatch(/FIXTURE|Main result|40 participants|>40 </);
    expect(await paperPage("9100")).toContain("FIXTURE");
  });

  it("says who publishes the site and that it is not medical advice, on every page that shows research", async () => {
    for (const page of [(await import("../src/app/paper/[id]/page")).default(params("9100")), (await import("../src/app/paper/[id]/page")).default(params("9101")), (await import("../src/app/paper/[id]/pdf/page")).default({ ...params("9100"), ...search() }),
      (await import("../src/app/author/[id]/page")).default({ ...params("0000-0000-0000-0001"), ...search() }), (await import("../src/app/institution/[id]/page")).default({ ...params("beta-hospital"), ...search() }),
      (await import("../src/app/people/page")).default(search()), (await import("../src/app/institutions/page")).default(search()), (await import("../src/app/explore/page")).default(),
      (await import("../src/app/(home)/page")).default(search()), (await import("../src/app/search/page")).default(search({ q: "fixture" })), (await import("../src/app/topic/[id]/page")).default({ ...params("skin"), ...search() })])
      expect(await html(await page)).toMatch(/Not medical advice\.<\/strong> This site is published by Dr Sheetal Jain(&#x27;|')s homeopathy clinic\./);
  });

  it("keeps a retracted paper from being read, starred or cited as a sound one", async () => {
    const page = await paperPage("9101"), { generateMetadata } = await import("../src/app/paper/[id]/page");
    expect(page).toMatch(/<details><summary[^>]*>Show the abstract of this retracted paper<\/summary>/);
    expect(page).not.toMatch(/btn-main|data-star|Read PDF/);
    expect(page).toMatch(/<dialog.*This paper has been retracted\.<\/strong> Do not cite it as evidence/s);
    expect((await generateMetadata(params("9101"))).other).toMatchObject({ citation_title: "[Retracted] Withdrawn fixture" });
    await expect((async () => (await import("../src/app/paper/[id]/pdf/page")).default({ ...params("9101"), ...search() }))()).rejects.toThrow();
    const sound = await paperPage("9100");
    expect([/btn-main/, /data-star/].every((re) => re.test(sound))).toBe(true);
    expect(sound).not.toMatch(/Do not cite it as evidence/);
  });

  it("points from a paper to the retracted report of its trial", async () => {
    const page = await paperPage("9102");
    expect(page).toMatch(/Another report of this trial was retracted\.<\/strong>.*NCT09999991.*href="\/paper\/9101"/s);
    expect(page).toMatch(/<dialog.*Another report of this trial was retracted\.<\/strong> If you cite this paper, say so/s);
  });

  it("shows what the check left open, and then does not call the summary checked", async () => {
    const page = await paperPage("9103"), sound = await paperPage("9100");
    expect(page).toMatch(/2 open points in this summary<\/h3>.*Result label: <\/strong>The authors do not say so\..*Findings: <\/strong>One detail is missing\./s);
    expect(page).toMatch(/Main result<\/dt>.*Not labelled/s);
    expect(page).toContain("A second AI model compared it with the abstract and left 2 points open, shown above.");
    expect(page).not.toContain("checked against the abstract by a second AI model");
    expect(sound).toContain("AI-generated, checked against the abstract by a second AI model.");
    expect(sound).not.toMatch(/open points? in this summary/);
  });

  it("puts the headings of a paper in order", async () => {
    const levels = [...(await paperPage("9100")).matchAll(/<h([1-6])/g)].map((m) => Number(m[1]));
    levels.forEach((n, i) => expect(n - (levels[i - 1] ?? 0), levels.join()).toBeLessThanOrEqual(1));
  });

  it("shows funding and conflicts beside the summary", async () => {
    const page = await paperPage("9100"), block = page.slice(page.indexOf('id="summary-title"'), page.indexOf('id="abstract-title"'));
    expect(block).toMatch(/Funding<\/dt>.*Conflicts of interest, as declared<\/dt>/s);
    expect(block).toContain(SAID); // whole. A phone cuts it to three lines, with a button for the rest
    expect(block).not.toContain("<details");
  });

  it("gives the findings, the limits and who paid before the question and the methods", async () => {
    const page = await paperPage("9100"), block = page.slice(page.indexOf('id="summary-title"'), page.indexOf('id="abstract-title"'));
    const at = [">Findings<", ">Limits<", ">Funding<", ">Conflicts of interest, as declared<", ">Question<", ">Methods<"].map((x) => block.indexOf(x));
    expect(at.every((n, i) => n > (at[i - 1] ?? 0)), at.join()).toBe(true);
  });

  it("prints \"Not medical advice\" in red once on a page", async () => {
    for (const id of ["9100", "9101", "9103"]) expect((await paperPage(id)).match(/<strong class="[^"]*text-warn[^"]*">Not medical advice/g)).toHaveLength(1);
  });

  it("gives every card a picture: a figure with a licence, or a drawing that says it is one", async () => {
    const feed = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" }))), cards = feed.split("<article").slice(1);
    expect(cards.length).toBeGreaterThan(5);
    for (const c of cards) expect(c).toMatch(/class="[^"]*\btile\b|<img /);
    expect(cards.find((c) => c.includes('href="/paper/9100"'))).toContain("<img ");
  });

  it("counts the retracted papers of an author and an institution, and says nothing when there are none", async () => {
    const author = async (id: string) => html(await (await import("../src/app/author/[id]/page")).default({ ...params(id), ...search() })), place = async (id: string) => html(await (await import("../src/app/institution/[id]/page")).default({ ...params(id), ...search() }));
    const head = (page: string) => page.slice(page.indexOf("<header"), page.indexOf("</header>"));
    expect(head(await author("0000-0000-0000-0001"))).toMatch(/papers<!-- --> here, <strong[^>]*>1 retracted<\/strong>|papers here, <strong[^>]*>1 retracted<\/strong>/);
    expect(head(await place("alpha-university"))).toContain("1 retracted");
    expect(head(await place("beta-hospital"))).not.toContain("retracted");
  });

  it("offers trials to read where readers have starred nothing yet, and no filters that filter nothing", async () => {
    const page = await html(await (await import("../src/app/(home)/page")).default(search({ sort: "starred" })));
    expect(page).toMatch(/The newest trials.*<article/s);
    expect(page).not.toContain('name="from"');
  });

  it("lists institutions and authors with two papers in the sitemap, and not those with one", async () => {
    const urls = (await (await import("../src/app/sitemap")).default()).map((x) => new URL(x.url).pathname);
    expect(urls).toEqual(expect.arrayContaining(["/paper/9100", "/institution/beta-hospital", "/author/0000-0000-0000-0001"]));
    expect(urls).not.toContain("/institution/central-council-for-research-in-homeopathy");
  });
});
