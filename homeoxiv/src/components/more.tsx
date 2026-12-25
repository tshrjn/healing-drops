"use client";
import { useEffect, useRef, useState } from "react";

/** The rest of a list, and the button that shows it. The button comes last, so an open list reads as one. */
export function More({ label, about, children }: { label: string; /** What a short label such as "+3" counts. */ about?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <><span hidden={!open}>{children}</span> <button type="button" className="link pointer-coarse:-my-3 pointer-coarse:py-3" aria-expanded={open} aria-label={!open && about ? `${label} ${about}` : undefined} onClick={() => setOpen(!open)}>{open ? "Show fewer" : label}</button></>;
}

/** Three lines on a phone, with a button for the rest. A wide screen has room for all of it. */
export function Clamped({ text }: { text: string }) {
  const [open, setOpen] = useState(false), [cut, setCut] = useState(text.length > 130), ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { const el = ref.current; if (el && !open && el.offsetParent) setCut(el.scrollHeight > el.clientHeight + 2); }, [open]);
  return <><span ref={ref} className={open ? "" : "max-sm:line-clamp-3"}>{text}</span>{(cut || open) && <button type="button" className="link text-sm sm:hidden pointer-coarse:py-2" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : "Show all"}</button>}</>;
}

/** A row that can be wider than the screen. It fades at the side where there is more. */
export function Rail({ children, className = "", inner }: { children: React.ReactNode; className?: string; inner?: React.Ref<HTMLDivElement> }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, read = () => { el.dataset.more = `${el.scrollLeft > 4 ? "l" : ""}${el.scrollWidth - el.clientWidth - el.scrollLeft > 4 ? "r" : ""}`; };
    if (typeof inner === "function") inner(el); else if (inner) inner.current = el;
    const size = new ResizeObserver(read);
    size.observe(el); el.addEventListener("scroll", read, { passive: true });
    return () => { size.disconnect(); el.removeEventListener("scroll", read); };
  }, [inner]);
  return <div ref={ref} className={`rail flex overflow-x-auto ${className}`}>{children}</div>;
}
