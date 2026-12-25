"use client";
import { ChevronDown, ChevronUp, CornerUpLeft, Download, List, Maximize, MessageSquare, Minimize, Minus, MoveHorizontal, MoveVertical, PanelRight, Plus, Search, X } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { plural } from "@/lib/format";
import type { Note } from "@/lib/notes";
import { firstFrom, fold, hits, plain, type Hit } from "@/lib/pdf-find";
import { outlineOf, type Heading, type Target } from "@/lib/outline";
import { linksOf, pageIn, type PdfLink } from "@/lib/pdf-links";
import type { PdfMark } from "@/lib/social";
import { typing } from "./client";
import { drawNote } from "./notes";
import { useOwnNotes } from "./own-notes";
import { useFolded } from "./panels";
import { Links, useSelectOver } from "./pdf-links";
import { findQuote, openPanel, places, showQuote } from "./quoting";

type Size = { w: number; h: number };
/** `found` is false when the quoted words are not on the page. The comment is then shown at its top, and nothing is shaded. */
type Spot = { y: number; ids: string[]; found: boolean };
const NONE: PdfMark[] = [], NO_NOTES: Note[] = [];

const worker = () => new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
const library = () => import("pdfjs-dist").then((pdfjs) => { pdfjs.GlobalWorkerOptions.workerSrc ||= worker(); return pdfjs; });
// Both parts of the reading code are large, so they load side by side, and as soon as this file does.
if (typeof window !== "undefined") { void library().catch(() => {}); void fetch(worker()).catch(() => {}); }

/** The first requests bring the start of the file and its end, where the list of its parts is. The rest comes in pieces, when a page needs them, so page 1 does not wait for the whole file. */
const HEAD = 256 * 1024, PIECE = 128 * 1024;
async function piece(src: string, range: string, signal: AbortSignal) {
  for (let tries = 1; ; tries++) try {
    const r = await fetch(src, { headers: { Range: `bytes=${range}` }, signal });
    if (!r.ok) throw new Error(`The PDF answered ${r.status}`);
    return { bytes: new Uint8Array(await r.arrayBuffer()), total: Number(r.headers.get("content-range")?.split("/")[1]) || 0 };
  } catch (e) { if (signal.aborted || tries === 3) throw e; await new Promise((ok) => setTimeout(ok, 400 * tries)); }
}
async function open(src: string, signal: AbortSignal, failed: (e: unknown) => void) {
  const end = piece(src, `-${PIECE}`, signal).catch(() => null);
  const [pdfjs, head] = await Promise.all([library(), piece(src, `0-${HEAD - 1}`, signal)]);
  const shared = { cMapUrl: "/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdfjs/standard_fonts/", wasmUrl: "/pdfjs/wasm/" };
  if (head.bytes.length >= head.total) return pdfjs.getDocument({ ...shared, data: head.bytes });
  const range = new pdfjs.PDFDataRangeTransport(head.total, head.bytes);
  const get = async (from: number, to: number) => {
    const last = to >= head.total && head.total - from <= PIECE ? await end : null;
    return last?.total === head.total ? last.bytes.slice(last.bytes.length - (head.total - from)) : (await piece(src, `${from}-${to - 1}`, signal)).bytes;
  };
  range.requestDataRange = (from, to) => { get(from, to).then((bytes) => range.onDataRange(from, bytes), (e) => { if (!signal.aborted) failed(e); }); };
  return pdfjs.getDocument({ ...shared, range, rangeChunkSize: PIECE, disableAutoFetch: true, disableStream: true });
}

/** Passages readers commented on are shaded, on whichever pages are drawn, and so is what the search found. */
const shade = (name: "noted" | "found" | "found-now") => { if (typeof Highlight === "undefined") return null; let h = CSS.highlights.get(name); if (!h) CSS.highlights.set(name, (h = new Highlight())); return h; };

/** One comment, or several close together, as a button in the margin. */
function Markers({ spots }: { spots: Spot[] }) {
  const router = useRouter(), path = usePathname();
  const show = (id: string) => {
    openPanel("discussion");
    const el = document.getElementById(`c-${id}`);
    if (!el) return router.push(`${path}?comment=${id}#c-${id}`);
    history.replaceState(history.state, "", `#c-${id}`);
    el.scrollIntoView({ block: "center" });
    el.querySelector("a, button")?.closest("li")?.animate?.([{ background: "var(--green-soft)" }, { background: "transparent" }], 1600);
  };
  return <>{spots.map((s) => <button key={s.ids[0]} type="button" data-marker onClick={() => show(s.ids[0])} aria-label={`Show ${s.ids.length > 1 ? `the ${plural(s.ids.length, "comment")}` : "the comment"} on this ${s.found ? "passage" : "page"}`} style={{ top: s.y }} className="absolute right-1 z-[2] inline-flex min-h-7 min-w-7 items-center justify-center gap-1 rounded-full border border-[#13773a] bg-white px-1.5 text-xs font-bold text-[#13773a] shadow-sm shadow-black/20 hover:bg-[#13773a] hover:text-white pointer-coarse:min-h-11 pointer-coarse:min-w-11"><MessageSquare size={14} aria-hidden />{s.ids.length > 1 && s.ids.length}</button>)}</>;
}

