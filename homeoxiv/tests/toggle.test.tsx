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
vi.mock("next/navigation", () => ({ usePathname: () => "/paper/1", useRouter: () => ({ push(to: string) { went.push(to); }, replace() {}, refresh() { refreshed++; startTransition(() => new Promise<void>(() => {})); } }) }));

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
