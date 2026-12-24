"use client";
import { Minus, Plus } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useCallback, useEffect, useRef, useState } from "react";
import { showQuote } from "./quoting";

type Size = { w: number; h: number };

function Page({ doc, n, scale, size, onReady }: { doc: PDFDocumentProxy; n: number; scale: number; size: Size; onReady: (n: number) => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), layer = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [own, setOwn] = useState(size);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "1200px 0px" });
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let stop = false, cancel = () => {};
    (async () => {
      const [{ TextLayer }, page] = await Promise.all([import("pdfjs-dist"), doc.getPage(n)]);
      if (stop) return;
      const base = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale }), dpr = Math.min(devicePixelRatio || 1, 2);
      setOwn({ w: base.width, h: base.height });
      const c = canvas.current!, t = layer.current!;
      c.width = Math.floor(viewport.width * dpr); c.height = Math.floor(viewport.height * dpr);
      const drawing = page.render({ canvas: c, viewport, transform: [dpr, 0, 0, dpr, 0, 0] });
      t.replaceChildren();
      const text = new TextLayer({ textContentSource: page.streamTextContent(), container: t, viewport });
      cancel = () => { drawing.cancel(); text.cancel(); };
      await Promise.all([drawing.promise, text.render()]);
      if (!stop) onReady(n);
    })().catch((e) => { if (!stop && e?.name !== "RenderingCancelledException" && e?.name !== "AbortException") console.error(e); });
    return () => { stop = true; cancel(); };
  }, [near, doc, n, scale, onReady]);
  return (
    <div ref={box} data-page={n} aria-label={`Page ${n}`} role="group" className="relative mx-auto mb-4 bg-white shadow-sm shadow-ink/20" style={{ width: own.w * scale, height: own.h * scale, ["--total-scale-factor" as string]: scale }}>
      <canvas ref={canvas} className="absolute inset-0 size-full" /><div ref={layer} className="textLayer" />
    </div>
  );
}

export function PdfReader({ src, start }: { src: string; start: { page: number | null; quote: string | null } | null }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(1);
  const wrap = useRef<HTMLDivElement>(null);
  const wanted = useRef(start), ready = useRef(new Set<number>());

  useEffect(() => {
    let gone = false, close = () => {};
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const task = pdfjs.getDocument({ url: src, cMapUrl: "/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdfjs/standard_fonts/", wasmUrl: "/pdfjs/wasm/" });
      close = () => void task.destroy();
      const d = await task.promise, v = (await d.getPage(1)).getViewport({ scale: 1 });
      if (!gone) { setSize({ w: v.width, h: v.height }); setDoc(d); }
    })().catch((e) => { if (!gone) { console.error(e); setFailed(true); } });
    return () => { gone = true; close(); };
  }, [src]);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    o.observe(wrap.current!);
    return () => o.disconnect();
  }, []);

  const mark = useCallback(() => {
    const w = wanted.current;
    if (!w?.page || !ready.current.has(w.page)) return;
    const el = wrap.current?.querySelector(`[data-page="${w.page}"] .textLayer`);
    if (el && w.quote) showQuote(el, w.quote);
    wanted.current = null;
  }, []);
  const goto = useCallback((w: { page: number | null; quote: string | null }) => {
    wanted.current = w;
    wrap.current?.querySelector(`[data-page="${w.page}"]`)?.scrollIntoView({ block: "start" });
    mark();
  }, [mark]);
  const onReady = useCallback((n: number) => { ready.current.add(n); mark(); }, [mark]);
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

  const fit = size && width ? Math.min(1.7, width / size.w) : 1;
  return (
    <div>
      <div className="sticky top-0 z-10 mb-3 flex items-center justify-between border-b border-rule bg-paper py-1.5 text-sm text-muted md:top-14">
        <span aria-live="off" className="tabular-nums">{doc ? `Page ${page} of ${doc.numPages}` : failed ? "" : "Loading the PDF"}</span>
        <span className="flex items-center"><button type="button" className="quiet" aria-label="Zoom out" disabled={zoom <= 0.6} onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}><Minus size={16} aria-hidden /></button><span className="w-12 text-center tabular-nums">{Math.round(zoom * 100)}%</span><button type="button" className="quiet" aria-label="Zoom in" disabled={zoom >= 2.6} onClick={() => setZoom((z) => Math.min(2.6, z + 0.2))}><Plus size={16} aria-hidden /></button></span>
      </div>
      <div ref={wrap} data-anchor="pdf" className="overflow-x-auto">
        {failed && <p role="alert" className="py-16 text-center">The PDF did not load. Try again, or open it at the source using the link above.</p>}
        {doc && size && width > 0 && Array.from({ length: doc.numPages }, (_, i) => <Page key={i} doc={doc} n={i + 1} scale={fit * zoom} size={size} onReady={onReady} />)}
      </div>
    </div>
  );
}