/** On the white of the page, so its colours are the same in the dark. */
function PageProblem({ n, file, retry }: { n: number; file: string; retry: (n: number) => void }) {
  const look = "inline-flex min-h-9 items-center rounded-full border border-[#13773a] px-4 text-sm font-semibold text-[#13773a] hover:bg-[#13773a] hover:text-white pointer-coarse:min-h-11";
  return <div role="alert" className="absolute inset-x-0 top-0 z-[2] px-4 py-14 text-center text-[#16203a]"><p>Page {n} did not load.</p><p className="mt-3 flex flex-wrap justify-center gap-2"><button type="button" className={look} onClick={() => retry(n)}>Try again</button><a className={look} href={file}>Open the file</a></p></div>;
}

function Page({ doc, n, scale, size, first, eager, stalled, file, marks, notes, words, now, onReady, retry, follow }: { /** Goes to where a link inside the file leads. */ follow: (to: Target) => void; doc: PDFDocumentProxy; n: number; scale: number; size: Size; /** Drawn before any other. */ first: boolean; eager: boolean; /** Part of the file did not arrive, so a page still waiting would wait for ever. */ stalled: boolean; file: string; marks: PdfMark[]; notes: Note[]; /** What the reader searches for, */ words: string; /** and which of its places on this page they are at. */ now: number | null; onReady: (n: number, words: boolean) => void; retry: (n: number) => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), layer = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(first), [own, setOwn] = useState(size), [drawn, setDrawn] = useState(false), [text, setText] = useState(0), [spots, setSpots] = useState<Spot[]>([]);
  const [bad, setBad] = useState(false), [wordless, setWordless] = useState<string | null>(null), [links, setLinks] = useState<PdfLink[]>([]);
  const go = near && (first || eager);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "1200px 0px" });
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!go) return;
    let stop = false, cancel = () => {};
    setBad(false);
    (async () => {
      const [{ TextLayer }, page] = await Promise.all([library(), doc.getPage(n)]);
      if (stop) return;
      const base = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale }), dpr = Math.min(devicePixelRatio || 1, 2);
      setOwn({ w: base.width, h: base.height });
      const c = canvas.current!, t = layer.current!;
      c.width = Math.floor(viewport.width * dpr); c.height = Math.floor(viewport.height * dpr);
      const drawing = page.render({ canvas: c, viewport, transform: [dpr, 0, 0, dpr, 0, 0] });
      t.replaceChildren();
      cancel = () => drawing.cancel();
      // A page can be seen when its words cannot be read, so one failing does not hide the other.
      const read = (async () => {
        const words = new TextLayer({ textContentSource: page.streamTextContent(), container: t, viewport });
        cancel = () => { drawing.cancel(); words.cancel(); };
        await words.render();
        return t.textContent!.trim() ? null : "This page is an image, so its words cannot be selected or quoted.";
      })().catch((e) => { if (!stop) console.error(e); return "The words of this page could not be read, so they cannot be selected or quoted."; });
      await drawing.promise;
      if (!stop) setDrawn(true);
      const problem = await read;
      if (!stop) { setWordless(problem); setText((x) => x + 1); onReady(n, !problem); }
    })().catch((e) => { if (!stop && e?.name !== "RenderingCancelledException" && e?.name !== "AbortException") { console.error(e); setBad(true); onReady(n, false); } });
    return () => { stop = true; cancel(); };
  }, [go, doc, n, scale, onReady]);
  // They are the same at every size, so they are read once, and only when the page is there to be seen.
  useEffect(() => {
    if (!drawn) return;
    let stop = false;
    doc.getPage(n).then(async (page) => linksOf(doc, await page.getAnnotations({ intent: "display" }), page.getViewport({ scale: 1 }))).then((all) => { if (!stop) setLinks(all); }, (e) => { if (!stop) console.error(e); });
    return () => { stop = true; };
  }, [drawn, doc, n]);
  // The words are placed by now, so each quote can be found among them.
  useEffect(() => {
    if (!text || !marks.length) return setSpots([]);
    const all = shade("noted"), mine: Range[] = [], top = box.current!.getBoundingClientRect().top, found: Spot[] = [];
    for (const m of marks) {
      const r = findQuote(layer.current!, m.quote);
      if (r) { mine.push(r); all?.add(r); }
      const y = r ? Math.max(4, r.getBoundingClientRect().top - top - 4) : 4, near = found.find((s) => Math.abs(s.y - y) < 34);
      if (near) { near.ids.push(m.id); near.found &&= !!r; } else found.push({ y, ids: [m.id], found: !!r });
    }
    setSpots(found);
    return () => mine.forEach((r) => all?.delete(r));
  }, [text, marks]);
  useEffect(() => {
    if (!text) return;
    const off = notes.flatMap((x) => { const r = findQuote(layer.current!, x.quote!, x.nth); return r ? [drawNote(x, r)] : []; });
    return () => off.forEach((f) => f());
  }, [text, notes]);
  useEffect(() => {
    if (!text || !words) return;
    const all = shade("found"), one = shade("found-now"), found = places([layer.current!], words, Infinity, plain), here = now === null ? undefined : found[now];
    found.forEach((r) => (r === here ? one : all)?.add(r));
    return () => found.forEach((r) => { all?.delete(r); one?.delete(r); });
  }, [text, words, now]);
  const lost = bad || (stalled && go && !drawn);
  return <>
    <div ref={box} data-page={n} aria-label={`Page ${n}`} role="group" className={`relative mx-auto mb-4 bg-white shadow-sm shadow-ink/20 ${drawn || lost ? "" : "pdf-wait"}`} style={{ width: own.w * scale, height: own.h * scale, ["--total-scale-factor" as string]: scale }}>
      <canvas ref={canvas} className="absolute inset-0 size-full" /><div ref={layer} className="textLayer" /><Links links={links} go={follow} />{lost ? <PageProblem n={n} file={file} retry={retry} /> : <Markers spots={spots} />}
    </div>
    {wordless && !lost && <p className="mx-auto -mt-2 mb-4 text-sm text-muted">{wordless}</p>}
  </>;
}

