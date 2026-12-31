// @vitest-environment happy-dom
import { startTransition, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Result } from "../src/lib/act";
import type { ThreadComment } from "../src/lib/social";

/** A server that answers only when told to, and a page whose refresh is a transition that has not finished either, as on a slow line. */
const asked: { name: string; input: { on?: boolean }; answer: (r: Result) => void }[] = [];
const server = (name: string) => (input: object) => new Promise<Result>((answer) => { asked.push({ name, input, answer }); });
let refreshed = 0;
const went: string[] = [];
vi.mock("../src/lib/act", () => new Proxy({}, { get: (_, name) => (name === "then" ? undefined : server(String(name))), has: () => true, getOwnPropertyDescriptor: () => ({ configurable: true, enumerable: true }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/paper/1", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push(to: string) { went.push(to); }, replace() {}, refresh() { refreshed++; startTransition(() => new Promise<void>(() => {})); } }) }));

let root: Root, box: HTMLElement;
/** Waits for what React shows by itself. Nothing here runs inside act, which would wait for the save. The server stays silent until `answer`. */
const sees = (what: () => unknown, value: unknown) => vi.waitFor(() => expect(what()).toEqual(value), { timeout: 3000, interval: 5 });
const button = (name: RegExp) => [...box.querySelectorAll("button")].find((x) => name.test(x.getAttribute("aria-label") ?? x.textContent ?? ""));
const press = async (name: RegExp) => { await vi.waitFor(() => { const b = button(name); if (!b || b.disabled) throw Error(`no ${name} to press in ${box.textContent}`); }, { timeout: 3000, interval: 5 }); button(name)!.click(); };
const pressed = () => box.querySelector("[aria-pressed]")!.getAttribute("aria-pressed");
/** Answers the nth request, once it has been made. */
const answer = async (n: number, r: Result) => { await sees(() => asked.length >= n, true); asked[n - 1].answer(r); };

beforeEach(() => { asked.length = 0; refreshed = 0; box = document.body.appendChild(document.createElement("div")); root = createRoot(box); sessionStorage.clear(); vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false); });
afterEach(() => { root.unmount(); box.remove(); vi.unstubAllGlobals(); });
const mount = (page: ReactNode) => root.render(page);

describe("Sharing from a phone", async () => {
  const { ShareMenu } = await import("../src/components/share"), { shareText } = await import("../src/lib/blurb"), { fixturePapers } = await import("./fixtures/papers");
  it("hands over the kind of study and its warnings, not only the title", async () => {
    const sent: ShareData[] = [], p = { ...fixturePapers[1], studyType: "case-report" as const };
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    Object.defineProperty(navigator, "share", { configurable: true, value: async (d: ShareData) => { sent.push(d); } });
    mount(<ShareMenu id={p.id} title={p.title} doi={null} text={shareText(p)} />); await press(/^Share$/); await press(/More apps on this device/);
    await sees(() => sent.length, 1);
    expect(sent[0]).toMatchObject({ title: p.title, url: expect.stringMatching(/\/paper\/9002$/) });
    expect(sent[0].text).toMatch(/Case report, no comparison group\. .*AI-generated summary, not medical advice/s);
    Reflect.deleteProperty(navigator, "share");
  });
});

describe("A sheet that opens", async () => {
  const { CiteMenu, ShareMenu } = await import("../src/components/share"), { FollowSheet } = await import("../src/components/follow"), { FilterSheet } = await import("../src/components/filter-sheet");
  const texts = { apa: "Fixture A", ama: "Fixture B", vancouver: "Fixture C", bibtex: "Fixture D", ris: "Fixture E", markdown: "Fixture F" }, at = () => document.activeElement?.textContent;
  it("puts the keyboard at what it is for, and not at Close", async () => {
    mount(<ShareMenu id="1" title="Fixture" doi={null} text="Fixture" />); await press(/^Share$/); await sees(at, "Copy link");
    mount(<FollowSheet authors={[{ id: "a", name: "A Fixture" }]} places={[]} mine={{ author: [], institution: [], topic: [] }} signedIn />); await press(/^Follow author$/); await sees(() => document.activeElement?.getAttribute("aria-label"), "Follow A Fixture");
    mount(<FilterSheet on={0} total={3} clear="/"><a href="/?study=rct">Randomised trial</a></FilterSheet>); await press(/^Filters$/); await sees(at, "Randomised trial");
    mount(<CiteMenu id="1" texts={texts} />); await press(/^Cite$/); await sees(at, "Copy APA");
  });
  it("waits for what is still to come, leaves a reader who has gone on where they are, and has a warning read out", async () => {
    let arrive = () => {};
    vi.stubGlobal("fetch", () => new Promise((ok) => { arrive = () => ok(new Response(JSON.stringify(texts))); }));
    mount(<CiteMenu id="1" small retracted />); await press(/^Cite$/); await sees(() => !!button(/^Close$/), true); arrive(); await sees(at, "Copy APA");
    const sheet = box.querySelector("dialog")!; expect(document.getElementById(sheet.getAttribute("aria-describedby")!)!.textContent).toContain("has been retracted");
    sheet.close(); mount(<div key="2"><CiteMenu id="2" small /></div>); await press(/^Cite$/); await sees(() => !!button(/^Close$/), true); button(/^Close$/)!.focus(); arrive(); await sees(() => !!button(/^Copy APA$/), true); expect(at()).toBe("Close");
  });
});

describe("The list of commands", async () => {
  const { Palette } = await import("../src/components/palette");
  /** Asks until it listens, which it does a moment after it is on the page. */
  const open = () => vi.waitFor(() => { if (box.querySelector("dialog[open]")) return; dispatchEvent(new Event("palette:open")); if (!box.querySelector("dialog[open]")) throw Error("it does not listen yet"); }, { timeout: 3000, interval: 5 }), lines = (group: string) => [...box.querySelectorAll(`[role=group][aria-label="${group}"] [role=option]`)].map((x) => x.textContent);
  const choose = (name: string) => [...box.querySelectorAll<HTMLElement>("[role=option]")].find((x) => x.textContent!.startsWith(name))!.click();
  beforeEach(() => { vi.stubGlobal("fetch", async () => new Response("{}")); Element.prototype.scrollIntoView = () => {}; });
  it("offers the other orders of the list on the page, and presses their tabs", async () => {
    const pressed: string[] = [];
    mount(<><nav aria-label="Sort papers" onClick={(e) => { e.preventDefault(); pressed.push((e.target as Element).textContent!); }}><a href="/" aria-current="page">New</a><a href="/?sort=cited">Most cited</a><a href="/?sort=starred">Most starred</a></nav><Palette pages={[]} /></>);
    await open(); await sees(() => lines("Sort this list"), ["Most cited", "Most starred"]);
    choose("Most cited"); expect(pressed).toEqual(["Most cited"]);
  });
  it("puts the reader in the comment box of the paper, and on a card only follows its link", async () => {
    const went: string[] = [], note = (e: React.MouseEvent) => { e.preventDefault(); went.push((e.target as Element).textContent!); };
    mount(<><div data-paper-page="1" onClick={note}><h1>Fixture</h1><a href="#discussion" data-discuss>Discussion</a><article data-paper="2"><h2><a href="/paper/2">Other</a></h2><a href="/paper/2#discussion" data-discuss>Its discussion</a></article><textarea id="comment-box" /></div><Palette pages={[]} /></>);
    await open(); await sees(() => lines("Paper: Fixture")[0]?.startsWith("Discussion"), true); choose("Discussion");
    await sees(() => document.activeElement?.id, "comment-box"); expect(went).toEqual(["Discussion"]);
    box.querySelector<HTMLElement>("h2 a")!.focus(); await open(); await sees(() => lines("Paper: Other").length > 0, true); choose("Discussion"); expect(went).toEqual(["Discussion", "Its discussion"]); expect(document.activeElement?.id).not.toBe("comment-box");
  });
});

describe("The search box before anything is typed", async () => {
  const { recent, SearchBox } = await import("../src/components/search");
  const field = () => box.querySelector<HTMLInputElement>("input[name=q]")!, rows = () => [...box.querySelectorAll("[role=option]")].map((x) => x.textContent);
  const key = (k: string) => field().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  beforeEach(() => { went.length = 0; localStorage.clear(); vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ topics: [{ href: "/topic/skin", label: "Skin" }], people: [], places: [], papers: [] }))); });
  it("offers the last searches and the topics, and Enter opens the chosen one", async () => {
    recent.add("eczema"); recent.add("asthma"); recent.add("ECZEMA");
    expect(recent.get()).toEqual(["ECZEMA", "asthma"]); // the same words once
    mount(<SearchBox keep="study=rct" />); await sees(() => !!field(), true); field().focus();
    await sees(rows, ["ECZEMA", "asthma", "Skin"]);
    key("ArrowDown"); await sees(() => box.querySelector("[aria-selected=true]")?.textContent, "ECZEMA"); key("ArrowDown"); await sees(() => box.querySelector("[aria-selected=true]")?.textContent, "asthma");
    field().form!.requestSubmit(); await sees(() => went, ["/search?q=asthma&study=rct"]); expect(recent.get()[0]).toBe("asthma");
  });
  it("forgets them when asked, and does nothing on Enter with nothing chosen", async () => {
    recent.add("eczema"); mount(<SearchBox />); await sees(() => !!field(), true); field().focus(); await sees(rows, ["eczema", "Skin"]);
    field().form!.requestSubmit(); await press(/Clear recent/); await sees(rows, ["Skin"]); expect([went, recent.get(), localStorage.length]).toEqual([[], [], 0]);
  });
});

