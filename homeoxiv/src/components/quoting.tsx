"use client";
import { MessageSquareQuote } from "lucide-react";
import { createContext, useContext, useMemo, useState } from "react";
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

/** On the PDF page, brings the named part to the front. On a wide screen the PDF is always there. */
export type PanelName = "pdf" | "summary" | "abstract" | "figure" | "discussion" | "notes" | "details";
export const openPanel = (name: PanelName) => dispatchEvent(new CustomEvent("panel:open", { detail: name }));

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

export function CommentOnFigure({ caption }: { caption: string }) {
  const { setTarget } = useQuoting();
  return <button type="button" className="quiet -ml-2" onClick={() => { setTarget({ anchor: "figure", quote: caption || "The figure", page: null }); startComment(); }}><MessageSquareQuote size={15} aria-hidden />Comment on this figure</button>;
}

const spaceless = (c: string) => (/\s/.test(c) ? "" : c);
/** Every place in these parts of the page that holds the words. Spacing is ignored, because PDF text breaks lines differently. `as` says how a letter counts. */
export function places(roots: Element[], quote: string, enough = Infinity, as = spaceless): Range[] {
  const want = Array.from(quote, (c) => as(c)).join(""), out: Range[] = [];
  if (want) for (const root of roots) {
    const nodes: Text[] = [], map: [node: number, from: number, to: number][] = [];
    let text = "";
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
      const i = nodes.push(n) - 1;
      let c = 0;
      for (const letter of n.data) { const x = as(letter); text += x; for (let k = 0; k < x.length; k++) map.push([i, c, c + letter.length]); c += letter.length; }
    }
    for (let at = text.indexOf(want); at >= 0 && out.length < enough; at = text.indexOf(want, at + want.length)) {
      const [a, b] = [map[at], map[at + want.length - 1]], range = document.createRange();
      range.setStart(nodes[a[0]], a[1]);
      range.setEnd(nodes[b[0]], b[2]);
      out.push(range);
    }
  }
  return out;
}

/** Finds a quoted passage again. `nth` says which, when the same words are there more than once. */
export function findQuote(root: Element | Element[], quote: string, nth = 0): Range | null {
  const found = places([root].flat(), quote, nth + 1);
  return found[nth] ?? found[0] ?? null;
}
/** How many times the selected words stand before the selection. */
export const nthOf = (roots: Element[], quote: string, selected: Range) => places(roots, quote).filter((r) => r.compareBoundaryPoints(Range.START_TO_END, selected) <= 0).length;

/** Marks a quoted passage and scrolls to it. */
export function showQuote(root: Element | Element[], quote: string, nth = 0): boolean {
  const range = findQuote(root, quote, nth);
  if (!range) return false;
  if (typeof Highlight !== "undefined") CSS.highlights.set("quote", new Highlight(range));
  const at = range.startContainer.parentElement;
  for (let d = at?.closest("details"); d; d = d.parentElement?.closest("details")) d.open = true;
  at?.scrollIntoView({ block: "center" });
  return true;
}
export const partsOf = (anchor: Anchor) => [...document.querySelectorAll(`[data-anchor="${anchor}"]`)];
