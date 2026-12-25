"use client";
import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { terms, type Term } from "@/lib/find";
import type { Suggestion, Suggestions } from "@/lib/suggest";
import { typing } from "./client";
import { Marked } from "./marked";

const GROUPS = [["topics", "Topics"], ["people", "People"], ["places", "Institutions"], ["papers", "Papers"]] as const;
/** What fits the words so far, in groups. Nothing before the second letter, unless `start` asks for topics to begin with. */
export function useSuggestions(words: string, start = false): { title: string; items: Suggestion[] }[] {
  const [found, setFound] = useState<Suggestions | null>(null);
  useEffect(() => {
    if (words.length < 2 && !start) return setFound(null);
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      const r = await fetch(`/api/suggest?q=${encodeURIComponent(words)}`, { signal: stop.signal }).then((x) => (x.ok ? (x.json() as Promise<Suggestions>) : null)).catch(() => null);
      if (!stop.signal.aborted) setFound(r);
    }, words ? 140 : 0);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [words, start]);
  return found && (words.length > 1 || start) ? GROUPS.flatMap(([k, title]) => (found[k].length ? [{ title, items: found[k] }] : [])) : [];
}

export const searchHref = (words: string) => `/search?q=${encodeURIComponent(words)}`;
/** Opens a page and starts the line at the top, which otherwise only sees links. */
export function useGo() {
  const router = useRouter();
  return (href: string) => { dispatchEvent(new CustomEvent("nav:start", { detail: href })); router.push(href); };
}

export const OPTION = "flex min-h-9 cursor-pointer items-baseline justify-between gap-3 px-4 py-1.5 aria-selected:bg-sunk pointer-coarse:min-h-11 pointer-coarse:items-center";
export const GroupName = ({ children }: { children: React.ReactNode }) => <p aria-hidden className="px-4 pt-2 pb-0.5 text-[0.8125rem] font-bold text-muted">{children}</p>;
export const Suggested = ({ item: c, mark }: { item: Suggestion; mark: Term[] }) => <><span className="min-w-0"><span className="line-clamp-2"><Marked text={c.label} terms={mark} /></span>{c.about && <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.8125rem] text-muted">{c.retracted && <strong className="rounded bg-warn px-1.5 text-paper">Retracted</strong>}{c.about}{c.alone && <span className="chip chip-warn py-0">No comparison group</span>}{c.trial && <span className="chip chip-warn py-0">A report of this trial was retracted</span>}</span>}</span>{c.note && <span className="shrink-0 text-muted">{c.note}</span>}</>;
export const Kbd = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <kbd className={`rounded border border-rule-strong bg-sunk px-1.5 py-0.5 font-sans text-[0.8125rem] font-semibold whitespace-nowrap text-soft ${className}`}>{children}</kbd>;

const never = () => () => {};
/** The name of the key for shortcuts, which is another one on a Mac. */
export const useCtrl = () => (useSyncExternalStore(never, () => /Mac|iP(hone|ad)/.test(navigator.platform), () => false) ? "\u2318 " : "Ctrl ");

