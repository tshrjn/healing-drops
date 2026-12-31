"use client";
import { useEffect, useRef, useState } from "react";
import { Rail } from "./more";

export type Section = { id: string; label: string; /** In sight from the start on a wide screen, so it needs no link there. */ beside?: boolean };

/**
 * The part that is being read: of those that have reached the line under the bar and still run on below it, the one that began last. A wide
 * screen has two columns, so a long part on the left can still run while one on the right has just begun. Between two parts it is the last that began.
 */
export function partAt(parts: { id: string; top: number; bottom: number }[], line: number, /** The page cannot go further, so a part need only be in sight. */ end?: number): string | undefined {
  const begun = parts.filter((p) => (end === undefined ? p.top <= line : p.top < end)).sort((a, b) => a.top - b.top);
  return (begun.filter((p) => p.bottom > line).at(-1) ?? begun.at(-1) ?? parts[0])?.id;
}

/** Where the reader is on a paper's page, and a way to the other parts. The links work without this script, which only marks one. */
export function SectionBar({ sections }: { sections: Section[] }) {
  const [now, setNow] = useState(sections[0].id), bar = useRef<HTMLDivElement>(null);
  /** The part that the reader asked for, until they scroll on by themselves. */
  const asked = useRef<{ id: string; at: number | null } | null>(null);
  const ask = (id: string) => {
    if (!sections.some((s) => s.id === id)) return;
    const a = asked.current = { id, at: null as number | null };
    setNow(id); setTimeout(() => { a.at = scrollY; }, 150);
  };
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const a = asked.current;
      if (a && (a.at === null || Math.abs(scrollY - a.at) < 60)) return;
      asked.current = null;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 24;
      const parts = sections.flatMap((s) => { const el = document.getElementById(s.id), link = bar.current?.querySelector<HTMLElement>(`[href="#${s.id}"]`); if (!el || !link?.offsetParent) return []; const { top, bottom } = el.getBoundingClientRect(); return [{ id: s.id, top, bottom }]; });
      const end = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      setNow(partAt(parts, line, end ? innerHeight : undefined) ?? sections[0].id);
    };
    const later = () => { frame ||= requestAnimationFrame(read); };
    ask(location.hash.slice(1)); read();
    addEventListener("scroll", later, { passive: true }); addEventListener("resize", later);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", later); removeEventListener("resize", later); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections]);
  // Keeps the marked link in sight in a bar wider than the phone. It moves the bar only, never the page.
  useEffect(() => { const nav = bar.current, a = nav?.querySelector<HTMLElement>("[aria-current]"); if (nav && a) nav.scrollLeft = a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2; }, [now]);
  return <nav aria-label="Parts of this page" className="section-bar sticky top-14 z-10 -mx-4 border-b border-rule bg-paper sm:mx-0"><Rail inner={bar} className="-mb-px gap-x-5 px-4 sm:px-0">
    {sections.map((s) => <a key={s.id} href={`#${s.id}`} onClick={() => ask(s.id)} aria-current={now === s.id ? "location" : undefined} className={`flex min-h-11 shrink-0 items-center border-b-2 border-transparent font-semibold text-muted hover:text-ink aria-[current]:border-green aria-[current]:text-ink ${s.beside ? "lg:hidden" : ""}`}>{s.label}</a>)}
  </Rail></nav>;
}