describe("The picture on a card", async () => {
  const { CardFigure } = await import("../src/components/card-figure");
  const card = <CardFigure src="https://pictures.example/1.jpg"><p>The drawing</p></CardFigure>;
  const as = (complete: boolean, naturalWidth: number) => { for (const [k, v] of Object.entries({ complete, naturalWidth })) vi.spyOn(HTMLImageElement.prototype, k as "complete", "get").mockReturnValue(v as never); };
  afterEach(() => { vi.restoreAllMocks(); });
  it("gives way to the drawing when its server does not answer", async () => {
    as(false, 0); mount(card); await sees(() => box.querySelectorAll("img").length, 1); expect(box.textContent).toBe("");
    box.querySelector("img")!.dispatchEvent(new Event("error")); await sees(() => [box.querySelectorAll("img").length, box.textContent], [0, "The drawing"]);
  });
  it("does so for one that failed before the scripts ran, and leaves one that is still to come", async () => {
    for (const [complete, wide, left] of [[true, 0, 0], [false, 0, 1], [true, 640, 1]] as const) { as(complete, wide); mount(<div key={`${complete}${wide}`}>{card}</div>); await sees(() => [box.querySelectorAll("img").length, box.textContent], [left, left ? "" : "The drawing"]); }
  });
});

describe("Star and Follow", async () => {
  const { FollowButton, pending, StarButton } = await import("../src/components/client");
  const star = <StarButton id="1" count={3} initial={false} signedIn />;
  it("show the press before the server has answered, and keep it while the page refreshes", async () => {
    mount(star); await press(/Star/);
    await sees(() => [pressed(), box.textContent, button(/Star/)!.disabled, asked.length], ["true", "Starred 4 readers have starred this", false, 1]);
    await answer(1, { ok: true });
    await sees(() => [pressed(), refreshed], ["true", 1]);
    mount(<FollowButton key="f" kind="author" id="a" name="Ana" initial={false} signedIn />); await press(/Follow Ana/);
    await sees(() => [pressed(), box.textContent], ["true", "Following"]);
  });
  it("keep a line in the list after Unfollow, so that a wrong press can be taken back", async () => {
    const { FollowedList } = await import("../src/components/client"), ana = { kind: "author" as const, id: "a", name: "Ana", href: "/author/a" }, skin = { kind: "topic" as const, id: "skin", name: "Skin", href: "/topic/skin" };
    mount(<FollowedList items={[ana, skin]} />); await press(/Ana/); await answer(1, { ok: true });
    mount(<FollowedList items={[skin]} />); // what the server sends once it is saved
    await sees(() => [...box.querySelectorAll("li a")].map((a) => a.textContent), ["Ana", "Skin"]);
    await press(/Ana/); await sees(() => asked.map((a) => a.input), [{ kind: "author", id: "a", on: false }, { kind: "author", id: "a", on: true }]);
  });
  it("show a star that was asked for before signing in as soon as the reader is back", async () => {
    pending.put("star:1"); mount(star);
    await sees(() => [pressed(), asked.map((a) => a.input)], ["true", [{ id: "1", on: true }]]);
  });
  it("go back with a message when the server refuses", async () => {
    mount(star); await press(/Star/); await answer(1, { ok: false, error: "Too many today." });
    await sees(() => [pressed(), box.querySelector("[role=alert]")?.textContent, refreshed], ["false", "Too many today.", 0]);
  });
  it("send a second press after the first is saved, so the last one counts", async () => {
    mount(star); await press(/Star/); await sees(pressed, "true"); await press(/Star/);
    await sees(() => [pressed(), asked.length], ["false", 1]);
    await answer(1, { ok: true }); await answer(2, { ok: true });
    await sees(() => [pressed(), asked.map((a) => a.input.on), refreshed], ["false", [true, false], 0]);
  });
});

