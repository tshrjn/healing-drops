"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Rail } from "./more";
import { openPanel, type PanelName as Name } from "./quoting";

type Side = Exclude<Name, "pdf">;
const WIDE = "(width >= 64rem)";

/** Whether the column beside the PDF is folded away, which only a wide screen can do. */
const Folded = createContext<{ folded: boolean; fold: (on: boolean) => void }>({ folded: false, fold: () => {} });
export const useFolded = () => useContext(Folded);

/**
 * The PDF, and beside it a column that the summary, the abstract, the figures, the reader's notes, the discussion and the details of the paper share. A narrower
 * screen shows one of them at a time, so the discussion is one tap away and not below the last page. All stay on the page, so a
 * half-written comment and the reader's place in the PDF are kept.
 */
export function Panels({ start, front, count, pdf, summary, abstract, figures, discussion, details, notes, noteCount }: { start: Side; /** What a narrow screen shows first. */ front: Name; count: number; pdf: React.ReactNode; summary: React.ReactNode; abstract: React.ReactNode; /** When the licence lets us show any. */ figures: React.ReactNode; discussion: React.ReactNode; details: React.ReactNode; /** For a signed-in reader. */ notes: React.ReactNode; noteCount: number }) {
  const [side, setSide] = useState(start), [now, setNow] = useState<Name>(front), [wide, setWide] = useState(true), [folded, fold] = useState(false);
  const root = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null), at = useRef(now), left = useRef<Partial<Record<Name, number>>>({});
  const show = useRef((name: Name) => {
    if (!document.getElementById(`panel-${name}`)) return; // a paper without figures, say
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
  type Part = [name: Side, label: string, what: React.ReactNode, n: number];
  const parts: Part[] = [["summary", "Summary", summary, 0], ["abstract", "Abstract", abstract, 0], ...(figures ? [["figure", "Figures", figures, 0]] as Part[] : []), ...(notes ? [["notes", "Notes", notes, noteCount]] as Part[] : []), ["discussion", "Discussion", discussion, count], ["details", "Details", details, 0]];
  const names: Name[] = [...(wide ? [] : ["pdf" as const]), ...parts.map(([name]) => name)], on = wide ? side : now;
  // Keeps the marked name in sight in a row wider than its column.
  useEffect(() => { const row = bar.current, tab = document.getElementById(`tab-${on}`); if (row && tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2; }, [on]);
  // Which one is marked depends on the width, and the first paint comes before that is known here, so the styles know it.
  const tab = (name: Name, label: React.ReactNode, n = 0) => <button key={name} type="button" role="tab" id={`tab-${name}`} aria-controls={`panel-${name}`} aria-selected={on === name} tabIndex={on === name ? 0 : -1} onClick={() => show(name)}
    className={`shrink-0 border-b-2 border-transparent text-sm font-semibold text-muted hover:text-ink ${name === "pdf" ? "lg:hidden" : ""} ${side === name ? "lg:border-green lg:text-ink" : ""} ${now === name ? "max-lg:border-green max-lg:text-ink" : ""}`}>{label}{n > 0 && <span className="ml-1 font-normal tabular-nums">{n}</span>}</button>;
  return <Folded value={useMemo(() => ({ folded, fold }), [folded])}><div ref={root} className={folded ? "" : "lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_25rem] 2xl:grid-cols-[minmax(0,1fr)_30rem]"}>
    <aside id="beside-pdf" className={`max-lg:contents lg:sticky lg:top-(--head) lg:order-2 lg:max-h-[calc(100dvh-var(--head))] lg:overflow-y-auto lg:px-1 lg:pb-4 ${folded ? "lg:hidden" : ""}`}>
      <div className="panel-bar sticky top-(--head) z-10 -mx-4 border-b border-rule bg-paper sm:mx-0 lg:top-0"><Rail inner={bar} role="tablist" aria-label="Parts of this page" className="-mb-px h-11 gap-x-3.5 px-4 sm:max-lg:gap-x-5 sm:px-0" onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        const next = names[(names.indexOf(on) + (e.key === "ArrowRight" ? 1 : names.length - 1)) % names.length];
        e.preventDefault(); show(next); document.getElementById(`tab-${next}`)?.focus();
      }}>{tab("pdf", "PDF")}{parts.map(([name, label, , n]) => tab(name, label, n))}</Rail></div>
      {parts.map(([name, , what]) => <div key={name} role="tabpanel" id={`panel-${name}`} aria-labelledby={`tab-${name}`} className={`pt-4 ${side === name ? "" : "lg:hidden"} ${now === name ? "" : "max-lg:hidden"}`}>{what}</div>)}
    </aside>
    <div role="tabpanel" id="panel-pdf" aria-label="PDF" className={`min-w-0 lg:order-1 ${now === "pdf" ? "" : "max-lg:hidden"}`}>{pdf}</div>
  </div></Folded>;
}

/** Opens the one list of people and places to follow, which stands in the header, from a place where the header has no room for its button. */
export const ToFollow = ({ children, className }: { children: React.ReactNode; className: string }) => <button type="button" className={className} aria-haspopup="dialog" onClick={() => document.querySelector<HTMLElement>("[data-follow]")?.click()}>{children}</button>;

export function ToDiscussion({ label, children }: { label: string; children: React.ReactNode }) {
  return <a href="#discussion" className="btn" aria-label={label} data-discuss onClick={() => openPanel("discussion")}>{children}</a>;
}

/** Opens the details beside the PDF, from a short line that has no room for them. */
export const ToDetails = ({ label, children }: { label: string; children: React.ReactNode }) => <button type="button" className="link finger pointer-coarse:-mx-2 pointer-coarse:px-2" aria-label={label} onClick={() => { openPanel("details"); document.getElementById("tab-details")?.focus({ preventScroll: true }); }}>{children}</button>;
