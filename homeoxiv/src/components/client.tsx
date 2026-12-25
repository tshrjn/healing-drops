"use client";
import { Bell, Check, ChevronDown, Copy, Download, Link2, Moon, Quote, Search, Share2, Star, Sun, X } from "lucide-react";
import Link from "@/components/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { follow, star, type Result } from "@/lib/act";
import { terms } from "@/lib/find";
import { signInPath } from "@/lib/format";
import type { Suggestion, Suggestions } from "@/lib/suggest";
import { Marked } from "./marked";

const PENDING = "after-sign-in";
/** What the reader was doing when asked to sign in. It is finished when they come back, if that is within 15 minutes. */
export const pending = {
  put(key: string, data = "") { try { sessionStorage.setItem(PENDING, JSON.stringify({ key, data, at: Date.now() })); } catch { /* private browsing */ } },
  take(key: string): string | null {
    try {
      const p = JSON.parse(sessionStorage.getItem(PENDING) ?? "null") as { key: string; data: string; at: number } | null;
      if (p?.key !== key) return null;
      sessionStorage.removeItem(PENDING);
      return Date.now() - p.at < 15 * 60_000 ? p.data : null;
    } catch { return null; }
  },
};
export const signInHref = (hash = "") => signInPath(location.pathname + location.search + hash);

/** Shows a change at once, and puts it back with a message if the server refuses. */
function useToggle(key: string, initial: boolean, signedIn: boolean, action: (on: boolean) => Promise<Result>) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const set = (next: boolean) => start(async () => {
    setOn(next); setError(null);
    const r = await action(next).catch((): Result => ({ ok: false, error: "No connection. Try again." }));
    if (r.ok) return router.refresh(); // other pages may hold an old count
    setOn(!next);
    if (r.signIn) { pending.put(key); router.push(signInHref()); } else setError(r.error);
  });
  // Only ever switches on: coming back from sign-in must not undo an earlier star.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (signedIn && pending.take(key) !== null && !initial) set(true); }, []);
  return { on, toggle: () => set(!on), busy, error };
}

/** `bar` is for the row that a phone keeps at the bottom of the screen: there the words stand above the buttons, not among them. */
const Problem = ({ text, bar }: { text: string | null; bar?: boolean }) => (text ? <span role="alert" className={`text-sm text-warn ${bar ? "above-bar" : ""}`}>{text}</span> : null);

export function StarButton({ id, count, initial, signedIn, big }: { id: string; count: number; initial: boolean; signedIn: boolean; big?: boolean }) {
  const t = useToggle(`star:${id}`, initial, signedIn, (on) => star({ id, on }));
  const n = count + (t.on ? 1 : 0) - (initial ? 1 : 0);
  return <>
    <button type="button" onClick={t.toggle} disabled={t.busy} aria-pressed={t.on} data-star className={big ? `btn ${t.on ? "btn-on" : ""}` : `quiet ${t.on ? "text-green" : ""}`}>
      <Star size={16} aria-hidden fill={t.on ? "currentColor" : "none"} /><span className={big || n > 0 ? "" : "sr-only"}><span className={big ? "" : "sr-only"}>{t.on ? "Starred" : "Star"}</span>{n > 0 && <> <span className="tabular-nums">{n}</span><span className="sr-only"> {n === 1 ? "reader has" : "readers have"} starred this</span></>}</span>
    </button><Problem text={t.error} bar={big} />
  </>;
}

export function FollowButton({ kind, id, initial, name, signedIn, quiet }: { kind: "author" | "institution" | "topic"; id: string; initial: boolean; name: string; signedIn: boolean; /** For lists, where many stand together. */ quiet?: boolean }) {
  const t = useToggle(`follow:${kind}:${id}`, initial, signedIn, (on) => follow({ kind, id, on }));
  return <span className="inline-flex items-center gap-2">
    <button type="button" onClick={t.toggle} disabled={t.busy} aria-pressed={t.on} aria-label={`${t.on ? "Unfollow" : "Follow"} ${name}`} className={`btn ${t.on ? "btn-on" : quiet ? "" : "btn-main"} ${quiet ? "min-h-8 px-3 py-1 text-[0.8125rem]" : ""}`}>{t.on && <Check size={15} aria-hidden />}{t.on ? "Following" : "Follow"}</button><Problem text={t.error} />
  </span>;
}

