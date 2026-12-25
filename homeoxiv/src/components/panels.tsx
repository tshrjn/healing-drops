"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { openPanel, type PanelName as Name } from "./quoting";

type Side = Exclude<Name, "pdf">;
const WIDE = "(width >= 64rem)";

/**
 * The PDF, and beside it a column that the summary, the reader's notes and the discussion share. A narrower screen shows one of the
 * four at a time, so the discussion is one tap away and not below the last page. All stay on the page, so a half-written comment
 * and the reader's place in the PDF are kept.
 */
export function Panels({ start, front, count, pdf, summary, discussion, notes, noteCount }: { start: Side; /** What a narrow screen shows first. */ front: Name; count: number; pdf: React.ReactNode; summary: React.ReactNode; discussion: React.ReactNode; /** For a signed-in reader. */ notes: React.ReactNode; noteCount: number }) {
  const [side, setSide] = useState(start), [now, setNow] = useState<Name>(front), [wide, setWide] = useState(true);
  const root = useRef<HTMLDivElement>(null), at = useRef(now), left = useRef<Partial<Record<Name, number>>>({});
  const show = useRef((name: Name) => {
    const narrow = !matchMedia(WIDE).matches, from = scrollY, top = root.current!.getBoundingClientRect().top + from - 56;
    const moved = narrow && at.current !== name;
    if (moved) left.current[at.current] = from;
    at.current = name;
    // The caller goes on to focus or measure something inside, so the switch has to be done when this returns.
    flushSync(() => { setNow(name); if (name !== "pdf") setSide(name); });
    if (moved) scrollTo({ top: left.current[name] ?? Math.min(from, top), behavior: "instant" });
  }).current;
  useEffect(() => {
    const m = matchMedia(WIDE), measure = () => setWide(m.matches), open = (e: Event) => show((e as CustomEvent<Name>).detail);
    measure(); m.addEventListener("change", measure); addEventListener("panel:open", open);
    if (/^#(discussion|c-)/.test(location.hash)) requestAnimationFrame(() => { show("discussion"); document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" }); });
    return () => { m.removeEventListener("change", measure); removeEventListener("panel:open", open); };
  }, [show]);
  const names: Name[] = [...(wide ? [] : ["pdf" as const]), "summary", ...(notes ? ["notes" as const] : []), "discussion"], on = wide ? side : now;
  // Which one is marked depends on the width, and the first paint comes before that is known here, so the styles know it.
  const tab = (name: Name, label: React.ReactNode, n = 0) => <button type="button" role="tab" id={`tab-${name}`} aria-controls={`panel-${name}`} aria-selected={on === name} tabIndex={on === name ? 0 : -1} onClick={() => show(name)}
    className={`-mb-px shrink-0 border-b-2 border-transparent font-semibold text-muted hover:text-ink ${name === "pdf" ? "lg:hidden" : ""} ${side === name ? "lg:border-green lg:text-ink" : ""} ${now === name ? "max-lg:border-green max-lg:text-ink" : ""}`}>{label}{n > 0 && <span className="ml-1.5 font-normal tabular-nums">{n}</span>}</button>;
  const seen = (name: Name) => `${side === name ? "" : "lg:hidden"} ${now === name ? "" : "max-lg:hidden"}`;
  return <div ref={root} className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8">
    <aside className="max-lg:contents lg:sticky lg:top-14 lg:order-2 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:px-1 lg:pb-4">
      <div role="tablist" aria-label="Parts of this page" className="section-bar sticky top-14 z-10 -mx-4 flex h-11 gap-x-5 overflow-x-auto border-b border-rule bg-paper px-4 sm:mx-0 sm:px-0 lg:top-0" onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        const next = names[(names.indexOf(on) + (e.key === "ArrowRight" ? 1 : names.length - 1)) % names.length];
        e.preventDefault(); show(next); document.getElementById(`tab-${next}`)?.focus();
      }}>{tab("pdf", "PDF")}{tab("summary", "Summary")}{notes && tab("notes", "Your notes", noteCount)}{tab("discussion", "Discussion", count)}</div>
      <div role="tabpanel" id="panel-summary" aria-labelledby="tab-summary" className={`pt-4 ${seen("summary")}`}>{summary}</div>
      {notes && <div role="tabpanel" id="panel-notes" aria-labelledby="tab-notes" className={`pt-4 ${seen("notes")}`}>{notes}</div>}
      <div role="tabpanel" id="panel-discussion" aria-labelledby="tab-discussion" className={`pt-4 ${seen("discussion")}`}>{discussion}</div>
    </aside>
    <div role="tabpanel" id="panel-pdf" aria-label="PDF" className={`min-w-0 lg:order-1 ${now === "pdf" ? "" : "max-lg:hidden"}`}>{pdf}</div>
  </div>;
}

export function ToDiscussion({ label, children }: { label: string; children: React.ReactNode }) {
  return <a href="#discussion" className="btn" aria-label={label} data-discuss onClick={() => openPanel("discussion")}>{children}</a>;
}
