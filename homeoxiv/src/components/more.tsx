"use client";
import { CircleHelp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** The rest of a list, and the button that shows it. The button comes last, so an open list reads as one. */
export function More({ label, about, lines, children }: { label: string; /** What a short label such as "+3" counts. */ about?: string; /** What it holds stands on lines of its own. */ lines?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false), Part = lines ? "div" : "span";
  return <><Part hidden={!open}>{children}</Part> <button type="button" className={`link pointer-coarse:min-w-11 pointer-coarse:text-left ${lines ? "pointer-coarse:py-2.5" : "pointer-coarse:-my-3 pointer-coarse:py-3"}`} aria-expanded={open} aria-label={!open && about ? `${label} ${about}` : undefined} onClick={() => setOpen(!open)}>{open ? "Show fewer" : label}</button></>;
}

/** One line with the first of a list, and a button that opens the whole list in its place. The lines stand close together, so each takes its room for a finger from the side away from the other. */
export function FirstOf({ first, more, about, low, children }: { first: React.ReactNode; /** How many are not on the line. */ more: number; about: string; /** The lower of two such lines. */ low?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false), room = low ? "relative pt-0.5 pb-5.5 -mb-5.5" : "pt-5 pb-0.5 -mt-5", names = low && !open ? "break-words" : "truncate";
  return <div className={low ? "text-sm text-soft" : ""}>
    <p className="flex items-baseline gap-2"><span className={`min-w-0 ${names} ${room}`}>{open ? <strong className="font-semibold">{about[0].toUpperCase() + about.slice(1)}</strong> : first}</span>{more > 0 && <button type="button" className={`link relative min-w-11 shrink-0 pr-3 text-left ${room}`} aria-expanded={open} aria-label={open ? undefined : `${more} more ${about}`} onClick={() => setOpen(!open)}>{open ? "Show fewer" : `+${more}`}</button>}</p>
    <div hidden={!open}>{children}</div>
  </div>;
}

/** A row of labels, and a button that says what each of them means. */
export function Explained({ notes, className = "", children }: { notes: [label: string, note: string][]; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div className={className}>
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">{children}<button type="button" className="quiet -my-1.5 px-1.5 pointer-coarse:-my-2 pointer-coarse:min-w-11 pointer-coarse:justify-center" aria-expanded={open} aria-label="What these labels mean" title="What these labels mean" onClick={() => setOpen(!open)}><CircleHelp size={16} aria-hidden /></button></div>
    <dl hidden={!open} className="mt-2 max-w-[60ch] space-y-1.5 rounded-lg bg-sunk px-4 py-3 text-sm">{notes.map(([label, note]) => <div key={label}><dt className="inline font-semibold">{label}: </dt><dd className="inline text-soft">{note}</dd></div>)}</dl>
  </div>;
}

/** On a phone one line that says the most of it, and a button for the rest. A wider screen has room for all of it, without the line. */
export function Fold({ line, label, children }: { line: React.ReactNode; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <><p className="mt-1 text-sm text-muted sm:hidden">{line} <button type="button" className="link finger" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : label}</button></p>
    <div className={`mt-1 space-y-1 text-sm text-muted ${open ? "" : "max-sm:hidden"}`}>{children}</div></>;
}

/** Three lines on a phone, with a button for the rest. A wide screen has room for all of it. */
export function Clamped({ text }: { text: string }) {
  const [open, setOpen] = useState(false), [cut, setCut] = useState(text.length > 130), ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { const el = ref.current; if (el && !open && el.offsetParent) setCut(el.scrollHeight > el.clientHeight + 2); }, [open]);
  return <><span ref={ref} className={open ? "" : "max-sm:line-clamp-3"}>{text}</span>{(cut || open) && <button type="button" className="link text-sm sm:hidden pointer-coarse:py-3" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : "Show all"}</button>}</>;
}

/** A reader's text, with a button for the rest when it is long. A page of empty lines or one endless word cannot push the others away. */
export function LongText({ text, className = "" }: { text: string; className?: string }) {
  const [open, setOpen] = useState(false), [cut, setCut] = useState(text.length > 1000 || text.split("\n").length > 12), ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => { const el = ref.current; if (el && !open && el.offsetParent) setCut(el.scrollHeight > el.clientHeight + 2); }, [open, text]);
  return <><p ref={ref} className={`whitespace-pre-wrap break-words ${open ? "" : "line-clamp-12"} ${className}`}>{text}</p>{(cut || open) && <button type="button" className="link text-sm pointer-coarse:py-2.5" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Show less" : "Show more"}</button>}</>;
}

/** A row that can be wider than the screen. It fades at the side where there is more. */
export function Rail({ children, className = "", inner, ...rest }: { inner?: React.Ref<HTMLDivElement> } & React.ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, read = () => { el.dataset.more = `${el.scrollLeft > 4 ? "l" : ""}${el.scrollWidth - el.clientWidth - el.scrollLeft > 4 ? "r" : ""}`; };
    if (typeof inner === "function") inner(el); else if (inner) inner.current = el;
    const size = new ResizeObserver(read);
    size.observe(el); el.addEventListener("scroll", read, { passive: true });
    return () => { size.disconnect(); el.removeEventListener("scroll", read); };
  }, [inner]);
  // Words for a screen reader are taken out of the row, and only a row that they are placed in keeps them from making the page wider.
  return <div {...rest} ref={ref} className={`rail relative flex overflow-x-auto ${className}`}>{children}</div>;
}

/** Beside a list stand some forty filters, which come before it in the page because a phone has them above it. With the keyboard this goes past them. */
export const ToPapers = () => <a href="#papers" className="btn btn-main fixed top-2 left-2 z-50 -translate-y-20 focus:translate-y-0 max-lg:hidden">Skip to papers</a>;