/** Copies the address of a page. Where the browser refuses, the address is shown, to be copied by hand. */
export function CopyLink({ path, big }: { path: string; big?: boolean }) {
  const [state, setState] = useState<"idle" | "done" | { url: string }>("idle");
  const copy = async () => {
    const url = new URL(path, location.origin).href;
    try { await navigator.clipboard.writeText(url); setState("done"); setTimeout(() => setState((s) => (s === "done" ? "idle" : s)), 2000); } catch { setState({ url }); }
  };
  const done = state === "done";
  return <>
    <button type="button" className={big ? "btn" : "quiet"} aria-label={big ? undefined : "Copy link"} onClick={copy}>{done ? <Check size={15} aria-hidden /> : <Link2 size={16} aria-hidden />}<span aria-live="polite">{done ? "Copied" : big && "Copy link"}</span></button>
    {typeof state === "object" && <span role="alert" className={`${big ? "above-bar" : "pl-2"} flex w-full items-center gap-2 py-1 text-sm text-ink`}>
      <label className="min-w-0 flex-1">Your browser blocked copying. Copy this address:<input readOnly autoFocus value={state.url} onFocus={(e) => e.currentTarget.select()} className="field mt-1 font-sans text-base" /></label>
      <button type="button" className="quiet self-end" aria-label="Close" onClick={() => setState("idle")}><X size={16} aria-hidden /></button>
    </span>}
  </>;
}

function CopyButton({ label, text }: { label: string; text: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return <button type="button" className="btn px-3" onClick={async () => {
    try { await navigator.clipboard.writeText(text); setState("done"); } catch { setState("failed"); }
    setTimeout(() => setState("idle"), 2000);
  }}>{state === "done" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}<span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copying was blocked" : label}</span></button>;
}

/** Opens where there is room, above or below its button, and never past the side of the screen. It closes when something in it is chosen. */
export function Menu({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null), panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      const t = e.target as Element;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(t) || t.closest("a")) { d.open = false; if (e instanceof KeyboardEvent) d.querySelector("summary")?.focus(); }
    };
    document.addEventListener("click", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, []);
  const place = () => {
    const d = ref.current, box = panel.current;
    if (!d?.open || !box) return;
    const { left, top, bottom } = d.getBoundingClientRect(), room = document.documentElement.clientWidth - 16 - box.offsetWidth;
    box.dataset.up = String(innerHeight - bottom < box.offsetHeight + 16 && top > innerHeight - bottom);
    box.style.left = `${Math.min(0, room - left)}px`;
    box.scrollIntoView({ block: "nearest" });
  };
  return <details ref={ref} className="relative" onToggle={place}><summary className="btn list-none">{label}<ChevronDown size={15} aria-hidden /></summary><div ref={panel} className="absolute left-0 z-20 mt-2 w-56 rounded-xl border border-rule bg-card p-1.5 shadow-lg shadow-ink/10 data-[up=true]:bottom-full data-[up=true]:mt-0 data-[up=true]:mb-2">{children}</div></details>;
}