/** Type a number and press Enter to go to that page. */
function PageBox({ page, pages, go }: { page: number; pages: number; go: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const done = () => { const n = Number(text); if (text && Number.isInteger(n)) go(Math.min(pages, Math.max(1, n))); setText(null); };
  return <form className="flex items-center gap-1.5 whitespace-nowrap tabular-nums" onSubmit={(e) => { e.preventDefault(); done(); e.currentTarget.querySelector("input")!.blur(); }}>
    <label htmlFor="pdf-page" className="max-sm:sr-only">Page</label>
    <input id="pdf-page" inputMode="numeric" autoComplete="off" value={text ?? page} placeholder={String(page)} onFocus={() => setText("")} onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 4))} onBlur={() => setText(null)} onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.blur(); }} className="field h-8 min-h-0 w-12 px-1 py-0 text-center pointer-coarse:h-11" /> of {pages}
  </form>;
}

/** The publisher's own list of contents. It stands beside the pages of a wide screen, and elsewhere over the bottom of them, where a choice closes it. */
function Contents({ items, page, go, close }: { items: Heading[]; page: number; go: (h: Heading) => void; close: () => void }) {
  const box = useRef<HTMLElement>(null);
  // It opens at the part that is being read.
  useEffect(() => { const el = box.current!, at = items.findLastIndex((h) => h.page <= page), b = el.querySelectorAll<HTMLElement>("li button")[Math.max(0, at)]; if (b) { el.scrollTop = b.offsetTop - el.clientHeight / 3; b.focus({ preventScroll: true }); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <nav ref={box} id="pdf-contents" aria-label="Contents of this PDF" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } }} className="overflow-y-auto text-sm max-[90rem]:fixed max-[90rem]:bottom-0 max-[90rem]:left-0 max-[90rem]:z-30 max-[90rem]:max-h-[60dvh] max-[90rem]:w-full max-[90rem]:rounded-t-2xl max-[90rem]:border max-[90rem]:border-rule max-[90rem]:bg-card max-[90rem]:px-3 max-[90rem]:pb-4 max-[90rem]:shadow-lg sm:max-[90rem]:w-96 min-[90rem]:sticky min-[90rem]:top-[calc(var(--head)+3.5rem)] min-[90rem]:max-h-[calc(100dvh-var(--head)-4.5rem)]">
    <div className="sticky top-0 flex items-center justify-between bg-card py-1 min-[90rem]:bg-paper"><p className="text-sm font-bold">Contents</p><button type="button" className="quiet -mr-1 px-1.5" aria-label="Close the contents" onClick={close}><X size={16} aria-hidden /></button></div>
    <ol>{items.map((h, i) => <li key={i}><button type="button" onClick={() => go(h)} style={{ paddingLeft: `${0.375 + Math.min(h.depth, 3) * 0.75}rem` }} className={`flex w-full items-baseline justify-between gap-2 rounded-md py-1 pr-1.5 text-left leading-snug hover:bg-sunk hover:text-ink pointer-coarse:min-h-11 pointer-coarse:items-center ${h.depth ? "text-soft" : "font-semibold"}`}><span className="min-w-0 break-words">{h.title}</span><span className="shrink-0 text-xs font-normal text-muted tabular-nums"><span className="sr-only">page </span>{h.page}</span></button></li>)}</ol>
  </nav>;
}

/** What the search has read of each open file, so that closing it and opening it again does not start over. */
const readings = new WeakMap<PDFDocumentProxy, { read: string[]; lost: number }>();