/** Suggests as the reader types. The arrow keys move through the list, Enter opens the chosen one, and Enter with none chosen searches. */
export function SearchBox({ initial = "", autoFocus, hint, start = false }: { initial?: string; autoFocus?: boolean; /** Offers topics before anything is typed. */ start?: boolean; /** Shows the keys that open the list of commands. */ hint?: boolean }) {
  const ref = useRef<HTMLInputElement>(null), visit = useGo(), id = useId(), ctrl = useCtrl();
  const [q, setQ] = useState(initial), [typed, setTyped] = useState(false), [open, setOpen] = useState(start), [at, setAt] = useState(-1);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || typing(e.target) || document.querySelector("dialog[open]") || !ref.current?.offsetParent) return;
      e.preventDefault(); ref.current.focus(); ref.current.select();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const words = q.trim(), groups = useSuggestions(typed || start ? words : "", start);
  const flat = groups.flatMap((g) => g.items), all = searchHref(words), shown = open && flat.length > 0, mark = terms(words);
  // A choice in a list that has changed would open something else.
  const list = flat.map((f) => f.href).join(" ");
  useEffect(() => setAt(-1), [list]);
  const go = (href: string) => { setOpen(false); setAt(-1); if (href !== all) setQ(""); ref.current?.blur(); visit(href); };
  const row = (n: number) => ({ id: `${id}-${n}`, role: "option" as const, "aria-selected": at === n, onMouseDown: (e: React.MouseEvent) => e.preventDefault(), onMouseMove: () => setAt(n), className: OPTION });
  return <form action="/search" role="search" className="relative w-full" onSubmit={(e) => { e.preventDefault(); if (words) go(at >= 0 && at < flat.length && shown ? flat[at].href : all); }}>
    <Search size={17} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
    <input ref={ref} name="q" type="search" value={q} autoFocus={autoFocus} maxLength={200} autoComplete="off" role="combobox" aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={shown && at >= 0 ? `${id}-${at}` : undefined}
      aria-label="Search papers, people and institutions" placeholder="Search papers, people, institutions" className="h-10 w-full rounded-full border border-control bg-card pointer-coarse:h-11 pr-4 pl-10 text-ellipsis text-ink md:pr-18 placeholder:text-muted"
      onChange={(e) => { setTyped(true); setQ(e.target.value); setOpen(true); setAt(-1); }} onFocus={() => setOpen(typed || start)} onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        // With nothing typed, one press is enough to leave a search box that has just opened.
        if (e.key === "Escape" && shown) { if (words) e.preventDefault(); setOpen(false); }
        else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && flat.length) { e.preventDefault(); if (!shown) return setOpen(true); const n = flat.length + (words ? 1 : 0); setAt((a) => (e.key === "ArrowDown" ? (a + 1) % n : (a < 0 ? n - 1 : a - 1))); }
      }} />
    {hint && !q && <button type="button" className="absolute top-1/2 right-2 grid min-h-7 -translate-y-1/2 place-items-center rounded px-1 pointer-coarse:hidden" aria-haspopup="dialog" onClick={() => dispatchEvent(new Event("palette:open"))}><span><Kbd>{ctrl}K</Kbd><span className="sr-only">, open the list of commands</span></span></button>}
    <div id={`${id}-list`} role="listbox" aria-label="Suggestions" hidden={!shown} className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-[70vh] overflow-y-auto rounded-2xl border border-rule bg-card py-2 text-sm shadow-lg shadow-ink/10">
      {shown && groups.map((g, i) => { const before = groups.slice(0, i).reduce((n, x) => n + x.items.length, 0); return <div key={g.title} role="group" aria-label={g.title}><GroupName>{g.title}</GroupName>
        {g.items.map((c, n) => <div key={c.href} {...row(before + n)} onClick={() => go(c.href)}><Suggested item={c} mark={mark} /></div>)}
      </div>; })}
      {shown && words && <div {...row(flat.length)} onClick={() => go(all)}><span className="font-semibold text-royal">See all results for “{words}”</span></div>}
    </div>
    <span role="status" className="sr-only">{shown ? `${flat.length} suggestions` : ""}</span>
  </form>;
}

/** Shows the current search on the search page, and an empty box elsewhere. */
export function HeaderSearch() {
  const q = useSearchParams().get("q") ?? "", initial = usePathname() === "/search" ? q : "";
  return <SearchBox hint key={initial} initial={initial} />;
}

/** On a phone the header has room for one row, so its search box opens over it. The front page and the search page have a box of their own. */
export function PhoneSearch() {
  const [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null), path = usePathname(), query = useSearchParams().toString();
  useEffect(() => setOpen(false), [path, query]);
  const close = () => { setOpen(false); button.current?.focus(); };
  if (path === "/" || path === "/search") return null;
  return <>
    <button ref={button} type="button" className="quiet px-2.5 md:hidden" aria-label="Search" aria-expanded={open} onClick={() => setOpen(true)}><Search size={19} aria-hidden /></button>
    {open && <div className="absolute inset-0 z-10 flex items-center gap-1 bg-paper pr-2 pl-4 md:hidden" onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented) close(); }}><SearchBox autoFocus start /><button type="button" className="quiet px-2.5" aria-label="Close search" onClick={close}><X size={19} aria-hidden /></button></div>}
  </>;
}
