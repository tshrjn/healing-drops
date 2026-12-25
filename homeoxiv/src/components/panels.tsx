"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { openPanel } from "./quoting";

type Name = "summary" | "discussion";

/** The summary and the discussion share the column beside the PDF. Both stay on the page, so a half-written comment is kept. */
export function Panels({ start, count, summary, discussion }: { start: Name; count: number; summary: React.ReactNode; discussion: React.ReactNode }) {
  const [now, setNow] = useState(start), root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (/^#(discussion|c-)/.test(location.hash)) { setNow("discussion"); requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" })); }
    // The caller goes on to focus or measure something inside, so the switch has to be done when this returns.
    const open = (e: Event) => flushSync(() => setNow((e as CustomEvent<Name>).detail));
    addEventListener("panel:open", open);
    return () => removeEventListener("panel:open", open);
  }, []);
  const tab = (name: Name, label: React.ReactNode) => <button type="button" role="tab" id={`tab-${name}`} aria-controls={`panel-${name}`} aria-selected={now === name} tabIndex={now === name ? 0 : -1} onClick={() => setNow(name)} className="-mb-px border-b-2 border-transparent py-2 font-semibold text-muted hover:text-ink aria-selected:border-green aria-selected:text-ink pointer-coarse:py-3">{label}</button>;
  return <div ref={root}>
    <div role="tablist" aria-label="Beside the PDF" className="sticky top-0 z-10 mb-4 flex gap-x-5 border-b border-rule bg-paper" onKeyDown={(e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const next = now === "summary" ? "discussion" : "summary";
      flushSync(() => setNow(next)); document.getElementById(`tab-${next}`)?.focus();
    }}>{tab("summary", "Summary")}{tab("discussion", <>Discussion{count > 0 && <span className="ml-1.5 font-normal tabular-nums">{count}</span>}</>)}</div>
    <div role="tabpanel" id="panel-summary" aria-labelledby="tab-summary" hidden={now !== "summary"}>{summary}</div>
    <div role="tabpanel" id="panel-discussion" aria-labelledby="tab-discussion" hidden={now !== "discussion"}>{discussion}</div>
  </div>;
}

export function ToDiscussion({ label, children }: { label: string; children: React.ReactNode }) {
  return <a href="#discussion" className="btn" aria-label={label} onClick={() => openPanel("discussion")}>{children}</a>;
}