describe("What a reader pressed before signing in", async () => {
  const { FollowButton, pending, signInHref, StarButton } = await import("../src/components/client"), { Shortcuts } = await import("../src/components/palette");
  const LOST = "You are signed in, but what you did before could not be kept. Please do it again.", said = () => [...box.querySelectorAll("[role=status]")].at(-1)?.textContent;
  const at = (path: string) => (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`https://x.example${path}`);
  const full = () => vi.stubGlobal("sessionStorage", { getItem: () => null, setItem() { throw new DOMException("no room", "QuotaExceededError"); }, removeItem() {}, clear() {} });
  const next = (href: string | null | undefined) => new URL(new URL(href!, "https://x.example").searchParams.get("redirect_url")!, "https://x.example");
  beforeEach(() => { document.body.dataset.accounts = "1"; at("/paper/1?page=2"); vi.stubGlobal("fetch", async () => new Response("{}")); });
  afterEach(() => { delete document.body.dataset.accounts; vi.useRealTimers(); });
  it("is kept by the browser, and the way back is the page as it was", async () => {
    expect(pending.put("author:a")).toBe(true);
    expect([next(signInHref()).search, next(signInHref("#discussion")).hash]).toEqual(["?page=2", "#discussion"]);
  });
  it("is told of as lost on return, when the browser keeps nothing", async () => {
    full(); expect(pending.put("author:a")).toBe(false);
    mount(<FollowButton kind="author" id="a" name="Ana" initial={false} signedIn={false} />); await press(/Follow Ana/);
    await sees(() => !!box.querySelector("a[href^='/sign-in']"), true);
    const back = next(box.querySelector("a[href^='/sign-in']")!.getAttribute("href")); expect(back.search).toBe("?page=2&again=1");
    // Back again, signed in. The mark leaves the address at once, so that a reload or a shared link does not say it again.
    at(back.pathname + back.search);
    const { BellLink } = await import("../src/components/client"); mount(<div key="back"><BellLink unread={0} /><FollowButton kind="author" id="a" name="Ana" initial={false} signedIn /><Shortcuts /></div>);
    await sees(() => location.search, "?page=2"); await sees(said, LOST);
    expect([asked, pressed()]).toEqual([[], "false"]); // nothing was followed on a guess
  });
  it("is told of as lost when it was too long ago to be done now", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); pending.put("star:1"); vi.setSystemTime(Date.now() + 16 * 60_000);
    mount(<><StarButton id="1" count={0} initial={false} signedIn /><Shortcuts /></>); await sees(said, LOST); expect(asked).toEqual([]);
  });
  it("has its answer at the bottom of the screen when a key pressed the star, also over a PDF in full screen", async () => {
    mount(<StarButton id="1" count={0} initial={false} signedIn={false} big />); await press(/Star/); // as the key does: a press that no finger made
    await sees(() => box.querySelector("a[href^='/sign-in']")?.closest(".by-key") !== null && !!box.querySelector("a[href^='/sign-in']"), true);
    sessionStorage.clear(); mount(<div key="in"><StarButton id="1" count={0} initial={false} signedIn big /><Shortcuts /></div>); await sees(said, ""); await new Promise((r) => setTimeout(r, 50)); /* until it listens */ await press(/Star/); await sees(said, "Starred");
  });
});

