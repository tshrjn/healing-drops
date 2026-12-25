import { prerender } from "react-dom/static";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { passages, type Anchor } from "../src/lib/quotes";
import type { Follows } from "../src/lib/catalog/types";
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
  moreFigures: [{ url: "https://example.org/bars.png", caption: "Invented scores by week.", license: "CC BY", attribution: "Invented" }],
};
const again: Paper = { ...fixturePapers[0], id: "9102", pmid: "9102", title: "Second report fixture", retractedTrial: { number: "NCT09999991", report: "9101" } };
const doubted: Paper = { ...fixturePapers[1], id: "9103", pmid: "9103", title: "Doubted fixture", aboutHomeopathy: true, studyType: "rct", summary: { ...fixturePapers[1].summary!, tldr: "FIXTURE: an invented trial.", studyDesign: "Trial", check: { ...fixturePapers[1].summary!.check!, notes: ["Result label: The authors do not say so.", "Findings: One detail is missing."] } } };
vi.mock("../src/lib/catalog", async (original) => {
  const { memoryCatalog } = await import("../src/lib/catalog/memory");
  return { ...(await original<object>()), catalog: memoryCatalog([full, gone, again, doubted, ...fixturePapers]) };
});

const LISTED = [{ text: "Invented A. A withdrawn fixture. 1999.", pmid: "9101", here: "9101" }, { text: "Invented B <b>. Elsewhere. 1998.", doi: "10.9999/else" }, { text: "Invented C. In no index. 1890." }];
vi.mock("../src/lib/references", () => ({ referencesOf: (id: string) => (id === "9100" ? LISTED : []), citedHereBy: (id: string) => (id === "9100" ? ["9102"] : []), citingOf: (id: string) => (id === "9100" ? { by: 1, references: 3 } : { by: 0, references: 0 }), listsHeld: () => 2 }));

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
    ["a paper with 13 authors", async () => (await import("../src/app/paper/[id]/(paper)/page")).default(params("9100")), /and 3 more/],
    ["a retracted paper", async () => (await import("../src/app/paper/[id]/(paper)/page")).default(params("9101")), /This paper has been retracted/],
    ["a paper with little known about it", async () => (await import("../src/app/paper/[id]/(paper)/page")).default(params("9005")), /warts/],
    ["the feed", async () => (await import("../src/app/(home)/page")).default(search({ mentions: "1" })), /Fixture Person 0/],
    ["search", async () => (await import("../src/app/search/page")).default(search({ q: "fixture", mentions: "1" })), /role="combobox"/],
    ["search that finds only passing mentions", async () => (await import("../src/app/search/page")).default(search({ q: "survey" })), /papers that only mention homeopathy do\./],
    ["an author", async () => (await import("../src/app/author/[id]/page")).default({ ...params("0000-0000-0000-0001"), ...search() }), /Ana Exemplo/],
    ["an institution", async () => (await import("../src/app/institution/[id]/page")).default({ ...params("beta-hospital"), ...search() }), /Beta Hospital/],
    ["a topic", async () => (await import("../src/app/topic/[id]/page")).default({ ...params("skin"), ...search() }), /Skin/],
    ["explore", async () => (await import("../src/app/explore/page")).default(), /Institutions/],
    ["the library, signed out", async () => (await import("../src/app/library/page")).default(search() as never), /library/i],
    ["about", async () => (await import("../src/app/about/page")).default(), /study type/i],
    ["the citations of a paper", async () => (await import("../src/app/paper/[id]/citations/page")).default(params("9100")), /Second report fixture/],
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
  const paperPage = async (id: string) => html(await (await import("../src/app/paper/[id]/(paper)/page")).default(params(id)));

  const pdfPage = async (id: string) => html(await (await import("../src/app/paper/[id]/pdf/page")).default({ ...params(id), ...search() }));

  it("shows exactly the passages that quotes are checked against", async () => {
    const { withheld } = await import("../src/lib/store");
    for (const p of [full, gone, ...fixturePapers]) {
      const page = await paperPage(p.id);
      for (const a of ["abstract", "summary", "figure"] as const) {
        const held = passages(withheld(p), a).map((t) => t.replace(/\s+/g, "")).filter(Boolean), shown = anchored(page, a);
        // All figures of a paper stand in one part. The credit line of each follows its caption.
        expect(shown.length, `${p.id} ${a}`).toBe(a === "figure" ? Math.min(1, held.length) : held.length);
        held.forEach((t, i) => expect(shown[a === "figure" ? 0 : i]).toContain(t));
      }
    }
  });

  it("labels AI text, and repeats nothing from a retracted paper but its record", async () => {
    const feed = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" })));
    expect(feed).toMatch(/>AI summary<\/span>FIXTURE/);
    expect(feed).toMatch(/>From the abstract<\/span>Invented abstract/);
    const card = feed.split("<article").find((a) => a.includes("Withdrawn fixture"))!;
    expect(card).not.toMatch(/FIXTURE|Invented|AI summary/);
    const own = (await paperPage("9101")).replace(/<section id="related".*?<\/section>/s, ""); // what other papers say is under Related
    expect(own).not.toMatch(/FIXTURE|Main result|40 participants|>40 <|Copy summary/);
    expect(await paperPage("9100")).toContain("FIXTURE");
  });

  it("shows the closest papers under a heading of their own when few match, and no list of them when many do", async () => {
    const { default: Search } = await import("../src/app/search/page");
    const few = await html(await Search(search({ q: "fixture survey asthma", mentions: "1" }))), exact = await html(await Search(search({ q: "\"no such words\"" })));
    expect(few).toMatch(/<h2 id="closest"[^>]*>Closest to your words<\/h2>/); expect(exact).not.toContain("Closest to your words");
    // By date the first of them is only the newest.
    const dated = await html(await Search(search({ q: "fixture survey asthma", mentions: "1", sort: "new" }))), none = async (sort: string) => html(await Search(search({ q: "homeopathy asthma dentists", sort })));
    expect(dated).toMatch(/<h2 id="closest"[^>]*>Partial matches<\/h2>/); expect(dated).not.toMatch(/closest to|the closest/i);
    expect(await none("relevance")).toContain("These are the closest."); for (const sort of ["new", "cited"]) { expect(await none(sort)).toContain("These are partial matches, which have some of them."); expect(await none(sort)).not.toContain("the closest"); }
  });
  it("links to what cites a paper and what it cites, with a warning beside a retracted one, and says so when it has no list", async () => {
    const page = await paperPage("9100"), { default: Citations } = await import("../src/app/paper/[id]/citations/page"), all = await html(await Citations(params("9100"))), bare = await html(await Citations(params("9001")));
    expect(page).toContain('href="https://europepmc.org/search?query=CITES%3A9100_MED"'); expect(page).toMatch(/href="\/paper\/9100\/citations#cited-by">1 on this site<\/a>/); expect(page).toMatch(/href="\/paper\/9100\/citations#references">3 listed<\/a>/);
    expect(all).toMatch(/<a class="link" href="\/paper\/9101">Invented A\. A withdrawn fixture\. 1999\.<\/a>.*?Retracted/s); expect(all).toContain("Invented B &lt;b&gt;. Elsewhere. 1998."); for (const x of [all, bare]) expect(x).toMatch(/Not medical advice\. <\/strong>This site is published by .*>Cited by<\/h2>/s);
    expect(all).toContain('href="https://doi.org/10.9999/else"'); expect(all.match(/<ol[^>]*>.*<\/ol>/s)![0].match(/<li/g)).toHaveLength(3); expect(all).toContain("A report of this trial was retracted");
    expect(bare).toContain("Our sources have no reference list of this paper that we can show."); expect(await paperPage("9001")).not.toMatch(/\/citations#references/);
  });
  it("marks on a card every paper that the filter for figures finds, and no other", async () => {
    const home = async (s: Record<string, string>) => (await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1", ...s })))).split("<article").slice(1);
    const marked = (cards: string[]) => cards.filter((c) => c.includes("data-figures")).map((c) => c.match(/data-paper="(\w+)"/)![1]), found = await home({ figures: "1" });
    expect(found.length).toBeGreaterThan(0); expect(marked(found)).toHaveLength(found.length); expect(marked(await home({}))).toEqual(marked(found));
  });
  it("tells what the labels of a paper mean behind a button, with the words that come up over each", async () => {
    const { labelNotes } = await import("../src/lib/labels");
    for (const p of [full, doubted, again, fixturePapers[2], { ...doubted, summary: { ...doubted.summary!, blinding: "Open label", control: "Usual care", check: fixturePapers[1].summary!.check } }]) {
      const notes = labelNotes(p);
      expect(notes.length, p.id).toBeGreaterThan(0); for (const [label, note] of notes) { expect(label).not.toBe(""); expect(note, label).toMatch(/\.$/); }
    }
    const page = await paperPage("9103"), list = page.match(/aria-label="What these labels mean".*?<dl hidden[^>]*>(.*?)<\/dl>/s)![1], header = page.slice(0, page.indexOf('id="summary"'));
    expect(header).toMatch(/<button[^>]*aria-expanded="false"[^>]*aria-label="What these labels mean"/);
    for (const [label, note] of labelNotes(doubted)) { expect(list).toContain(`${label}: `); expect(list).toContain(note.replaceAll("'", "&#x27;")); }
    for (const [, title] of header.matchAll(/<span class="chip[^"]*" title="([^"]*)"/g)) expect(list, title).toContain(title); // nothing that only a mouse can read
  });
  it("says that there are no discussions, and invents none", async () => {
    const explore = await html(await (await import("../src/app/explore/page")).default()), tab = await html(await (await import("../src/app/(home)/page")).default(search({ sort: "discussed" })));
    expect(explore).toMatch(/Recent discussions<\/h2><p[^>]*>There are no comments yet, because accounts are not open\.<\/p>/); expect(explore).not.toContain("See the most discussed papers");
    expect(tab).toContain("No discussions yet"); expect(tab).toMatch(/aria-current="page"[^>]*>Most discussed<\/a>/);
  });
  it("offers a list as a file at its top as well as below it, with the filters of the list", async () => {
    const page = await html(await (await import("../src/app/(home)/page")).default(search({ study: "other", mentions: "1" }))), files = [...page.matchAll(/href="([^"]*as=bib[^"]*)"/g)].map((m) => m[1].replaceAll("&amp;", "&"));
    expect(files).toHaveLength(2); expect(files[0]).toBe(files[1]); expect(files[0]).toContain("study=other"); expect(page.indexOf("as=bib")).toBeLessThan(page.indexOf("<article"));
  });
  it("names the account button for what it is", async () => {
    const { AccountButton } = await import("../src/auth/ui"); expect(await html(<AccountButton name="Ana Exemplo" handle="ana" />)).toMatch(/<a aria-label="Your account, signed in as Ana Exemplo" title="Your account: Ana Exemplo"[^>]*>AE<\/a>/);
  });
  it("draws the filters once, for a phone and a wide screen alike", async () => {
    const page = await html(await (await import("../src/app/(home)/page")).default(search({ study: "rct" })));
    expect(page.match(/>Study type<\/h2>/g)).toHaveLength(1); expect(page.match(/<h1/g)).toHaveLength(1);
  });
  it("says who publishes the site and that it is not medical advice, on every page that shows research", async () => {
    // On the page of a paper the two stand apart on a wide screen: the advice in the first card, with what follows from it. A phone has it in the header.
    for (const id of ["9100", "9101", "9005"]) expect(await paperPage(id)).toMatch(/<strong class="[^"]*\bsm:hidden[^"]*">Not medical advice\. <\/strong><span class="sm:hidden">Run by a homeopathy clinic\.<\/span><span class="max-sm:hidden">This site is published by Dr Sheetal Jain(&#x27;|')s homeopathy clinic\.<\/span>.*<strong class="[^"]*\bmax-sm:hidden[^"]*">Not medical advice\. <\/strong>Do not stop or delay treatment/s);
    for (const page of [(await import("../src/app/paper/[id]/pdf/page")).default({ ...params("9100"), ...search() }),
      (await import("../src/app/author/[id]/page")).default({ ...params("0000-0000-0000-0001"), ...search() }), (await import("../src/app/institution/[id]/page")).default({ ...params("beta-hospital"), ...search() }),
      (await import("../src/app/people/page")).default(search()), (await import("../src/app/institutions/page")).default(search()), (await import("../src/app/explore/page")).default(),
      (await import("../src/app/(home)/page")).default(search()), (await import("../src/app/search/page")).default(search({ q: "fixture" })), (await import("../src/app/topic/[id]/page")).default({ ...params("skin"), ...search() })])
      expect(await html(await page)).toMatch(/Not medical advice\. <\/strong>(?:<span class="sm:hidden">Run by a homeopathy clinic\.<\/span><span class="max-sm:hidden">)?This site is published by Dr Sheetal Jain(&#x27;|')s homeopathy clinic\./);
  });

  it("keeps a retracted paper from being read, starred or cited as a sound one", async () => {
    const page = await paperPage("9101"), { generateMetadata } = await import("../src/app/paper/[id]/(paper)/page");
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
    expect(page).not.toMatch(/data-star/); // and it cannot be starred, here or from its card
    const { PaperCard } = await import("../src/components/paper-card"), { cardOf } = await import("../src/lib/card"), { NO_ACTIVITY } = await import("../src/lib/social");
    const card = (p: Paper, starred = false) => html(<PaperCard paper={cardOf(p)} activity={{ ...NO_ACTIVITY, starred }} signedIn={false} />);
    expect([/data-star/.test(await card(again)), /data-star/.test(await card(again, true)), /data-star/.test(await card(full))]).toEqual([false, true, true]);
    expect(await card(again)).toContain("Linked to a retraction");
  });

  it("says next to the summary not to stop treatment, and who makes the remedies when they paid", async () => {
    for (const id of ["9100", "9102"]) expect(await paperPage(id)).toMatch(/<section id="summary".*Do not stop or delay treatment because of a paper here\. Talk to a doctor\..*<\/section>/s);
    const { SummaryBlock } = await import("../src/components/summary"), { Place } = await import("../src/components/details");
    const block = await html(<SummaryBlock paper={{ ...full, funding: "Laboratoires Boiron" }} />);
    expect(block).toMatch(/Remedy company<\/span>Boiron is named as a funder\. This is a company that makes homeopathic medicines\..*<h3[^>]*>Findings/s);
    expect(await html(<SummaryBlock paper={full} />)).not.toContain("Remedy company");
    const heel = { ...full, institutions: [{ id: "biologische-heilmittel-heel-gmbh", name: "Biologische Heilmittel Heel GmbH", country: "Germany" }] };
    expect(await html(<Place paper={heel} n={0} />)).toMatch(/<\/a><span[^>]*>Remedy company<\/span>/);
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
    // In the header of a phone or in the card of a wider screen, and never in both.
    const said = (page: string) => [...page.matchAll(/<strong class="([^"]*)">Not medical advice/g)].map((m) => m[1].split(" ")), on = (all: string[][], hides: string) => all.filter((c) => !c.includes(hides) && c.includes("text-warn")).length;
    for (const id of ["9100", "9101", "9103", "9005"]) { const page = await paperPage(id), all = said(page); expect([all.length, page.match(/Not medical advice/g)!.length, on(all, "max-sm:hidden"), on(all, "sm:hidden")], id).toEqual([2, 2, 1, 1]); }
    expect(on(said(await pdfPage("9100")), "none")).toBe(1);
  });

  it("gives every card a picture: a figure with a licence, or a drawing that says it is one", async () => {
    const feed = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" }))), cards = feed.split("<article").slice(1);
    expect(cards.length).toBeGreaterThan(5);
    for (const c of cards) expect(c).toMatch(/class="[^"]*\btile\b|<img /);
    // The first figure of 9100 is a flow chart, which nobody can read at this size. Its own page has both.
    const own = cards.find((c) => c.includes('href="/paper/9100"'))!, page = await paperPage("9100");
    expect(own).toContain('src="https://example.org/bars.png"'); expect(own).not.toContain("x.png");
    for (const url of ["x.png", "bars.png"]) expect(page).toContain(`src="https://example.org/${url}"`);
  });

  it("counts the retracted papers of an author and an institution, and says nothing when there are none", async () => {
    const author = async (id: string) => html(await (await import("../src/app/author/[id]/page")).default({ ...params(id), ...search() })), place = async (id: string) => html(await (await import("../src/app/institution/[id]/page")).default({ ...params(id), ...search() }));
    const head = (page: string) => page.slice(page.indexOf("<header"), page.indexOf("</header>"));
    const ana = head(await author("0000-0000-0000-0001"));
    expect(ana).toMatch(/\d papers here, from 20\d\d to 20\d\d, <strong[^>]*>1 retracted<\/strong>, <strong[^>]*>1 on a trial with a retracted report<\/strong>\. .*citations?, as counted by Europe PMC, leaving those out\./);
    expect(ana).toMatch(/<a[^>]*href="\/author\/0000-0000-0000-0001\?study=rct"[^>]*>Randomised trial <span[^>]*>\d<\/span><\/a>/);
    expect(head(await author("cy-muster-9003"))).toMatch(/1 paper here, from 2023\. </); // one paper has no kinds to count, and no citations is not a zero
    expect(await place("beta-hospital")).not.toMatch(/See all \d+ authors/); // all three are on the page
    expect(await html(await (await import("../src/app/people/page")).default(search({ institution: "beta-hospital" })))).toMatch(/Beta Hospital.*Cy Muster/s);
    expect(head(await place("alpha-university"))).toContain("1 retracted");
    expect(head(await place("beta-hospital")).replace(/ title="[^"]*"/g, "")).toMatch(/to 20\d\d, <strong[^>]*>1 on a trial with a retracted report<\/strong>\. /); // none of its own is retracted
  });

  it("keeps the filters of the list in the links to a year and to a kind of study, which say how many papers they lead to", async () => {
    const { default: Institution } = await import("../src/app/institution/[id]/page"), page = async (s: Record<string, string> = {}) => html(await Institution({ ...params("beta-hospital"), ...search(s) }));
    const years = (h: string) => [...h.matchAll(/<a [^>]*aria-label="(\d{4}: \d+ papers?)"[^>]*>/g)].map(([a, label]) => [label, a.match(/href="([^"]*)"/)![1].replaceAll("&amp;", "&")]), kinds = (h: string) => [...h.match(/<ul aria-label="Kinds of study".*?<\/ul>/s)![0].matchAll(/href="([^"]*)"[^>]*>([^<]*)<span[^>]*>(\d+)/g)].map(([, href, name, n]) => [`${name}${n}`, href.replaceAll("&amp;", "&")]);
    const at = "/institution/beta-hospital", plain = await page(), open = await page({ oa: "1", sort: "cited", from: "2010" });
    expect(years(plain).every(([label, href]) => href === `${at}?from=${label.slice(0, 4)}&to=${label.slice(0, 4)}`)).toBe(true); expect(years(plain).length).toBeGreaterThan(2);
    expect(years(open).length).toBeGreaterThan(0); expect(years(open).length).toBeLessThan(years(plain).length);
    for (const [label, href] of [...years(open), ...kinds(open)]) {
      const q = Object.fromEntries(new URL(href, "https://x").searchParams), n = Number(label.match(/(\d+)(?: papers?)?$/)![1]);
      expect(q).toMatchObject({ oa: "1", sort: "cited" });
      expect((await page(q)).match(/data-paper="/g)?.length ?? 0, label).toBe(n);
    }
    expect(open).toContain("As filtered."); expect(plain).not.toContain("As filtered.");
    expect(years(await page({ from: "2010", to: "2010" })).find(([label]) => label.startsWith("2010"))![1]).toBe(at); // a second press takes the year off again
  });

  it("has a way past the filters to the papers, on every page with both", async () => {
    for (const page of [(await import("../src/app/(home)/page")).default(search()), (await import("../src/app/search/page")).default(search({ q: "fixture" })), (await import("../src/app/topic/[id]/page")).default({ ...params("skin"), ...search() }), (await import("../src/app/author/[id]/page")).default({ ...params("0000-0000-0000-0001"), ...search() })]) {
      const h = await html(await page), [skip, rail, list] = ['href="#papers"', "data-rail", 'id="papers"'].map((x) => h.indexOf(x));
      expect(skip).toBeGreaterThan(-1); expect(skip).toBeLessThan(rail); expect(rail).toBeLessThan(list);
    }
  });

  it("names the institution of its page on every paper of it, and on other lists the first one", async () => {
    const first = (page: string) => page.split("<article").slice(1).map((c) => c.match(/href="\/institution\/([^"]+)"/)?.[1]);
    const place = await html(await (await import("../src/app/institution/[id]/page")).default({ ...params("beta-hospital"), ...search({ mentions: "1" }) }));
    const chosen = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1", institution: "beta-hospital" }))), all = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" })));
    for (const page of [place, chosen]) { expect(first(page).length).toBeGreaterThan(1); expect(new Set(first(page))).toEqual(new Set(["beta-hospital"])); }
    expect(first(all)).toContain("alpha-university");
    expect(place.split("<article").find((c) => c.includes('href="/paper/9001"'))).toMatch(/Beta Hospital<\/a>.{0,120}\+1/s); // the other one is counted
  });

  it("offers trials to read where readers have starred nothing yet, and no filters that filter nothing", async () => {
    const page = await html(await (await import("../src/app/(home)/page")).default(search({ sort: "starred" })));
    expect(page).toMatch(/The newest controlled trials.*<article/s);
    // The line above the list says that papers under a retraction are left out, so the list below it leaves them out too.
    for (const sort of ["starred", "trending"]) for (const shown of [await html(await (await import("../src/app/(home)/page")).default(search({ sort }))), await html(await (await import("../src/app/topic/[id]/page")).default({ ...params("respiratory-allergy"), ...search({ sort }) }))]) {
      const list = shown.slice(shown.indexOf('id="newest-trials"'));
      expect(list).toContain("<article");
      expect(list).not.toMatch(/Second report fixture|Withdrawn fixture/);
    }
    // A list that is empty until readers fill it says so, says what fills it, and has a way on in place of filters.
    expect(page).not.toMatch(/data-rail|name="from"/);
    expect(page).toMatch(/<h2[^>]*>No stars yet<\/h2>.*href="\/"[^>]*>Browse the newest papers<\/a>/s);
    expect(await html(await (await import("../src/app/(home)/page")).default(search({ sort: "trending" })))).toMatch(/<h2[^>]*>Nothing is trending right now<\/h2>.*Browse the newest papers/s);
    // With a filter on, the filters stay, because one of them can be the reason.
    expect(await html(await (await import("../src/app/(home)/page")).default(search({ sort: "starred", study: "rct" })))).toMatch(/href="[^"]*sort=starred[^"]*"/);
    const none = await html(await (await import("../src/app/search/page")).default(search({ q: '"no such words"' })));
    expect(none).not.toContain('name="from"');
  });

  it("lists institutions and authors with two papers in the sitemap, and not those with one", async () => {
    const urls = (await (await import("../src/app/sitemap")).default()).map((x) => new URL(x.url).pathname);
    expect(urls).toEqual(expect.arrayContaining(["/paper/9100", "/institution/beta-hospital", "/author/0000-0000-0000-0001"]));
    const [once] = (await (await import("../src/lib/catalog")).catalog.institutions({ q: "ccrh", limit: 1 })).items;
    expect([once.paperCount, urls.includes(`/institution/${once.id}`)]).toEqual([1, false]);
  });

  it("sends a paper without a PDF from the reader to its own page before anything is shown", async () => {
    const { default: Layout } = await import("../src/app/paper/[id]/pdf/layout"), at = (id: string) => Layout({ children: "reader", ...params(id) });
    expect(await at("9100")).toBe("reader");
    for (const id of ["9103", "9101"]) await expect(at(id), id).rejects.toMatchObject({ digest: expect.stringContaining(`;/paper/${id};307`) }); // no PDF, and retracted
    expect(await at("nothing")).toBe("reader"); // the page itself answers 404
  });

  it("shows of a related paper what a card shows", async () => {
    const list = (await paperPage("9100")).match(/<section id="related".*?<\/section>/s)![0], one = list.split("<li").find((l) => l.includes("Doubted fixture"))!;
    for (const part of [/>AI summary<\/span>FIXTURE: an invented trial\./, /n = 40/, /href="\/author\//, /href="\/institution\/alpha-university"/, /Randomised trial, 2024/]) expect(one).toMatch(part);
    expect(list).not.toContain("Withdrawn fixture");
  });

  it("names the institution of a paper on a card apart from its authors", async () => {
    const feed = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" }))), card = feed.split("<article").find((a) => a.includes('href="/paper/9001"'))!;
    expect(card).toMatch(/Alpha University/);
    expect(card.match(/<h[23][^>]*class="([^"]*)"/)![1]).not.toContain("line-clamp"); // a title is shown whole
  });

  it("offers the papers of a list as a file, and one press for BibTeX and for the summary", async () => {
    const page = await html(await (await import("../src/app/author/[id]/page")).default({ ...params("0000-0000-0000-0001"), ...search({ sort: "cited" }) }));
    for (const as of ["bib", "ris"]) expect(page).toMatch(new RegExp(`<a[^>]*href="/export\\?sort=cited&amp;mentions=1&amp;author=0000-0000-0000-0001&amp;as=${as}"`));
    const sound = await paperPage("9100");
    expect(sound).toContain("Copy BibTeX");
    expect(sound).toContain("Copy summary with its reference");
    expect([...sound.matchAll(/role="tab"[^>]*>([^<]+)</g)].map((m) => m[1])).toEqual(["APA", "AMA", "Vancouver", "BibTeX", "RIS", "Markdown"]);
    expect(sound).toMatch(/role="tabpanel"[^>]*>[^<]+\(20\d\d\)\. .*?Copy APA/s);
  });

  it("puts the way to the paper first, and does not strike out the title of a retracted one on its own page", async () => {
    const at = (page: string, ...parts: RegExp[]) => parts.map((re) => page.search(re));
    const far = at(await paperPage("9102"), /Free full text|View at source/, /data-follow/), own = at(await paperPage("9100"), /Read PDF/, /data-follow/, /Free full text/);
    for (const row of [far, own]) { expect(Math.min(...row)).toBeGreaterThan(0); expect([...row].sort((a, b) => a - b)).toEqual(row); }
    const page = await paperPage("9101"), h1 = page.match(/<h1 class="([^"]*)"/)![1];
    expect([/line-through/.test(h1), /text-muted/.test(h1)]).toEqual([false, true]);
    const feed = await html(await (await import("../src/app/(home)/page")).default(search({ mentions: "1" })));
    expect(feed.split("<article").find((a) => a.includes("Withdrawn fixture"))).toContain("line-through"); // in a list it stays struck out
  });

  it("gives the date before the journal, so that a long name is cut at its end", async () => {
    expect(await paperPage("9001")).toMatch(/<time dateTime="2025-01-10">10 Jan 2025<\/time>, Fixture Journal/i);
  });

  it("has everything about the paper beside its PDF, and one Follow button to press", async () => {
    const page = await pdfPage("9100");
    expect([...page.matchAll(/role="tab"[^>]*id="tab-[^"]*"[^>]*>|id="tab-([a-z]+)"/g)].length).toBeGreaterThan(0);
    for (const label of ["Summary", "Abstract", "Figures", "Discussion", "Details"]) expect(page, label).toMatch(new RegExp(`role="tab"[^>]*>${label}`));
    expect(page.match(/data-follow/g)).toHaveLength(1);
    expect(page).toContain("Copy BibTeX");
    expect(anchored(page, "abstract").length).toBeGreaterThan(0); expect(anchored(page, "figure").length).toBeGreaterThan(0);
    expect(await pdfPage("9006")).not.toMatch(/role="tab"[^>]*>Figures/); // none that may be shown
  });

  it("shows on a card, in the feed and beside a paper, that a maker of the medicines is involved and all that limits the trial, whatever it found", async () => {
    const { PaperCard, PaperLine } = await import("../src/components/paper-card"), { cardOf } = await import("../src/lib/card"), { NO_ACTIVITY } = await import("../src/lib/social");
    for (const reportedResult of ["favours-homeopathy", "no-difference"] as const) for (const figure of [null, { url: "https://example.org/x.png", caption: "Invented.", license: "CC BY", attribution: "Invented" }]) {
      const p: Paper = { ...fixturePapers[1], studyType: "rct", funding: "The study was funded by Heel GmbH.", figure, summary: { ...fixturePapers[1].summary!, studyDesign: "Randomised trial", blinding: "Open label", control: "Usual care", reportedResult } }, card = cardOf(p);
      for (const page of [await html(<PaperCard paper={card} activity={NO_ACTIVITY} signedIn={false} />), await html(<PaperLine paper={card} />)]) {
        expect(page.match(/<span class="chip"[^>]*>Remedy company<\/span>/g), `${reportedResult} ${!!figure}`).toHaveLength(1);
        expect(page).toMatch(/Open label<[^]*No placebo</);
      }
      expect(await html(<PaperCard paper={cardOf({ ...p, funding: "Funded by a university." })} activity={NO_ACTIVITY} signedIn={false} />)).not.toContain("Remedy company");
    }
  });

  it("says why a paper has no summary, as far as its record shows", async () => {
    const { SummaryBlock } = await import("../src/components/summary"), long = [{ label: null, text: "Invented words. ".repeat(30) }];
    const said = async (p: Partial<Paper>) => (await html(<SummaryBlock paper={{ ...full, summary: null, abstract: long, ...p }} />)).match(/There is no summary[^<]*/)![0];
    expect(await said({ abstract: [] })).toBe("There is no summary, because the record of this paper has no abstract.");
    expect(await said({ abstract: [{ label: null, text: "Invented." }] })).toBe("There is no summary, because the abstract is too short to summarise.");
    expect(await said({ abstractIsExcerpt: true })).toContain("only an excerpt"); expect(await said({ isRetracted: true })).toContain("has been retracted");
    expect(await said({})).toBe("There is no summary of this paper yet."); // nothing on record says why
  });

  it("says that it is the authors one can follow, and names the institutions too", async () => {
    const button = (page: string) => page.match(/<button[^>]*data-follow.*?<\/button>/s)![0];
    const own = button(await paperPage("9100"));
    expect(own).toMatch(/>Follow authors<\/button>/); expect(own).toContain('aria-label="Follow authors and institutions"');
    const { FollowSheet } = await import("../src/components/follow"), none: Follows = { author: [], institution: [], topic: [] }, one = [{ id: "a", name: "A" }];
    const label = async (authors: typeof one, places: typeof one, mine = none) => { const b = button(await html(<FollowSheet authors={authors} places={places} mine={mine} signedIn />)); return [b.match(/>([^<>]+)<\/button>/)![1], b.match(/aria-label="([^"]*)"/)![1]]; };
    expect(await label(one, one)).toEqual(["Follow author", "Follow author and institution"]);
    expect(await label([], one)).toEqual(["Follow institution", "Follow institution"]);
    expect(await label(one, one, { ...none, author: ["a"] })).toEqual(["Following 1", "Following 1 of the author and institution of this paper"]);
  });

  it("has the search under the sentence that suggests it, on a page that is not there", async () => {
    const page = await html((await import("../src/app/not-found")).default());
    expect(page).toMatch(/Searching for the title usually finds a paper\.<\/p><div[^>]*><form[^>]*role="search"/); expect(page).not.toMatch(/autofocus/i);
  });

  it("says above the sign-in form what the reader wanted to open", async () => {
    const { whyAccount } = await import("../src/lib/format");
    expect(whyAccount("/library")).toMatch(/^Your library holds the papers you star/); expect(whyAccount("/library/notes?page=2")).toMatch(/notes are private/); expect(whyAccount("/?sort=following")).toMatch(/^Following lists/);
    for (const to of ["/", "/?sort=cited", "/paper/9100", "/constructor"]) expect(whyAccount(to), to).toBeUndefined();
    const { SignInForm, SignUpForm } = await import("../src/auth/ui");
    for (const Form of [SignInForm, SignUpForm]) { expect(await html(<Form to="/library" google={false} />)).toMatch(/<\/h1><p[^>]*>Your library holds the papers you star, so it needs an account\.<\/p>.*<form/s); expect(await html(<Form to="/" google={false} />)).not.toContain("needs an account."); }
  });

  it("says when a number of people is only of those analysed", async () => {
    const { PaperCard, SampleChip } = await import("../src/components/paper-card"), { cardOf } = await import("../src/lib/card"), { NO_ACTIVITY } = await import("../src/lib/social");
    expect(await html(<SampleChip n={1240} analysed />)).toContain("n = 1,240 analysed");
    expect(await html(<SampleChip n={1240} />)).not.toContain("analysed<");
    const p: Paper = { ...doubted, summary: { ...doubted.summary!, participants: 74, sampleSize: "90 randomised; 74 analysed" } };
    expect(await html(<PaperCard paper={cardOf(p)} activity={NO_ACTIVITY} signedIn={false} />)).toMatch(/>74<\/strong> people analysed/);
  });

  it("writes the file of a list with its filters, in its order, and with every warning", async () => {
    const { GET } = await import("../src/app/export/route"), get = (q: string) => GET(new Request(`https://x.example/export?${q}`));
    const all = await get("as=bib&mentions=1"), text = await all.text();
    expect(all.headers.get("content-disposition")).toMatch(/^attachment; filename="[a-z]+-10-papers\.bib"$/);
    expect(text.match(/^@article\{/gm)).toHaveLength(10);
    expect(text).toContain("[Retracted] Withdrawn fixture");
    expect(text).toContain("note = {Another report of this trial (NCT09999991) was retracted.}");
    const titles = async (q: string) => [...(await (await get(`as=ris&${q}`)).text()).matchAll(/^TI {2}- (.*?)\r?$/gm)].map((m) => m[1]);
    expect(await titles("sort=cited&study=systematic-review,case-report&mentions=1")).toEqual(["Eczema in children: systematic review", "Eczema: a case report"]);
    expect(await titles("study=case-report")).toEqual([]); // it only mentions homeopathy, as the list would say
    expect(await titles("institution=beta-hospital&mentions=1&topic=skin")).toEqual(["Eczema: a case report", "Eczema in children: systematic review"]);
    expect(await titles("author=cy-muster-9003&mentions=1")).toEqual(["Eczema: a case report"]);
    for (const q of ["", "as=exe", "as=bib&sort=following"]) expect((await get(q)).status, q).toBe(404);
  });

  it("says on /about when the sources were asked, what they could not tell, and whether summaries wait for a check", async () => {
    const { default: About } = await import("../src/app/about/page"), { catalog } = await import("../src/lib/catalog"), stats = await catalog.stats();
    const page = async (x: object) => { const spy = vi.spyOn(catalog, "stats").mockResolvedValue({ ...stats, ...x }); const t = (await html(await About())).replace(/<[^>]*>/g, ""); spy.mockRestore(); return t; };
    const some = await page({ sources: { checked: "2026-12-25", missed: 8 }, unchecked: 4 });
    expect(some).toContain("Sources last checked 25 Dec 2026. A correction or a retraction since then is not here yet. That day 8 papers here could not be looked up, so they stand as they were at an earlier check.");
    expect(some).toMatch(/at the end\. Some older ones, written from an abstract, have not been yet\. Both models/);
    const none = await page({ sources: { checked: "2026-12-25", missed: 0 }, unchecked: 0 });
    expect(none).toContain("Sources last checked 25 Dec 2026."); expect(none).not.toMatch(/looked up|have not been yet/); expect(none).toMatch(/at the end\. Both models/);
    expect(await page({ sources: null })).not.toContain("last checked");
  });

  it("shows a page without scripts: React still writes the waiting part and its content as the rules expect", async () => {
    const { renderToReadableStream } = await import("react-dom/server.browser"), { Suspense } = await import("react"), { NO_SCRIPT } = await import("../src/lib/no-script");
    const Late = async () => { await new Promise((r) => setTimeout(r, 20)); return <h1>The content</h1>; };
    const got = await new Response(await renderToReadableStream(<html><body><header><Suspense fallback="…"><Late /></Suspense></header><main><Suspense fallback={<p>Shapes</p>}><Late /></Suspense></main><footer /></body></html>)).text();
    const [, n] = got.match(/<main><!--\$\?--><template id="B:(\d+)"><\/template><p>Shapes<\/p>/)!, after = got.slice(got.indexOf("</footer>"));
    expect(after).toMatch(new RegExp(`<div hidden id="S:${n}"><h1>The content</h1></div>`));
    for (const part of [`body:has(>main>template[id="B:${n}"])>main>*{display:none}`, `body:has(>main>template[id="B:${n}"])>div[id="S:${n}"]{display:block!important}`]) expect(NO_SCRIPT).toContain(part);
  });

  it("looks up institutions for the filter by any part of the name that starts a word", async () => {
    const { GET } = await import("../src/app/api/institutions/route"), get = async (q: string) => (await GET(new Request(`https://x.example/api/institutions?q=${q}`))).json();
    expect(await get("hosp")).toEqual([{ id: "beta-hospital", name: "Beta Hospital", n: 4 }]);
    expect([await get("h"), await get(""), await get("%25%25")]).toEqual([[], [], []]);
    const { GET: journals } = await import("../src/app/api/journals/route"), named = async (q: string) => (await journals(new Request(`https://x.example/api/journals?q=${q}`))).json();
    expect(await named("sec")).toEqual([{ id: "Second Journal", name: "Second Journal", n: 1 }]); expect([await named("econd"), await named("")]).toEqual([[], []]);
  });
});