/** A dialog in the middle of a wide screen, and a sheet at the bottom of a phone. It closes with its button, Escape or a click outside. */
export function CiteMenu({ path, retracted, ...p }: { path: string; retracted?: boolean; apa: string; ama: string; bibtex: string; ris: string }) {
  const box = useRef<HTMLDialogElement>(null), title = useId();
  return <>
    <button type="button" className="btn" aria-haspopup="dialog" onClick={() => box.current?.showModal()}><Quote size={15} aria-hidden />Cite</button>
    <dialog ref={box} aria-labelledby={title} onClick={(e) => { if (e.target === box.current) box.current.close(); }} className="sheet rounded-2xl border border-rule bg-card text-left whitespace-normal text-ink backdrop:bg-black/50">
      <div className="flex max-h-[80dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-rule py-2 pr-2 pl-5"><p id={title} className="font-display text-xl font-semibold">Cite this paper</p><form method="dialog"><button className="quiet px-3"><X size={17} aria-hidden />Close</button></form></div>
        <div className="space-y-5 overflow-y-auto px-5 py-4">
          {retracted && <p role="note" className="rounded-lg bg-warn-soft px-3 py-2 text-sm"><strong className="text-warn">This paper has been retracted.</strong> Do not cite it as evidence. If you write about the retraction, keep the word “Retracted” in the reference.</p>}
          {([["APA", p.apa], ["AMA", p.ama]] as const).map(([name, text]) => <div key={name}><div className="mb-1 flex items-center justify-between gap-3"><p className="text-sm font-bold">{name}</p><CopyButton label={`Copy ${name}`} text={text} /></div><p className="text-sm break-words text-soft select-all">{text}</p></div>)}
          <div className="border-t border-rule pt-3"><p className="mb-2 text-sm font-bold">For a reference manager</p><div className="flex flex-wrap gap-2">
            <a className="btn px-3" href={`${path}/cite?as=bib`} download><Download size={14} aria-hidden />.bib</a><a className="btn px-3" href={`${path}/cite?as=ris`} download><Download size={14} aria-hidden />.ris</a>
            <CopyButton label="Copy BibTeX" text={p.bibtex} /><CopyButton label="Copy RIS" text={p.ris} />
          </div></div>
        </div>
      </div>
    </dialog>
  </>;
}

/** On a touch screen only, and beside Copy link, which always works. */
export function ShareButton({ path, title }: { path: string; title: string }) {
  const [failed, setFailed] = useState(false), [able, setAble] = useState(false);
  useEffect(() => setAble(!!navigator.share), []);
  if (!able) return null;
  // Closing the share sheet without choosing anything is not a failure.
  return <button type="button" className="btn hidden pointer-coarse:inline-flex" onClick={() => { setFailed(false); navigator.share({ url: new URL(path, location.origin).href, title }).catch((e) => setFailed(e?.name !== "AbortError")); }}><Share2 size={15} aria-hidden /><span aria-live="polite">{failed ? "Not shared" : "Share"}</span></button>;
}

export function ThemeToggle({ row }: { /** A line of the phone menu. */ row?: boolean }) {
  // The page for a missing paper is put together in the browser, where the script in its head never runs.
  useLayoutEffect(() => {
    if (document.documentElement.dataset.theme) return;
    let kept: string | null = null;
    try { kept = localStorage.getItem("theme"); } catch { /* private browsing */ }
    document.documentElement.dataset.theme = kept === "dark" || kept === "light" ? kept : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }, []);
  return <button type="button" className={row ? "flex min-h-11 w-full items-center gap-2 rounded-md px-3 font-medium hover:bg-sunk sm:hidden" : "quiet px-2.5"} aria-label="Switch between light and dark" onClick={() => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* private browsing */ }
  }}><Moon size={18} aria-hidden className="dark:hidden" /><Sun size={18} aria-hidden className="hidden dark:block" />{row && <><span className="dark:hidden">Dark</span><span className="hidden dark:inline">Light</span></>}</button>;
}

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
type Choice = Suggestion;
const GROUPS = [["topics", "Topics"], ["people", "People"], ["places", "Institutions"], ["papers", "Papers"]] as const;

