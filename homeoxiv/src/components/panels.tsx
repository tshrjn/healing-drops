"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { openPanel, type PanelName as Name } from "./quoting";

type Side = Exclude<Name, "pdf">;
const WIDE = "(width >= 64rem)";

/** Whether the column beside the PDF is folded away, which only a wide screen can do. */
const Folded = createContext<{ folded: boolean; fold: (on: boolean) => void }>({ folded: false, fold: () => {} });
export const useFolded = () => useContext(Folded);

/**
 * The PDF, and beside it a column that the summary, the reader's notes, the discussion and the details of the paper share. A narrower
 * screen shows one of them at a time, so the discussion is one tap away and not below the last page. All stay on the page, so a
 * half-written comment and the reader's place in the PDF are kept.
 */
export function Panels({ start, front, count, pdf, summary, discussion, details, notes, noteCount }: { start: Side; /** What a narrow screen shows first. */ front: Name; count: number; pdf: React.ReactNode; summary: React.ReactNode; discussion: React.ReactNode; details: React.ReactNode; /** For a signed-in reader. */ notes: React.ReactNode; noteCount: number }) {
  const [side, setSide] = useState(start), [now, setNow] = useState<Name>(front), [wide, setWide] = useState(true), [folded, fold] = useState(false);
  const root = useRef<HTMLDivElement>(null), at = useRef(now), left = useRef<Partial<Record<Name, number>>>({});
  const show = useRef((name: Name) => {
    const narrow = !matchMedia(WIDE).matches, from = scrollY, top = root.current!.getBoundingClientRect().top + from - 56;
    const moved = narrow && at.current !== name;
    if (moved) left.current[at.current] = from;
    at.current = name;
    // The caller goes on to focus or measure something inside, so the switch has to be done when this returns.
    flushSync(() => { setNow(name); if (name !== "pdf") { setSide(name); fold(false); } });
    if (moved) scrollTo({ top: left.current[name] ?? Math.min(from, top), behavior: "instant" });
  }).current;
  useEffect(() => {
    const m = matchMedia(WIDE), measure = () => setWide(m.matches), open = (e: Event) => show((e as CustomEvent<Name>).detail);
    measure(); m.addEventListener("change", measure); addEventListener("panel:open", open);
    if (/^#(discussion|c-)/.test(location.hash)) requestAnimationFrame(() => { show("discussion"); document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" }); });
    return () => { m.removeEventListener("change", measure); removeEventListener("panel:open", open); };
  }, [show]);
  const parts: [name: Side, label: string, what: React.ReactNode, n: number][] = [["summary", "Summary", summary, 0], ...(notes ? [["notes", "Your notes", notes, noteCount]] as [Side, string, React.ReactNode, number][] : []), ["discussion", "Discussion", discussion, count], ["details", "Details", details, 0]];
  const names: Name[] = [...(wide ? [] : ["pdf" as const]), ...parts.map(([name]) => name)], on = wide ? side : now;
  // Which one is marked depends on the width, and the first paint comes before that is known here, so the styles know it.
  const tab = (name: Name, label: React.ReactNode, n = 0) => <button key={name} type="button" role="tab" id={`tab-${name}`} aria-controls={`panel-${name}`} aria-selected={on === name} tabIndex={on === name ? 0 : -1} onClick={() => show(name)}
    className={`-mb-px shrink-0 border-b-2 border-transparent font-semibold text-muted hover:text-ink ${name === "pdf" ? "lg:hidden" : ""} ${side === name ? "lg:border-green lg:text-ink" : ""} ${now === name ? "max-lg:border-green max-lg:text-ink" : ""}`}>{label}{n > 0 && <span className="ml-1.5 font-normal tabular-nums">{n}</span>}</button>;
  return <Folded value={useMemo(() => ({ folded, fold }), [folded])}><div ref={root} className={folded ? "" : "lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8"}>
    <aside id="beside-pdf" className={`max-lg:contents lg:sticky lg:top-(--head) lg:order-2 lg:max-h-[calc(100dvh-var(--head))] lg:overflow-y-auto lg:px-1 lg:pb-4 ${folded ? "lg:hidden" : ""}`}>
      <div role="tablist" aria-label="Parts of this page" className="section-bar sticky top-(--head) z-10 -mx-4 flex h-11 gap-x-5 overflow-x-auto border-b border-rule bg-paper px-4 max-[22.5rem]:gap-x-3.5 sm:mx-0 sm:px-0 lg:top-0" onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        const next = names[(names.indexOf(on) + (e.key === "ArrowRight" ? 1 : names.length - 1)) % names.length];
        e.preventDefault(); show(next); document.getElementById(`tab-${next}`)?.focus();
      }}>{tab("pdf", "PDF")}{parts.map(([name, label, , n]) => tab(name, label, n))}</div>
      {parts.map(([name, , what]) => <div key={name} role="tabpanel" id={`panel-${name}`} aria-labelledby={`tab-${name}`} className={`pt-4 ${side === name ? "" : "lg:hidden"} ${now === name ? "" : "max-lg:hidden"}`}>{what}</div>)}
    </aside>
    <div role="tabpanel" id="panel-pdf" aria-label="PDF" className={`min-w-0 lg:order-1 ${now === "pdf" ? "" : "max-lg:hidden"}`}>{pdf}</div>
  </div></Folded>;
}

export function ToDiscussion({ label, children }: { label: string; children: React.ReactNode }) {
  return <a href="#discussion" className="btn" aria-label={label} data-discuss onClick={() => openPanel("discussion")}>{children}</a>;
}

/** Opens the details beside the PDF, from a short line that has no room for them. */
export const ToDetails = ({ label, children }: { label: string; children: React.ReactNode }) => <button type="button" className="link finger pointer-coarse:-mx-2 pointer-coarse:px-2" aria-label={label} onClick={() => { openPanel("details"); document.getElementById("tab-details")?.focus({ preventScroll: true }); }}>{children}</button>;