/** Searches the words of every page, also of those that are not drawn yet. */
function Finder({ doc, page, show, close }: { doc: PDFDocumentProxy; page: number; show: (words: string, hit: Hit | null) => void; close: () => void }) {
  const kept = readings.get(doc);
  const [text, setText] = useState(""), [read, setRead] = useState<string[]>(kept?.read ?? []), [lost, setLost] = useState(kept?.lost ?? 0), [at, setAt] = useState<Hit | null>(null);
  const from = useRef(page), box = useRef<HTMLInputElement>(null), words = fold(text), pages = doc.numPages;
  useEffect(() => {
    let stop = false;
    (async () => {
      const all = [...(readings.get(doc)?.read ?? [])];
      let missing = readings.get(doc)?.lost ?? 0;
      for (let n = all.length + 1; n <= pages && !stop; n++) {
        const t = await doc.getPage(n).then((p) => p.getTextContent()).then((c) => fold(c.items.map((x) => ("str" in x ? x.str : "")).join("")), (e) => { console.error(e); return null; });
        if (stop) return;
        if (t === null) setLost(++missing);
        all.push(t ?? ""); readings.set(doc, { read: [...all], lost: missing }); setRead([...all]);
      }
    })();
    return () => { stop = true; };
  }, [doc, pages]);
  // One letter stands almost everywhere, so the search starts at two.
  const found = useMemo(() => (words.length > 1 ? hits(read, words) : []), [read, words]), done = read.length === pages;
  const go = useCallback((h: Hit | null) => { setAt(h); show(text, h); }, [show, text]);
  useEffect(() => { if (!at) { const h = firstFrom(found, from.current, read.length, pages); if (h) go(h); } }, [at, found, read.length, pages, go]);
  const n = at ? found.findIndex((h) => h.page === at.page && h.nth === at.nth) : -1;
  const step = (by: number) => { if (found.length) go(found[(n + by + found.length) % found.length]); };
  const empty = done && !read.some(Boolean);
  const said = empty ? (lost ? "The words could not be read" : "This PDF has no words to search, only images") : words.length < 2 ? "" : found.length ? `${n + 1} of ${found.length}${done ? "" : "+"}` : done ? `Not found${lost ? `. ${plural(lost, "page")} could not be read` : ""}` : "Searching";
  return <form role="search" aria-label="Search in this PDF" className="flex min-h-8 items-center gap-1 sm:mt-1.5" onSubmit={(e) => { e.preventDefault(); step(1); }} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } else if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); step(-1); } }}>
    <input ref={box} id="pdf-find" type="text" autoFocus autoComplete="off" maxLength={100} aria-label="Search in this PDF" placeholder="Search in this PDF" value={text} className="field h-8 min-w-0 flex-1 py-0 pointer-coarse:h-11"
      onChange={(e) => { if (!at) from.current = page; setText(e.target.value); setAt(null); show(e.target.value, null); }} />
    <span role="status" className="shrink-0 px-1 tabular-nums">{said}</span>
    <button type="button" className="quiet px-1.5" aria-label="Previous match" disabled={!found.length} onClick={() => step(-1)}><ChevronUp size={17} aria-hidden /></button>
    <button className="quiet px-1.5" aria-label="Next match" disabled={!found.length}><ChevronDown size={17} aria-hidden /></button>
    <button type="button" className="quiet px-1.5" aria-label="Close the search" onClick={close}><X size={17} aria-hidden /></button>
  </form>;
}

/** `hit` is which of the places to go to, for words that were searched for. */
type Goal = { page: number | null; quote: string | null; nth?: number; hit?: number; /** How far down the page, from 0 to 1. */ part?: number };
const ZOOM = { min: 0.6, max: 2.6, step: 0.2 };
/** Which spot of the PDF to keep in place: the middle of the screen, or where a finger tapped. */
type Place = { page: number; /** From 0 to 1 down the page. None is its top. */ part: number | null; /** Where on the screen it was. The middle, unless given. */ y?: number; /** The same across. */ x?: { part: number; at: number } };
/** The most pixels a page is wide before the reader makes it larger. Beyond that its lines are long, and less than half of it is on the screen. Without the column beside it, it may be wider. */
const WIDEST = { beside: 960, alone: 1232 };
/** Where the contents stand beside the pages, which have at least 700 pixels then. Elsewhere they open over them. */
const CONTENTS_BESIDE = "(width >= 90rem)";
/** What stands above a page: the bar, and the space around it. */
const BAR = 64;
/** The height of the header of the site, in pixels. */
const headHeight = () => { const s = getComputedStyle(document.documentElement); return parseFloat(s.getPropertyValue("--head")) * parseFloat(s.fontSize); };
/** Without the header of the site and of the paper. The page keeps scrolling as before, so nothing in the reader has to know. It also does something where a browser has no full screen. */
const fill = (on: boolean) => { document.documentElement.toggleAttribute("data-full", on); };
/** Without the header of the site and the buttons at the bottom, which only a phone does. Not the same as full screen: they come back with the first scroll up. */
const tuck = (on: boolean) => { document.documentElement.toggleAttribute("data-reading", on); };
/** As close as a double tap comes. */
const CLOSE_UP = 2;

