"use client";
import { useEffect, useRef, useState } from "react";
import { Rail } from "./more";

export type Section = { id: string; label: string; /** In the right-hand column of a wide screen. */ right?: boolean; /** In sight from the start there, so it needs no link. */ beside?: boolean };

/** Where the reader is on a paper's page, and a way to the other parts. The links work without this script, which only marks one. */
export function SectionBar({ sections }: { sections: Section[] }) {
  const [now, setNow] = useState(sections[0].id), bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 24;
      // On a wide screen the mark follows the left-hand column, which is the one that is read. On a phone the order is by height.
      const wide = matchMedia("(width >= 64rem)").matches;
      const tops = sections.filter((s) => !(wide && s.right)).flatMap((s) => { const el = document.getElementById(s.id), link = bar.current?.querySelector<HTMLElement>(`[href="#${s.id}"]`); return el && link?.offsetParent ? [{ id: s.id, top: el.getBoundingClientRect().top }] : []; }).sort((a, b) => a.top - b.top);
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const at = end && scrollY > 0 ? tops.filter((t) => t.top < innerHeight).at(-1) : tops.filter((t) => t.top <= line).at(-1);
      setNow((at ?? tops[0])?.id ?? sections[0].id);
    };
    const later = () => { frame ||= requestAnimationFrame(read); };
    read();
    addEventListener("scroll", later, { passive: true }); addEventListener("resize", later);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", later); removeEventListener("resize", later); };
  }, [sections]);
  // Keeps the marked link in sight in a bar wider than the phone. It moves the bar only, never the page.
  useEffect(() => { const nav = bar.current, a = nav?.querySelector<HTMLElement>("[aria-current]"); if (nav && a) nav.scrollLeft = a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2; }, [now]);
  return <nav aria-label="Parts of this page" className="section-bar sticky top-14 z-10 -mx-4 border-b border-rule bg-paper sm:mx-0"><Rail inner={bar} className="-mb-px gap-x-5 px-4 sm:px-0">
    {sections.map((s) => <a key={s.id} href={`#${s.id}`} aria-current={now === s.id ? "location" : undefined} className={`flex min-h-11 shrink-0 items-center border-b-2 border-transparent font-semibold text-muted hover:text-ink aria-[current]:border-green aria-[current]:text-ink ${s.beside ? "lg:hidden" : ""}`}>{s.label}</a>)}
  </Rail></nav>;
}
