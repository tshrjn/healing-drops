"use client";
import { useEffect } from "react";
import type { Target } from "@/lib/outline";
import { shortUrl, type PdfLink } from "@/lib/pdf-links";

const same = (a: PdfLink | undefined, b: PdfLink) => !!a && ("url" in a ? "url" in b && a.url === b.url : "to" in b && a.to.page === b.to.page && a.to.top === b.to.top);
const part = (x: number) => `${x * 100}%`;

/** The links of one page, over its words. They hold no text of their own, so a selection, a search or a quote never meets them. One that runs over several lines is one stop for the keyboard. */
export function Links({ links, go }: { links: PdfLink[]; go: (to: Target) => void }) {
  return links.length > 0 && <div className="pdf-links">{links.flatMap((l, i) => l.boxes.map((b, k) => {
    const more = k > 0 || same(links[i - 1], l), look = { draggable: false, style: { left: part(b.left), top: part(b.top), width: part(b.width), height: part(b.height) }, ...(more ? { tabIndex: -1, "aria-hidden": true } : {}) };
    if ("url" in l) return <a key={`${i}-${k}`} {...look} href={l.url} title={shortUrl(l.url)} aria-label={`${shortUrl(l.url)}${/^mailto:/i.test(l.url) ? "" : ", opens in a new tab"}`} {...(/^mailto:/i.test(l.url) ? {} : { target: "_blank" })} rel="noopener noreferrer" />;
    return <a key={`${i}-${k}`} {...look} href={`?page=${l.to.page}`} title={`Page ${l.to.page}`} aria-label={`Go to page ${l.to.page}`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(l.to); }} />;
  }))}</div>;
}

/** The place between two letters at this point of the screen, if it is in the words of a page. */
function letterAt(x: number, y: number): [Node, number] | null {
  const d = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const p = d.caretPositionFromPoint?.(x, y), r = p ? null : d.caretRangeFromPoint?.(x, y), at: [Node, number] | null = p ? [p.offsetNode, p.offset] : r ? [r.startContainer, r.startOffset] : null;
  return at && (at[0] instanceof Element ? at[0] : at[0].parentElement)?.closest(".textLayer") ? at : null;
}

/**
 * Lets the words under a link be selected like all others. While something is being selected, the links let the pointer through. A
 * drag that starts on a link selects by hand, because the browser would begin at the link, which stands after all the words of the page.
 */
export function useSelectOver(pages: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const box = pages.current!, off = new AbortController(), on = { signal: off.signal };
    let from: { x: number; y: number } | null = null, begun = false, touch = false;
    const through = (yes: boolean) => box.toggleAttribute("data-selecting", yes);
    box.addEventListener("pointerdown", (e) => {
      touch = e.pointerType === "touch"; from = null; begun = false;
      if (touch || e.button) return;
      if ((e.target as Element).closest(".pdf-links a")) from = { x: e.clientX, y: e.clientY }; else through(true);
    }, on);
    box.addEventListener("mousedown", (e) => { if (from) e.preventDefault(); }, on);
    addEventListener("pointermove", (e) => {
      if (!from || !(e.buttons & 1) || (!begun && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 4)) return;
      through(true);
      const start = begun ? null : letterAt(from.x, from.y), to = letterAt(e.clientX, e.clientY);
      if (start) { getSelection()!.setBaseAndExtent(...start, ...start); begun = true; }
      if (begun && to) getSelection()!.extend(...to);
    }, on);
    const up = () => { from = null; if (!touch) setTimeout(() => { through(false); begun = false; }); };
    addEventListener("pointerup", up, on); addEventListener("pointercancel", up, on);
    // The end of a selection is not a press on the link it started from.
    box.addEventListener("click", (e) => { if (begun) { e.preventDefault(); e.stopPropagation(); } }, { ...on, capture: true });
    // A finger moves the two ends of a selection, also over a link.
    document.addEventListener("selectionchange", () => { if (touch) through(getSelection()?.isCollapsed === false); }, on);
    return () => off.abort();
  }, [pages]);
}