describe("a comment that its writer changes", async () => {
  const { Discussion } = await import("../src/components/discussion"), { QuotingProvider } = await import("../src/components/quoting");
  const c: ThreadComment = { id: "c1", depth: 0, body: "First words", anchor: null, quote: null, quoteChecked: false, page: null, votes: 0, createdAt: new Date().toISOString(), editedAt: null, removed: null, author: { name: "Ana", handle: "ana", imageUrl: null, staff: false, namesake: false }, mine: true, voted: false };
  const page = (c: ThreadComment) => <QuotingProvider><Discussion paperId="1" thread={{ items: [c], count: 1, page: 1, pages: 1, order: "oldest" }} viewer={{ open: true, signedIn: true, isAdmin: false }} /></QuotingProvider>;
  const text = () => box.querySelector("li p")?.textContent;
  it("shows the new words once they are saved, not the old ones until the page has refreshed", async () => {
    mount(page(c)); await press(/^Edit$/); await sees(() => !!box.querySelector("li textarea"), true);
    const field = box.querySelector<HTMLTextAreaElement>("li textarea")!;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(field, "Second words "); field.dispatchEvent(new Event("input", { bubbles: true }));
    await press(/^Save$/); await answer(1, { ok: true });
    await sees(() => [text(), refreshed], ["Second words", 1]);
    mount(page({ ...c, body: "Words from the server" }));
    await sees(text, "Words from the server");
  });
  it("is gone once the server has deleted it, and stays when it has not", async () => {
    mount(page(c)); await press(/^Delete$/); await press(/Delete comment/); await answer(1, { ok: false, error: "No." });
    await sees(() => [text(), box.querySelector("li [role=status]")?.textContent], ["First words", "No."]);
    await press(/Delete comment/); await answer(2, { ok: true });
    await sees(() => [text(), box.textContent!.includes("Ana")], ["The writer deleted this comment.", false]);
  });
});

