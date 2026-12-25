"use client";
import { useEffect, useRef, useState } from "react";

export type Section = { id: string; label: string; /** Beside another part on a wide screen, so there it needs no link. */ beside?: boolean };

/** Where the reader is on a paper's page, and a way to the other parts. The links work without this script, which only marks one. */
export function SectionBar({ sections }: { sections: Section[] }) {
  const [now, setNow] = useState(sections[0].id), bar = useRef<HTMLElement>(null);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 24;
      // On a wide screen the parts stand in two columns, so they are taken by height and not by their order in the page.
      const tops = sections.flatMap((s) => { const el = document.getElementById(s.id), link = bar.current?.querySelector<HTMLElement>(`[href="#${s.id}"]`); return el && link?.offsetParent ? [{ id: s.id, top: el.getBoundingClientRect().top }] : []; }).sort((a, b) => a.top - b.top);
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
  return <nav ref={bar} aria-label="Parts of this page" className="section-bar sticky top-14 z-10 -mx-4 flex gap-x-5 overflow-x-auto border-b border-rule bg-paper px-4 sm:mx-0 sm:px-0">
    {sections.map((s) => <a key={s.id} href={`#${s.id}`} aria-current={now === s.id ? "location" : undefined} className={`-mb-px flex min-h-11 shrink-0 items-center border-b-2 border-transparent font-semibold text-muted hover:text-ink aria-[current]:border-green aria-[current]:text-ink ${s.beside ? "lg:hidden" : ""}`}>{s.label}</a>)}
  </nav>;
}
