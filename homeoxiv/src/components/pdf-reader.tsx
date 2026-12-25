"use client";
import { MessageSquare, Minus, Plus } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { plural } from "@/lib/format";
import type { Note } from "@/lib/notes";
import type { PdfMark } from "@/lib/social";
import { drawNote } from "./notes";
import { findQuote, openPanel, showQuote } from "./quoting";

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

/** Passages readers commented on are shaded, on whichever pages are drawn. */
const noted = () => { if (typeof Highlight === "undefined") return null; let h = CSS.highlights.get("noted"); if (!h) CSS.highlights.set("noted", (h = new Highlight())); return h; };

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

function Page({ doc, n, scale, size, first, eager, stalled, file, marks, notes, onReady, retry }: { doc: PDFDocumentProxy; n: number; scale: number; size: Size; /** Drawn before any other. */ first: boolean; eager: boolean; /** Part of the file did not arrive, so a page still waiting would wait for ever. */ stalled: boolean; file: string; marks: PdfMark[]; notes: Note[]; onReady: (n: number, words: boolean) => void; retry: (n: number) => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), layer = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(first), [own, setOwn] = useState(size), [drawn, setDrawn] = useState(false), [text, setText] = useState(0), [spots, setSpots] = useState<Spot[]>([]);
  const [bad, setBad] = useState(false), [wordless, setWordless] = useState<string | null>(null);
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
  // The words are placed by now, so each quote can be found among them.
  useEffect(() => {
    if (!text || !marks.length) return setSpots([]);
    const all = noted(), mine: Range[] = [], top = box.current!.getBoundingClientRect().top, found: Spot[] = [];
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
  const lost = bad || (stalled && go && !drawn);
  return <>
    <div ref={box} data-page={n} aria-label={`Page ${n}`} role="group" className={`relative mx-auto mb-4 bg-white shadow-sm shadow-ink/20 ${drawn || lost ? "" : "pdf-wait"}`} style={{ width: own.w * scale, height: own.h * scale, ["--total-scale-factor" as string]: scale }}>
      <canvas ref={canvas} className="absolute inset-0 size-full" /><div ref={layer} className="textLayer" />{lost ? <PageProblem n={n} file={file} retry={retry} /> : <Markers spots={spots} />}
    </div>
    {wordless && !lost && <p className="mx-auto -mt-2 mb-4 text-sm text-muted">{wordless}</p>}
  </>;
}

/** Type a number and press Enter to go to that page. */
function PageBox({ page, pages, go }: { page: number; pages: number; go: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const done = () => { const n = Number(text); if (text && Number.isInteger(n)) go(Math.min(pages, Math.max(1, n))); setText(null); };
  return <form className="flex items-center gap-1.5 tabular-nums" onSubmit={(e) => { e.preventDefault(); done(); e.currentTarget.querySelector("input")!.blur(); }}>
    <label htmlFor="pdf-page">Page</label>
    <input id="pdf-page" inputMode="numeric" autoComplete="off" value={text ?? page} placeholder={String(page)} onFocus={() => setText("")} onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 4))} onBlur={() => setText(null)} onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.blur(); }} className="field h-8 min-h-0 w-12 px-1 py-0 text-center pointer-coarse:h-11" /> of {pages}
  </form>;
}

export function PdfReader({ src, file, start, marks = NONE, notes = NO_NOTES }: { src: string; /** Where the publisher keeps it. */ file: string; start: { page: number | null; quote: string | null; nth?: number } | null; marks?: PdfMark[]; /** The reader's own. */ notes?: Note[] }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false), [stalled, setStalled] = useState(false), [round, setRound] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(1);
  const [eager, setEager] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const wanted = useRef(start), ready = useRef(new Set<number>()), [first, setFirst] = useState(start?.page ?? 1);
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
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    o.observe(wrap.current!);
    return () => o.disconnect();
  }, []);

  const mark = useCallback(() => {
    const w = wanted.current;
    if (!w?.page || !ready.current.has(w.page)) return;
    const el = wrap.current?.querySelector(`[data-page="${w.page}"] .textLayer`);
    if (el && w.quote) showQuote(el, w.quote, w.nth);
    wanted.current = null;
  }, []);
  const goto = useCallback((w: { page: number | null; quote: string | null; nth?: number }) => {
    wanted.current = w;
    wrap.current?.querySelector(`[data-page="${w.page}"]`)?.scrollIntoView({ block: "start" });
    mark();
  }, [mark]);
  const onReady = useCallback((n: number, words: boolean) => { if (words) { ready.current.add(n); mark(); } setEager(true); }, [mark]);
  useEffect(() => {
    const on = (e: Event) => goto((e as CustomEvent).detail);
    addEventListener("pdf:goto", on);
    return () => removeEventListener("pdf:goto", on);
  }, [goto]);
  useEffect(() => { if (doc && width && wanted.current) goto(wanted.current); }, [doc, width, goto]);
  useEffect(() => {
    if (!doc) return;
    const o = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setPage(Number((e.target as HTMLElement).dataset.page)); }, { rootMargin: "-45% 0px -50% 0px" });
    wrap.current?.querySelectorAll("[data-page]").forEach((p) => o.observe(p));
    return () => o.disconnect();
  }, [doc, width]);

  const fit = size && width ? Math.min(1.7, width / size.w) : 1, shown = !failed && doc && size && width > 0;
  return (
    <div>
      <div className="sticky top-14 z-10 mb-3 flex min-h-11 items-center justify-between border-b border-rule bg-paper py-1.5 text-sm text-muted">
        {doc ? <PageBox page={page} pages={doc.numPages} go={(n) => goto({ page: n, quote: null })} /> : <span role="status">{failed ? "" : "Loading the PDF"}</span>}
        <span className="flex items-center"><button type="button" className="quiet" aria-label="Zoom out" disabled={zoom <= 0.6} onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}><Minus size={16} aria-hidden /></button><span className="w-12 text-center tabular-nums">{Math.round(zoom * 100)}%</span><button type="button" className="quiet" aria-label="Zoom in" disabled={zoom >= 2.6} onClick={() => setZoom((z) => Math.min(2.6, z + 0.2))}><Plus size={16} aria-hidden /></button></span>
      </div>
      <div ref={wrap} data-anchor="pdf" className="overflow-x-auto">
        {failed && <div role="alert" className="py-16 text-center"><p>The PDF did not load.</p><p className="mt-3 flex flex-wrap justify-center gap-2"><button type="button" className="btn" onClick={() => retry(first)}>Try again</button><a className="btn" href={file}>Open the file</a></p></div>}
        {/* The shape of a page stands in until the first one is there. */}
        {!failed && !shown && <div aria-hidden className="pdf-wait mb-4 aspect-[210/297] w-full bg-white shadow-sm shadow-ink/20" />}
        {shown && Array.from({ length: doc.numPages }, (_, i) => <Page key={i} doc={doc} n={i + 1} scale={fit * zoom} size={size} first={i + 1 === Math.min(first, doc.numPages)} eager={eager} stalled={stalled} file={file} retry={retry} marks={byPage.get(i + 1) ?? NONE} notes={notesByPage.get(i + 1) ?? NO_NOTES} onReady={onReady} />)}
      </div>
    </div>
  );
}
