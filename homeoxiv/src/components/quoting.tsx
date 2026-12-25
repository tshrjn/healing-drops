"use client";
import { MessageSquareQuote } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { Anchor } from "@/lib/quotes";

export type Target = { anchor: Anchor; quote: string; page: number | null };
type Ctx = { target: Target | null; setTarget: (t: Target | null) => void };
const Quoting = createContext<Ctx>({ target: null, setTarget: () => {} });
export const useQuoting = () => useContext(Quoting);

/** Holds the passage a new comment is about. */
export function QuotingProvider({ children }: { children: React.ReactNode }) {
  const [target, setTarget] = useState<Target | null>(null);
  return <Quoting value={useMemo(() => ({ target, setTarget }), [target])}>{children}</Quoting>;
}

/** On a page where the summary and the discussion share one column, brings the named one to the front. */
export const openPanel = (name: "summary" | "discussion") => dispatchEvent(new CustomEvent("panel:open", { detail: name }));

export function startComment() {
  openPanel("discussion");
  const box = document.querySelector<HTMLTextAreaElement>("#comment-box");
  box?.scrollIntoView({ block: "center" });
  box?.focus({ preventScroll: true });
}

/** Text in here can be selected and commented on. */
export function Quotable({ anchor, children, className }: { anchor: Anchor; children: React.ReactNode; className?: string }) {
  return <div data-anchor={anchor} className={className}>{children}</div>;
}

/** The button that appears beside a selection. One per page. Listening to selectionchange also covers keyboards and touch. */
export function SelectionButton() {
  const { setTarget } = useQuoting();
  const [at, setAt] = useState<{ x: number; y: number; t: Target } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const read = () => {
      const s = getSelection();
      const quote = s?.toString().replace(/\s+/g, " ").trim() ?? "";
      const el = s?.rangeCount ? (s.getRangeAt(0).startContainer.parentElement?.closest<HTMLElement>("[data-anchor]") ?? null) : null;
      if (!s || !el || quote.length < 3 || !el.contains(s.focusNode)) return setAt(null);
      const r = s.getRangeAt(0).getBoundingClientRect();
      const page = Number(s.getRangeAt(0).startContainer.parentElement?.closest<HTMLElement>("[data-page]")?.dataset.page) || null;
      setAt({ x: Math.min(innerWidth - 110, Math.max(110, r.left + r.width / 2)), y: Math.max(8, Math.min(innerHeight - 56, r.bottom + 8)), t: { anchor: el.dataset.anchor as Anchor, quote: quote.slice(0, 600), page } });
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(read, 200); };
    const hide = () => setAt(null);
    document.addEventListener("selectionchange", later);
    addEventListener("scroll", hide, { capture: true, passive: true });
    return () => { clearTimeout(timer); document.removeEventListener("selectionchange", later); removeEventListener("scroll", hide, { capture: true }); };
  }, []);
  if (!at) return null;
  return <button type="button" style={{ left: at.x, top: at.y }} onPointerDown={(e) => e.preventDefault()} onClick={() => { setTarget(at.t); setAt(null); getSelection()?.removeAllRanges(); startComment(); }} className="btn btn-main fixed z-40 -translate-x-1/2 whitespace-nowrap shadow-lg shadow-ink/20"><MessageSquareQuote size={16} aria-hidden />Comment on this</button>;
}

export function CommentOnFigure({ caption }: { caption: string }) {
  const { setTarget } = useQuoting();
  return <button type="button" className="quiet -ml-2" onClick={() => { setTarget({ anchor: "figure", quote: caption || "The figure", page: null }); startComment(); }}><MessageSquareQuote size={15} aria-hidden />Comment on this figure</button>;
}

/** Finds a quoted passage again. Spacing is ignored, because PDF text breaks lines differently. */
export function findQuote(root: Element, quote: string): Range | null {
  const want = quote.replace(/\s+/g, "");
  const nodes: Text[] = [], map: [number, number][] = [];
  let text = "";
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
    const i = nodes.push(n) - 1;
    for (let c = 0; c < n.data.length; c++) if (!/\s/.test(n.data[c])) { text += n.data[c]; map.push([i, c]); }
  }
  const start = want ? text.indexOf(want) : -1;
  if (start < 0) return null;
  const [a, b] = [map[start], map[start + want.length - 1]];
  const range = document.createRange();
  range.setStart(nodes[a[0]], a[1]);
  range.setEnd(nodes[b[0]], b[1] + 1);
  return range;
}

/** Marks a quoted passage and scrolls to it. */
export function showQuote(root: Element, quote: string): boolean {
  const range = findQuote(root, quote);
  if (!range) return false;
  if (typeof Highlight !== "undefined") CSS.highlights.set("quote", new Highlight(range));
  range.startContainer.parentElement?.scrollIntoView({ block: "center" });
  return true;
}