export function PdfReader({ paperId, src, file, name, start, marks = NONE, notes: listed = NO_NOTES }: { paperId: string; src: string; /** Where the publisher keeps it. */ file: string; /** What a downloaded copy is called. */ name: string; start: { page: number | null; quote: string | null; nth?: number } | null; marks?: PdfMark[]; /** The reader's own. */ notes?: Note[] }) {
  const notes = useOwnNotes(listed, paperId);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false), [stalled, setStalled] = useState(false), [round, setRound] = useState(0);
  const [zoomed, setZoom] = useState<number | "page">(1);
  const [width, setWidth] = useState(0), [tall, setTall] = useState(0);
  const [full, setFull] = useState(false), [outline, setOutline] = useState<Heading[]>([]), [contents, setContents] = useState(false);
  const { folded, fold } = useFolded();
  const [page, showPage] = useState(1), here = useRef(1); // two quick presses of a key come before the first has been drawn
  const setPage = useCallback((n: number) => { here.current = n; showPage(n); }, []);
  const [eager, setEager] = useState(false);
  const [finding, setFinding] = useState(false), [search, setSearch] = useState<{ words: string; at: Hit | null }>({ words: "", at: null });
  const wrap = useRef<HTMLDivElement>(null);
  useSelectOver(wrap);
  /** Where the reader was before a link inside the file took them elsewhere, until they are there again. */
  const [back, setBack] = useState<Place | null>(null), gone = useRef(false);
  useEffect(() => { if (!back) return; if (page !== back.page) gone.current = true; else if (gone.current) setBack(null); }, [page, back]);
  // A new size keeps the line the reader was on in the middle of the screen.
  const spot = useRef<Place | null>(null);
  const place = useCallback((): Place | null => {
    const r = wrap.current?.querySelector(`[data-page="${here.current}"]`)?.getBoundingClientRect();
    return r && scrollY > 0 ? { page: here.current, part: (innerHeight / 2 - r.top) / r.height } : null;
  }, []);
  const keep = useCallback(() => { spot.current ??= place(); }, [place]);
  const restore = useCallback((at: Place | null) => {
    const el = at && wrap.current?.querySelector(`[data-page="${at.page}"]`), r = el?.getBoundingClientRect();
    if (at?.part === null) el?.scrollIntoView({ block: "start", behavior: "instant" });
    else if (at && r) {
      scrollBy({ top: r.top + at.part * r.height - (at.y ?? innerHeight / 2), behavior: "instant" });
      if (at.x) wrap.current!.scrollLeft += r.left + at.x.part * r.width - at.x.at;
    }
  }, []);
  const wanted = useRef<Goal | null>(start), ready = useRef(new Set<number>()), [first, setFirst] = useState(start?.page ?? 1);
  // The reader comes back to the page in the address, which the server has not seen when the browser kept the page they left.
  useEffect(() => {
    const n = pageIn(new URLSearchParams(location.search).get("page"));
    if (n && n !== start?.page) { wanted.current = { page: n, quote: null }; setFirst(n); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const byPage = useMemo(() => { const m = new Map<number, PdfMark[]>(); for (const x of marks) m.set(x.page, [...(m.get(x.page) ?? []), x]); return m; }, [marks]);
  const notesByPage = useMemo(() => { const m = new Map<number, Note[]>(); for (const x of notes) if (x.anchor === "pdf" && x.quote && x.page) m.set(x.page, [...(m.get(x.page) ?? []), x]); return m; }, [notes]);

  useEffect(() => {
    const stop = new AbortController();
    let close = () => {}, opened = false;
    // Once the file is open, a missing piece only affects the pages that need it.
    const fail = (e: unknown) => { if (!stop.signal.aborted) { console.error(e); (opened ? setStalled : setFailed)(true); } };
    (async () => {
      const task = await open(src, stop.signal, fail);
      close = () => void task.destroy();
      if (stop.signal.aborted) return close();
      const d = await task.promise, v = (await d.getPage(1)).getViewport({ scale: 1 });
      if (!stop.signal.aborted) { opened = true; setSize({ w: v.width, h: v.height }); setDoc(d); }
    })().catch(fail);
    return () => { stop.abort(); close(); };
  }, [src, round]);
  /** Opens the file afresh, because the reading library keeps a page's failure. The reader stays at page `n`. */
  const retry = useCallback((n: number) => {
    wanted.current = { page: n, quote: null }; ready.current.clear();
    setFirst(n); setEager(false); setStalled(false); setFailed(false); setDoc(null); setRound((x) => x + 1);
  }, []);
  /** Leaves full screen when another part of the page takes the place of the PDF. */
  const away = useRef(() => {});
  useEffect(() => {
    // It has no width while a phone shows another part. A new one keeps the reader's place, which the pages still hold here.
    let last = 0;
    const o = new ResizeObserver(([e]) => { const w = e.contentRect.width; if (!w) { tuck(false); if (document.documentElement.hasAttribute("data-full")) away.current(); } if (!w || w === last) return; if (last) keep(); last = w; setWidth(w); });
    o.observe(wrap.current!);
    return () => o.disconnect();
  }, [keep]);
  useEffect(() => {
    const measure = () => setTall(innerHeight - headHeight() - BAR);
    measure(); addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [full]);
  // The list is wanted after the first page, which it would otherwise keep waiting.
  useEffect(() => {
    if (!doc || !eager) return;
    let stop = false;
    outlineOf(doc).then((o) => { if (!stop) setOutline(o); }, (e) => { if (!stop) console.error(e); });
    return () => { stop = true; };
  }, [doc, eager]);
  const leave = useCallback((at: Place | null) => {
    spot.current = at; fill(false); setFull(false);
    // The browser goes back to where the page was before full screen, a moment after it has left.
    const again = () => requestAnimationFrame(() => requestAnimationFrame(() => restore(at)));
    if (document.fullscreenElement) void document.exitFullscreen().then(again, () => {}); else again();
  }, [restore]);
  useEffect(() => { away.current = () => leave(null); }, [leave]);
  useEffect(() => {
    let last = scrollY;
    const moved = () => {
      const by = scrollY - last;
      if (Math.abs(by) < 10) return;
      last = scrollY;
      tuck(by > 0 && scrollY > 160 && !!wrap.current?.offsetParent && matchMedia("(width < 48rem)").matches);
    };
    // Someone who goes there with a keyboard has to see where they are.
    const reached = (e: FocusEvent) => { if ((e.target as Element).closest?.("body > header, .actions")) tuck(false); };
    addEventListener("scroll", moved, { passive: true }); document.addEventListener("focusin", reached);
    return () => { removeEventListener("scroll", moved); document.removeEventListener("focusin", reached); tuck(false); };
  }, []);
  const enter = () => { keep(); fill(true); setFull(true); void document.documentElement.requestFullscreen?.().catch(() => {}); };
  useEffect(() => {
    if (!full) return;
    // A browser that has full screen takes the Escape key itself, and then says that it has left.
    let last = place();
    const moved = () => { if (document.fullscreenElement) last = place(); }, left = () => { if (!document.fullscreenElement) leave(last); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.fullscreenElement && !document.querySelector("dialog[open]")) leave(place()); };
    addEventListener("scroll", moved, { passive: true }); document.addEventListener("fullscreenchange", left); document.addEventListener("keydown", key);
    return () => { removeEventListener("scroll", moved); document.removeEventListener("fullscreenchange", left); document.removeEventListener("keydown", key); };
  }, [full, leave, place]);
  useEffect(() => () => { fill(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }, []);

  const mark = useCallback(() => {
    const w = wanted.current;
    if (!w?.page || !ready.current.has(w.page)) return;
    const el = wrap.current?.querySelector(`[data-page="${w.page}"] .textLayer`);
    if (el && w.quote && w.hit !== undefined) {
      const at = places([el], w.quote, w.hit + 1, plain)[w.hit]?.startContainer.parentElement;
      if (!at) return; // the page is being drawn again, and says so when it is done
      at.scrollIntoView({ block: "center", inline: "nearest" });
    } else if (el && w.quote) showQuote(el, w.quote, w.nth);
    wanted.current = null;
  }, []);
  const goto = useCallback((w: Goal) => {
    wanted.current = w;
    if (w.page) setPage(w.page);
    const el = wrap.current?.querySelector(`[data-page="${w.page}"]`), r = w.part ? el?.getBoundingClientRect() : null;
    if (r) scrollBy({ top: r.top + w.part! * r.height - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) - 8 }); else el?.scrollIntoView({ block: "start" });
    mark();
  }, [mark, setPage]);
  const onReady = useCallback((n: number, words: boolean) => { if (words) { ready.current.add(n); mark(); } setEager(true); }, [mark]);
  useEffect(() => {
    const on = (e: Event) => { openPanel("pdf"); goto((e as CustomEvent).detail); };
    addEventListener("pdf:goto", on);
    return () => removeEventListener("pdf:goto", on);
  }, [goto]);
  useEffect(() => { const w = wanted.current; if (doc && width && w) goto(w.page && w.page > doc.numPages ? { page: doc.numPages, quote: null } : w); }, [doc, width, goto]);
  // The page stands in the address, so that it can be kept, sent and loaded again. Page 1 is what the address means without it, unless it names a comment or a note.
  const opened = useRef(first);
  useEffect(() => {
    if (!doc) return;
    const t = setTimeout(() => {
      const url = new URL(location.href), q = url.searchParams, n = here.current;
      if (!wrap.current?.offsetParent || q.get("page") === String(n) || (!q.has("page") && n === opened.current)) return;
      if (n === 1 && !q.has("comment") && !q.has("note")) q.delete("page"); else q.set("page", String(n));
      opened.current = 0;
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    }, 300);
    return () => clearTimeout(t);
  }, [doc, page]);
  useEffect(() => {
    if (!doc) return;
    // Two quick moves can arrive together, and then not in the order they happened.
    const o = new IntersectionObserver((es) => { for (const e of [...es].sort((a, b) => a.time - b.time)) if (e.isIntersecting) setPage(Number((e.target as HTMLElement).dataset.page)); }, { rootMargin: "-45% 0px -50% 0px" });
    wrap.current?.querySelectorAll("[data-page]").forEach((p) => o.observe(p));
    return () => o.disconnect();
  }, [doc, width, setPage]);

  const fit = size && width ? Math.min(width, folded ? WIDEST.alone : WIDEST.beside) / size.w : 1, whole = size && tall > 0 ? Math.min(1, tall / (size.h * fit)) : 1, zoom = zoomed === "page" ? whole : zoomed;
  const resize = useCallback((to: (z: number) => number) => { keep(); setZoom(Math.round(Math.min(ZOOM.max, Math.max(ZOOM.min, to(zoom))) * 10) / 10); }, [keep, zoom]);
  /** One whole page on the screen, from its top. */
  const fitPage = () => { spot.current = { page: here.current, part: null }; setZoom("page"); };
  useLayoutEffect(() => {
    restore(spot.current);
    spot.current = null;
  }, [zoom, zoomed, fit, full, restore]);
  // Two taps on the same spot bring it closer, and two more go back to the width of the screen.
  const tapped = useRef({ at: 0, x: 0, y: 0 });
  const tap = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch" || !e.isPrimary || (e.target as Element).closest("a, button")) return;
    const was = tapped.current, now = performance.now(), { clientX: x, clientY: y } = e;
    if (now - was.at > 300 || Math.hypot(x - was.x, y - was.y) > 30) { tapped.current = { at: now, x, y }; return; }
    tapped.current = { at: 0, x: 0, y: 0 };
    const el = (e.target as Element).closest<HTMLElement>("[data-page]"), r = el?.getBoundingClientRect();
    if (!el || !r) return;
    spot.current = { page: Number(el.dataset.page), part: (y - r.top) / r.height, y, x: { part: (x - r.left) / r.width, at: x } };
    setZoom(zoom > 1.05 ? 1 : CLOSE_UP);
  };
  const pages = doc?.numPages ?? 0, turn = useCallback((by: number) => { const n = here.current + by; if (n >= 1 && n <= pages) goto({ page: n, quote: null }); }, [pages, goto]);
  const show = useCallback((words: string, at: Hit | null) => { setSearch({ words, at }); if (at) goto({ page: at.page, quote: words, hit: at.nth }); }, [goto]);
  const find = () => { setFinding(true); requestAnimationFrame(() => document.querySelector<HTMLInputElement>("#pdf-find")?.select()); };
  const closeContents = () => { setContents(false); requestAnimationFrame(() => document.querySelector<HTMLElement>("#pdf-outline")?.focus({ preventScroll: true })); };
  const to = useCallback(async ({ page: n, top }: Target) => {
    const view = top === null ? null : await doc!.getPage(n).then((p) => p.getViewport({ scale: 1 }), () => null), y = view ? view.convertToViewportPoint(0, top!)[1] / view.height : 0;
    goto({ page: n, quote: null, part: y > 0.02 && y < 1 ? y : undefined });
  }, [doc, goto]);
  const toHeading = (h: Heading) => { if (!matchMedia(CONTENTS_BESIDE).matches) closeContents(); void to(h); };
  const follow = useCallback((t: Target) => { gone.current = false; setBack(place() ?? { page: here.current, part: null }); void to(t); }, [place, to]);
  const closeFind = () => { setFinding(false); setSearch({ words: "", at: null }); requestAnimationFrame(() => document.querySelector<HTMLElement>("#pdf-search")?.focus({ preventScroll: true })); };
  useEffect(() => {
    if (!doc) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || !wrap.current?.offsetParent || document.querySelector("dialog[open]")) return;
      // The browser's own search sees only the pages that are drawn. A second Ctrl F still opens it.
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f" && !e.shiftKey && document.activeElement?.id !== "pdf-find") { e.preventDefault(); return find(); }
      if (e.ctrlKey || e.metaKey || typing(e.target) || (e.key.startsWith("Arrow") && (e.target as Element).closest?.("[role=tab]"))) return;
      const act = { ArrowRight: () => turn(1), ArrowLeft: () => turn(-1), j: () => turn(1), k: () => turn(-1), "+": () => resize((z) => z + ZOOM.step), "=": () => resize((z) => z + ZOOM.step), "-": () => resize((z) => z - ZOOM.step), "0": () => resize(() => 1), "9": fitPage, f: () => (full ? leave(place()) : enter()), o: () => outline.length && (contents ? closeContents() : setContents(true)), h: () => matchMedia("(width >= 64rem)").matches && fold(!folded) }[e.key];
      if (act && !(e.shiftKey && e.key.startsWith("Arrow"))) { e.preventDefault(); act(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });

  const shown = !failed && doc && size && width > 0;
  return (
    <div>
      <div className="reader-bar sticky top-[calc(var(--head)+2.75rem)] z-10 mb-2 border-b border-rule bg-paper py-1 text-sm text-muted lg:top-(--head)">
        <div className={`flex min-h-8 items-center justify-between gap-x-1 ${finding ? "max-sm:hidden" : ""}`}>
          {doc ? <div className="flex items-center gap-0.5">
            {outline.length > 0 && <button id="pdf-outline" type="button" className="quiet -ml-2 px-1.5 sm:mr-1" aria-label="Contents" title="Contents (o)" aria-expanded={contents} aria-controls="pdf-contents" onClick={() => (contents ? closeContents() : setContents(true))}><List size={17} aria-hidden /><span className="max-md:hidden">Contents</span></button>}
            <button type="button" className={`quiet px-1.5 max-sm:hidden ${outline.length ? "" : "-ml-2"}`} aria-label="Previous page" disabled={page <= 1} onClick={() => turn(-1)}><ChevronUp size={18} aria-hidden /></button>
            <button type="button" className="quiet mr-1.5 px-1.5 max-sm:hidden" aria-label="Next page" disabled={page >= pages} onClick={() => turn(1)}><ChevronDown size={18} aria-hidden /></button>
            <PageBox page={page} pages={pages} go={(n) => goto({ page: n, quote: null })} />
          </div> : <span role="status">{failed ? "" : "Loading the PDF"}</span>}
          <div className="flex items-center">
            <button id="pdf-search" type="button" className="quiet px-1.5" aria-label="Search in this PDF" aria-expanded={finding} disabled={!doc} onClick={() => (finding ? closeFind() : find())}><Search size={16} aria-hidden /></button>
            {/* On a phone there is room for five, and the file is under Details. */}
            <button type="button" className="quiet px-1.5" aria-label="Zoom out" disabled={zoom <= ZOOM.min} onClick={() => resize((z) => z - ZOOM.step)}><Minus size={16} aria-hidden /></button><span className="w-11 text-center tabular-nums max-sm:hidden">{Math.round(zoom * 100)}%</span><button type="button" className="quiet px-1.5" aria-label="Zoom in" disabled={zoom >= ZOOM.max} onClick={() => resize((z) => z + ZOOM.step)}><Plus size={16} aria-hidden /></button>
            <button type="button" className="quiet px-1.5" aria-label="Fit to the width" title="Fit to the width" disabled={zoomed === 1} onClick={() => resize(() => 1)}><MoveHorizontal size={16} aria-hidden /></button>
            <button type="button" className="quiet px-1.5 max-sm:hidden" aria-label="Fit a whole page" title="Fit a whole page" disabled={zoomed === "page"} onClick={fitPage}><MoveVertical size={16} aria-hidden /></button>
            <button type="button" className="quiet px-1.5 max-sm:-mr-2" aria-label={full ? "Leave full screen" : "Full screen"} title={full ? "Leave full screen" : "Full screen"} onClick={() => (full ? leave(place()) : enter())}>{full ? <Minimize size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}</button>
            <a className="quiet px-1.5 max-lg:-mr-2 max-sm:hidden" href={src} download={name} aria-label="Download the PDF" title="Download the PDF"><Download size={16} aria-hidden /></a>
            <button type="button" className="quiet -mr-2 px-1.5 max-lg:hidden" aria-label={folded ? "Show the summary and discussion" : "Hide the summary and discussion"} title={folded ? "Show the summary and discussion (h)" : "Hide the summary and discussion (h)"} aria-expanded={!folded} aria-controls="beside-pdf" onClick={() => fold(!folded)}><PanelRight size={16} aria-hidden /></button>
          </div>
        </div>
        {finding && doc && <Finder doc={doc} page={page} show={show} close={closeFind} />}
        {back && <button type="button" className="btn absolute top-full left-0 mt-2 bg-card shadow-md shadow-ink/15" onClick={() => { const at = back; setBack(null); wanted.current = null; setPage(at.page); restore(at); }}><CornerUpLeft size={15} aria-hidden />Back to page {back.page}</button>}
      </div>
      <div className={contents ? "min-[90rem]:grid min-[90rem]:grid-cols-[13rem_minmax(0,1fr)] min-[90rem]:items-start min-[90rem]:gap-x-4" : ""}>
      {contents && <Contents items={outline} page={page} go={toHeading} close={closeContents} />}
      <div ref={wrap} data-anchor="pdf" className="touch-manipulation overflow-x-auto" onPointerUp={tap}>
        {failed && <div role="alert" className="py-16 text-center"><p>The PDF did not load.</p><p className="mt-3 flex flex-wrap justify-center gap-2"><button type="button" className="btn" onClick={() => retry(first)}>Try again</button><a className="btn" href={file}>Open the file</a></p></div>}
        {/* The shape of a page stands in until the first one is there. */}
        {!failed && !shown && <div aria-hidden className="pdf-wait mx-auto mb-4 aspect-[210/297] w-full max-w-240 bg-white shadow-sm shadow-ink/20" />}
        {shown && Array.from({ length: doc.numPages }, (_, i) => <Page key={i} doc={doc} n={i + 1} scale={fit * zoom} size={size} first={i + 1 === Math.min(first, doc.numPages)} eager={eager} stalled={stalled} file={file} retry={retry} marks={byPage.get(i + 1) ?? NONE} notes={notesByPage.get(i + 1) ?? NO_NOTES} words={search.words} now={search.at?.page === i + 1 ? search.at.nth : null} onReady={onReady} follow={follow} />)}
      </div>
      </div>
    </div>
  );
}
