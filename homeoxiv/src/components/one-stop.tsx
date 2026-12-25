"use client";
import { useRef } from "react";

/** A row of many links that takes one press of Tab. The arrow keys, Home and End move inside it. */
export function OneStop({ className, children }: { className?: string; children: React.ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const links = () => [...row.current!.querySelectorAll("a")];
  return <ul ref={row} className={className}
    onFocus={(e) => { for (const a of links()) a.tabIndex = a === (e.target as Element) ? 0 : -1; }}
    onKeyDown={(e) => {
      const all = links(), at = all.indexOf(e.target as HTMLAnchorElement), to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: all.length - 1 }[e.key];
      if (at < 0 || to === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault(); all[Math.min(all.length - 1, Math.max(0, to))].focus();
    }}>{children}</ul>;
}
