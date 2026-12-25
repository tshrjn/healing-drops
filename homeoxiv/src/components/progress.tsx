"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** A line along the top from the moment a link is followed until the new page is there. */
export function Progress() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string | null>(null);
  const busy = from === here;
  useEffect(() => {
    const go = (to: string) => { const u = new URL(to, location.href); if (u.origin === location.origin && u.pathname + u.search !== location.pathname + location.search && !/^\/api\/|\/(cite|feed\.xml)$/.test(u.pathname)) setFrom(here); };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a");
      if (a?.href && !a.target && !a.hasAttribute("download") && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) go(a.href);
    };
    const pushed = (e: Event) => go((e as CustomEvent<string>).detail);
    document.addEventListener("click", click, true); addEventListener("nav:start", pushed);
    return () => { document.removeEventListener("click", click, true); removeEventListener("nav:start", pushed); };
  }, [here]);
  useEffect(() => { if (!busy) return; const t = setTimeout(() => setFrom(null), 15_000); return () => clearTimeout(t); }, [busy]);
  return busy ? <div role="progressbar" aria-label="Loading" className="progress fixed inset-x-0 top-0 z-50 h-0.75 origin-left bg-green" /> : null;
}