describe("a reader's own notes", async () => {
  const { Notes } = await import("../src/components/notes"), { QuotingProvider } = await import("../src/components/quoting"), { noteSaved } = await import("../src/components/own-notes");
  const n = { id: "n1", paperId: "1", anchor: null, quote: null, page: null, nth: 0, note: "My note", createdAt: "2025-01-01T00:00:00.000Z", current: null };
  const page = (notes: (typeof n)[]) => <QuotingProvider><Notes paperId="1" notes={notes} /></QuotingProvider>, listed = () => [...box.querySelectorAll("li p")].map((p) => p.textContent);
  it("go as soon as they are deleted, and new ones come only on their own paper", async () => {
    mount(page([n])); await sees(listed, ["My note"]); await press(/^Delete$/); await sees(() => !!button(/Keep it/), true); await press(/^Delete$/); await answer(1, { ok: true });
    await sees(listed, []);
    noteSaved({ ...n, id: "n2", note: "Here" }); noteSaved({ ...n, id: "n3", paperId: "2", note: "Elsewhere" });
    await sees(listed, ["Here"]);
    // A page opened later starts from what the server says.
    mount(null); await sees(() => box.textContent, ""); mount(page([])); await sees(() => box.textContent!.includes("Your notes"), true);
    expect(listed()).toEqual([]);
  });
});