/** Suggests as the reader types. The arrow keys move through the list, Enter opens the chosen one, and Enter with none chosen searches. */
export function SearchBox({ initial = "", autoFocus }: { initial?: string; autoFocus?: boolean }) {
  const ref = useRef<HTMLInputElement>(null), router = useRouter(), id = useId();
  const [q, setQ] = useState(initial), [found, setFound] = useState<Suggestions | null>(null), [open, setOpen] = useState(false), [at, setAt] = useState(-1);
  const typed = useRef(false);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const slash = e.key === "/" && !e.metaKey && !e.ctrlKey && !typing(e.target);
      if (!(slash || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) || !ref.current?.offsetParent) return;
      e.preventDefault(); ref.current.focus(); ref.current.select();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const words = q.trim();
  useEffect(() => {
    if (!typed.current || words.length < 2) return;
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      const r = await fetch(`/api/suggest?q=${encodeURIComponent(words)}`, { signal: stop.signal }).then((x) => (x.ok ? (x.json() as Promise<Suggestions>) : null)).catch(() => null);
      if (!stop.signal.aborted) { setFound(r); setAt(-1); }
    }, 140);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [words]);
  const groups = found && words.length > 1 ? GROUPS.flatMap(([k, title]) => (found[k].length ? [{ title, items: found[k] as Choice[] }] : [])) : [];
  const flat = groups.flatMap((g) => g.items), all = `/search?q=${encodeURIComponent(words)}`, shown = open && flat.length > 0, mark = terms(words);
  const go = (href: string) => { setOpen(false); setAt(-1); setFound(null); if (href !== all) setQ(""); ref.current?.blur(); dispatchEvent(new CustomEvent("nav:start", { detail: href })); router.push(href); };
  const row = (n: number) => ({ id: `${id}-${n}`, role: "option" as const, "aria-selected": at === n, onMouseDown: (e: React.MouseEvent) => e.preventDefault(), onMouseMove: () => setAt(n), className: "flex min-h-9 cursor-pointer items-baseline justify-between gap-3 px-4 py-1.5 aria-selected:bg-sunk pointer-coarse:min-h-11 pointer-coarse:items-center" });
  return <form action="/search" role="search" className="relative w-full" onSubmit={(e) => { e.preventDefault(); if (words) go(at >= 0 && at < flat.length && shown ? flat[at].href : all); }}>
    <Search size={17} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
    <input ref={ref} name="q" type="search" value={q} autoFocus={autoFocus} maxLength={200} autoComplete="off" role="combobox" aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={shown && at >= 0 ? `${id}-${at}` : undefined}
      aria-label="Search papers, people and institutions" placeholder="Search papers, people, institutions" className="h-10 w-full rounded-full border border-control bg-card pointer-coarse:h-11 pr-4 pl-10 text-ink placeholder:text-muted"
      onChange={(e) => { typed.current = true; setQ(e.target.value); setOpen(true); setAt(-1); }} onFocus={() => setOpen(typed.current)} onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && shown) { e.preventDefault(); setOpen(false); }
        else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && flat.length) { e.preventDefault(); if (!shown) return setOpen(true); const n = flat.length + 1; setAt((a) => (e.key === "ArrowDown" ? (a + 1) % n : (a < 0 ? n - 1 : a - 1))); }
      }} />
    <div id={`${id}-list`} role="listbox" aria-label="Suggestions" hidden={!shown} className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-[70vh] overflow-y-auto rounded-2xl border border-rule bg-card py-2 text-sm shadow-lg shadow-ink/10">
      {shown && groups.map((g, i) => { const before = groups.slice(0, i).reduce((n, x) => n + x.items.length, 0); return <div key={g.title} role="group" aria-label={g.title}><p aria-hidden className="px-4 pt-2 pb-0.5 text-[0.8125rem] font-bold text-muted">{g.title}</p>
        {g.items.map((c, n) => <div key={c.href} {...row(before + n)} onClick={() => go(c.href)}><span className="min-w-0"><span className="line-clamp-2"><Marked text={c.label} terms={mark} /></span>{c.about && <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.8125rem] text-muted">{c.retracted && <strong className="rounded bg-warn px-1.5 text-paper">Retracted</strong>}{c.about}{c.alone && <span className="chip chip-warn py-0">No comparison group</span>}</span>}</span>{c.note && <span className="shrink-0 text-muted">{c.note}</span>}</div>)}
      </div>; })}
      {shown && <div {...row(flat.length)} onClick={() => go(all)}><span className="font-semibold text-royal">See all results for “{words}”</span></div>}
    </div>
    <span role="status" className="sr-only">{shown ? `${flat.length} suggestions` : ""}</span>
  </form>;
}

/** Shows the current search on the search page, and an empty box elsewhere. */
export function HeaderSearch() {
  const q = useSearchParams().get("q") ?? "", initial = usePathname() === "/search" ? q : "";
  return <SearchBox key={initial} initial={initial} />;
}

/** On a phone the header has room for one row, so its search box opens over it. */
export function PhoneSearch() {
  const [open, setOpen] = useState(false), button = useRef<HTMLButtonElement>(null), path = usePathname(), query = useSearchParams().toString();
  useEffect(() => setOpen(false), [path, query]);
  const close = () => { setOpen(false); button.current?.focus(); };
  return <>
    <button ref={button} type="button" className="quiet px-2.5 md:hidden" aria-label="Search" aria-expanded={open} onClick={() => setOpen(true)}><Search size={19} aria-hidden /></button>
    {open && <div className="absolute inset-0 z-10 flex items-center gap-1 bg-paper pr-2 pl-4 md:hidden" onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented) close(); }}><SearchBox autoFocus /><button type="button" className="quiet px-2.5" aria-label="Close search" onClick={close}><X size={19} aria-hidden /></button></div>}
  </>;
}

