"use client";
import { Bell, Check, Copy, Download, Link2, Moon, Quote, Search, Share2, Star, Sun } from "lucide-react";
import Link from "@/components/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { follow, star, type Result } from "@/lib/act";
import { signInPath } from "@/lib/format";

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

const Problem = ({ text }: { text: string | null }) => (text ? <span role="alert" className="text-sm text-warn">{text}</span> : null);

export function StarButton({ id, count, initial, signedIn, big }: { id: string; count: number; initial: boolean; signedIn: boolean; big?: boolean }) {
  const t = useToggle(`star:${id}`, initial, signedIn, (on) => star({ id, on }));
  const n = count + (t.on ? 1 : 0) - (initial ? 1 : 0);
  return <>
    <button type="button" onClick={t.toggle} disabled={t.busy} aria-pressed={t.on} data-star className={big ? `btn ${t.on ? "btn-on" : ""}` : `quiet ${t.on ? "text-green" : ""}`}>
      <Star size={16} aria-hidden fill={t.on ? "currentColor" : "none"} /><span className={big ? "" : "sr-only"}>{t.on ? "Starred" : "Star"}</span>{n > 0 || !big ? <span className="tabular-nums">{n}</span> : null}<span className="sr-only">{n === 1 ? "reader has" : `${n > 0 || !big ? "" : "No "}readers have`} starred this</span>
    </button><Problem text={t.error} />
  </>;
}

export function FollowButton({ kind, id, initial, name, signedIn }: { kind: "author" | "institution" | "topic"; id: string; initial: boolean; name: string; signedIn: boolean }) {
  const t = useToggle(`follow:${kind}:${id}`, initial, signedIn, (on) => follow({ kind, id, on }));
  return <span className="inline-flex items-center gap-2">
    <button type="button" onClick={t.toggle} disabled={t.busy} aria-pressed={t.on} aria-label={`${t.on ? "Unfollow" : "Follow"} ${name}`} className={`btn ${t.on ? "btn-on" : "btn-main"}`}>{t.on && <Check size={15} aria-hidden />}{t.on ? "Following" : "Follow"}</button><Problem text={t.error} />
  </span>;
}

export function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="quiet" aria-label="Copy link" onClick={async () => { try { await navigator.clipboard.writeText(new URL(path, location.origin).href); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* the title is still a link */ } }}>
    {done ? <Check size={15} aria-hidden /> : <Link2 size={16} aria-hidden />}<span aria-live="polite">{done && "Copied"}</span>
  </button>;
}

function CopyButton({ label, text }: { label: string; text: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return <button type="button" className="btn px-3" onClick={async () => {
    try { await navigator.clipboard.writeText(text); setState("done"); } catch { setState("failed"); }
    setTimeout(() => setState("idle"), 2000);
  }}>{state === "done" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}<span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copying was blocked" : label}</span></button>;
}

/** Opens below its button, and moves left when it would run off the screen. */
function Menu({ label, icon, up, children }: { label: string; icon: React.ReactNode; up?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null), panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) { d.open = false; if (e instanceof KeyboardEvent) d.querySelector("summary")?.focus(); }
    };
    document.addEventListener("click", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, []);
  const place = () => {
    const d = ref.current, box = panel.current;
    if (!d?.open || !box) return;
    const left = d.getBoundingClientRect().left, room = document.documentElement.clientWidth - 16 - box.offsetWidth;
    box.style.left = `${Math.min(0, room - left)}px`;
    box.scrollIntoView({ block: "nearest" });
  };
  return <details ref={ref} className="relative" onToggle={place}><summary className="btn list-none">{icon}{label}</summary><div ref={panel} className={`absolute left-0 z-20 w-[min(27rem,calc(100vw-2rem))] rounded-xl border border-rule bg-card p-4 shadow-lg shadow-ink/10 ${up ? "bottom-full mb-2" : "mt-2"}`}>{children}</div></details>;
}

export function CiteMenu({ path, up, ...p }: { path: string; up?: boolean; apa: string; ama: string; bibtex: string; ris: string }) {
  return <Menu label="Cite" up={up} icon={<Quote size={15} aria-hidden />}>
    <div className="max-h-[65vh] space-y-4 overflow-y-auto">
      {([["APA", p.apa], ["AMA", p.ama]] as const).map(([name, text]) => <div key={name}><div className="mb-1 flex items-center justify-between gap-3"><h3 className="text-sm font-bold">{name}</h3><CopyButton label={`Copy ${name}`} text={text} /></div><p className="text-sm break-words text-soft select-all">{text}</p></div>)}
      <div className="border-t border-rule pt-3"><h3 className="mb-2 text-sm font-bold">For a reference manager</h3><div className="flex flex-wrap gap-2">
        <a className="btn px-3" href={`${path}/cite?as=bib`} download><Download size={14} aria-hidden />.bib</a><a className="btn px-3" href={`${path}/cite?as=ris`} download><Download size={14} aria-hidden />.ris</a>
        <CopyButton label="Copy BibTeX" text={p.bibtex} /><CopyButton label="Copy RIS" text={p.ris} />
      </div></div>
    </div>
  </Menu>;
}

export function ShareButton({ path, title }: { path: string; title: string }) {
  const [done, setDone] = useState<string | null>(null);
  return <button type="button" className="btn" onClick={async () => {
    const url = new URL(path, location.origin).href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ url, title }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(url); setDone("Link copied"); } catch { setDone("Copying was blocked"); }
    setTimeout(() => setDone(null), 2000);
  }}><Share2 size={15} aria-hidden /><span aria-live="polite">{done ?? "Share"}</span></button>;
}

export function ThemeToggle() {
  return <button type="button" className="quiet px-2.5" aria-label="Switch between light and dark" onClick={() => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* private browsing */ }
  }}><Moon size={18} aria-hidden className="dark:hidden" /><Sun size={18} aria-hidden className="hidden dark:block" /></button>;
}

export function SearchBox({ initial = "", autoFocus }: { initial?: string; autoFocus?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const slash = e.key === "/" && !e.metaKey && !e.ctrlKey && !t.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if (!(slash || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) || !ref.current?.offsetParent) return;
      e.preventDefault(); ref.current.focus();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  return <form action="/search" role="search" className="relative w-full">
    <Search size={17} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
    <input ref={ref} name="q" type="search" defaultValue={initial} key={initial} autoFocus={autoFocus} maxLength={200} aria-label="Search papers, people and institutions" placeholder="Search papers, people, institutions" className="h-10 w-full rounded-full border border-rule-strong bg-card pr-4 pl-10 text-ink placeholder:text-muted" />
  </form>;
}

/** Shows the current search on the search page, and an empty box elsewhere. */
export function HeaderSearch() {
  const q = useSearchParams().get("q") ?? "";
  return <SearchBox initial={usePathname() === "/search" ? q : ""} />;
}

export function BellLink({ unread }: { unread: number }) {
  return <Link href="/notifications" className="quiet relative px-2.5" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}><Bell size={18} aria-hidden />{unread > 0 && <span className="absolute top-0 right-0 grid min-w-4.5 place-items-center rounded-full bg-green px-1 text-[0.6875rem] leading-4.5 font-bold text-on-green">{unread > 99 ? "99+" : unread}</span>}</Link>;
}

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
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