export function BellLink({ unread }: { unread: number }) {
  return <Link href="/notifications" className="quiet relative px-2.5" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}><Bell size={18} aria-hidden />{unread > 0 && <span className="absolute top-0 right-0 grid min-w-4.5 place-items-center rounded-full bg-green px-1 text-[0.6875rem] leading-4.5 font-bold text-on-green">{unread > 99 ? "99+" : unread}</span>}</Link>;
}

const KEYS = [["/ or Ctrl K", "Search"], ["j / k", "Next or previous paper"], ["Enter", "Open the selected paper"], ["s", "Star the selected paper"], ["?", "Show this list"]];

/** j and k move real focus between paper titles, so Enter and screen readers work as usual. */
export function Shortcuts() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      if (e.key === "?") { e.preventDefault(); dialog.current?.showModal(); return; }
      if (dialog.current?.open) return;
      const cards = [...document.querySelectorAll<HTMLElement>("[data-paper]")];
      const at = cards.findIndex((c) => c.contains(document.activeElement));
      if (e.key === "j" || e.key === "k") {
        const next = cards[at < 0 ? 0 : Math.min(cards.length - 1, Math.max(0, at + (e.key === "j" ? 1 : -1)))];
        next?.querySelector<HTMLElement>("h2 a")?.focus({ preventScroll: true });
        next?.scrollIntoView({ block: "center" });
      } else if (e.key === "s") (at >= 0 ? cards[at] : document.querySelector("[data-paper-page]"))?.querySelector<HTMLButtonElement>("[data-star]")?.click();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  return <>
    <button type="button" className="link hidden lg:inline" onClick={() => dialog.current?.showModal()}>Keyboard shortcuts</button>
    <dialog ref={dialog} aria-labelledby="keys" onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }} className="m-auto w-[min(26rem,92vw)] rounded-2xl border border-rule bg-card p-6 text-ink backdrop:bg-ink/50">
      <h2 id="keys" className="mb-4 font-display text-xl font-semibold">Keyboard shortcuts</h2>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-2.5">{KEYS.map(([k, v]) => <div key={k} className="contents"><dt><kbd className="rounded border border-rule-strong bg-sunk px-2 py-0.5 font-sans text-sm font-semibold">{k}</kbd></dt><dd className="text-soft">{v}</dd></div>)}</dl>
      <form method="dialog" className="mt-6 text-right"><button className="btn">Close</button></form>
    </dialog>
  </>;
}
