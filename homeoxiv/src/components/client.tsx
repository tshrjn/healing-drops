"use client";
import { Bell, Check, ChevronDown, Moon, Star, Sun } from "lucide-react";
import Link from "@/components/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { follow, star, type Result } from "@/lib/act";
import { signInPath } from "@/lib/format";

const PENDING = "after-sign-in";
/** A short message at the bottom of the page, also over a PDF in full screen. */
export const say = (text: string) => dispatchEvent(new CustomEvent("say", { detail: text }));
/** In the address a reader comes back to after signing in, when the browser would not keep what they had pressed. */
const AGAIN = "again", lost = () => void setTimeout(() => say("You are signed in, but what you did before could not be kept. Please do it again."), 400); // once the page listens
/** What the reader was doing when asked to sign in. It is finished when they come back, if that is within 15 minutes. */
export const pending = {
  /** False when the browser keeps nothing, as some do in a private window. The way back then says so, see `signInHref`. */
  put(key: string, data = ""): boolean { try { sessionStorage.setItem(PENDING, JSON.stringify({ key, data, at: Date.now() })); return true; } catch { return false; } },
  take(key: string): string | null {
    try {
      const p = JSON.parse(sessionStorage.getItem(PENDING) ?? "null") as { key: string; data: string; at: number } | null;
      if (p?.key !== key) return null;
      sessionStorage.removeItem(PENDING);
      if (Date.now() - p.at < 15 * 60_000) return p.data;
      lost();
      return null;
    } catch { return null; }
  },
};
export const signInHref = (hash = "", kept = true) => signInPath(location.pathname + (kept ? location.search : `${location.search ? `${location.search}&` : "?"}${AGAIN}=1`) + hash);
/** Tells a reader who has come back signed in that they have to do it again, instead of leaving them to think that it was done. */
function useLost() {
  const at = usePathname();
  useEffect(() => {
    const url = new URL(location.href);
    if (!url.searchParams.has(AGAIN)) return;
    url.searchParams.delete(AGAIN);
    history.replaceState(null, "", url.pathname + url.search + url.hash);
    lost();
  }, [at]);
}

/** Like useTransition for something that is saved, but over as soon as it is: a transition also waits for any refresh of the page that is under way. */
export function useBusy(): [boolean, (work: () => Promise<void>) => void] {
  const [busy, setBusy] = useState(false);
  return [busy, (work) => { setBusy(true); void work().finally(() => setBusy(false)); }];
}

/**
 * Shows a change at once, and puts it back with a message if the server refuses. Not inside a transition: React would hold the
 * change back until the save and the refresh of the page are done. A second press while the first is being saved is sent after it. Without an account it asks the reader to sign in, right at the button, and does what they pressed when they come back.
 */
function useToggle(key: string, initial: boolean, signedIn: boolean, action: (on: boolean) => Promise<Result>) {
  const [on, setOn] = useState(initial), [signIn, setSignIn] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wanted = useRef(initial), sending = useRef(false);
  const router = useRouter();
  const set = async (next: boolean) => {
    setOn(next); setError(null); wanted.current = next;
    if (sending.current) return;
    sending.current = true;
    let kept = !next, failed: Result | null = null;
    while (kept !== wanted.current && !failed) {
      const to = wanted.current, r = await action(to).catch((): Result => ({ ok: false, error: "No connection. Try again." }));
      if (r.ok) kept = to; else failed = r;
    }
    sending.current = false;
    if (kept === next) router.refresh(); // other pages may hold an old count
    if (!failed || failed.ok) return;
    setOn(kept); wanted.current = kept;
    if (failed.signIn) ask(); else setError(failed.error);
  };
  const keep = () => pending.put(key), ask = () => setSignIn(signInHref("", keep()));
  useEffect(() => {
    if (!signIn) return;
    const close = (e: Event) => { if (!(e instanceof KeyboardEvent) || e.key === "Escape") setSignIn(null); };
    document.addEventListener("click", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, [signIn]);
  // Only ever switches on: coming back from sign-in must not undo an earlier star.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (signedIn && pending.take(key) !== null && !initial) void set(true); }, []);
  // While accounts are not open, the server says so. Returns what it now shows, or null when nothing was switched.
  const toggle = () => { if (signIn) setSignIn(null); else if (!signedIn && document.body.dataset.accounts) ask(); else { void set(!on); return signedIn ? !on : null; } return null; };
  return { on, toggle, error, signIn, keep };
}

/** The way to an account, at the button that needs one. */
const SignInFirst = ({ t, to, className }: { t: { signIn: string | null; keep: () => void }; to: string; className: string }) => (t.signIn ? <span role="alert" className={`text-sm ${className}`}><Link href={t.signIn} onClick={t.keep} className="link inline-block pointer-coarse:py-2.5">Sign in to {to}</Link></span> : null);
const BUBBLE = "absolute z-20 rounded-lg border border-rule bg-card px-3 py-1.5 whitespace-nowrap shadow-md shadow-ink/10 pointer-coarse:py-0";

/** `bar` is for the row that a phone keeps at the bottom of the screen: there the words stand above the buttons, not among them. */
export const Problem = ({ text, bar }: { text: string | null; bar?: string | false }) => (text ? <span role="alert" className={`text-sm text-warn ${bar || ""}`}>{text}</span> : null);

export function StarButton({ id, count, initial, signedIn, big }: { id: string; count: number; initial: boolean; signedIn: boolean; big?: boolean }) {
  const t = useToggle(`star:${id}`, initial, signedIn, (on) => star({ id, on }));
  const n = count + (t.on ? 1 : 0) - (initial ? 1 : 0), [pressed, setPressed] = useState<"key" | "here" | null>(null);
  // From the keyboard it can be pressed while it is out of sight, or while a PDF has the whole screen. The answer then stands at the bottom of the screen.
  const bar = big && (pressed === "key" ? "above-bar by-key" : "above-bar");
  return <>
    <button type="button" onClick={(e) => { const key = !e.nativeEvent.isTrusted, now = t.toggle(); setPressed(key ? "key" : "here"); if (key && now !== null) say(now ? "Starred" : "Star removed"); }} aria-pressed={t.on} title={big ? undefined : t.on ? "Remove the star" : "Star"} data-star className={big ? `btn ${t.on ? "btn-on" : ""}` : `quiet ${t.on ? "text-green" : ""}`}>
      <Star key={String(t.on)} size={16} aria-hidden className={pressed && t.on ? "pop" : undefined} fill={t.on ? "currentColor" : "none"} /><span className={big || n > 0 ? "" : "sr-only"}><span className={big ? "" : "sr-only"}>{t.on ? "Starred" : "Star"}</span>{n > 0 && <> <span className="tabular-nums">{n}</span><span className="sr-only"> {n === 1 ? "reader has" : "readers have"} starred this</span></>}</span>
    </button><Problem text={t.error} bar={bar} /><SignInFirst t={t} to="star this paper" className={bar || `${BUBBLE} bottom-full left-0`} />
  </>;
}

export function FollowButton({ kind, id, initial, name, signedIn, quiet, plain }: { kind: "author" | "institution" | "topic"; id: string; initial: boolean; name: string; signedIn: boolean; /** For lists, where many stand together. */ quiet?: boolean; /** Only a word, for the list of what one follows. */ plain?: boolean }) {
  const t = useToggle(`follow:${kind}:${id}`, initial, signedIn, (on) => follow({ kind, id, on }));
  return <span className="relative inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    {plain ? <button type="button" onClick={t.toggle} aria-label={`${t.on ? "Unfollow" : "Follow"} ${name}`} className="quiet text-sm">{t.on ? "Unfollow" : "Follow"}</button> : <button type="button" onClick={t.toggle} aria-pressed={t.on} aria-label={`${t.on ? "Unfollow" : "Follow"} ${name}`} className={`btn btn-follow ${t.on ? "btn-on" : quiet ? "" : "btn-main"} ${quiet ? "min-h-8 px-3 py-1 text-note" : ""}`}>{t.on && <Check size={15} aria-hidden />}{t.on ? "Following" : "Follow"}</button>}<Problem text={t.error} /><SignInFirst t={t} to={`follow this ${kind}`} className={`${BUBBLE} top-full right-0 mt-1`} />
  </span>;
}

type Followed = { kind: "author" | "institution" | "topic"; id: string; name: string; href: string };
/** What the reader follows, each with a way to stop. A line stays until the page is left, so that a wrong press can be taken back. */
export function FollowedList({ items }: { items: Followed[] }) {
  const [seen, setSeen] = useState(items), added = items.filter((i) => !seen.some((s) => s.href === i.href));
  if (added.length) setSeen([...seen, ...added]);
  return <ul className="-mx-2">{seen.map((f) => <li key={f.href} className="flex items-center justify-between gap-1 rounded-md hover:bg-sunk"><Link href={f.href} className="flex min-h-7.5 min-w-0 flex-1 items-center px-2 py-1 text-sm text-soft hover:text-ink pointer-coarse:min-h-11">{f.name}</Link><FollowButton plain kind={f.kind} id={f.id} name={f.name} initial signedIn /></li>)}</ul>;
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
  return <details ref={ref} className="relative" onToggle={place}><summary className="btn list-none">{label}<ChevronDown size={15} aria-hidden /></summary><div ref={panel} className="menu absolute left-0 z-20 mt-2 w-56 rounded-xl border border-rule bg-card p-1.5 shadow-lg shadow-ink/10 data-[up=true]:bottom-full data-[up=true]:mt-0 data-[up=true]:mb-2">{children}</div></details>;
}

export function switchTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch { /* private browsing */ }
}
export function ThemeToggle({ row }: { /** A line of the phone menu. */ row?: boolean }) {
  // The page for a missing paper is put together in the browser, where the script in its head never runs.
  useLayoutEffect(() => {
    if (document.documentElement.dataset.theme) return;
    let kept: string | null = null;
    try { kept = localStorage.getItem("theme"); } catch { /* private browsing */ }
    document.documentElement.dataset.theme = kept === "dark" || kept === "light" ? kept : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }, []);
  return <button type="button" className={row ? "flex min-h-11 w-full items-center gap-2 rounded-md px-3 font-medium hover:bg-sunk sm:hidden" : "quiet px-2.5"} aria-label="Switch between light and dark" onClick={switchTheme}><Moon size={18} aria-hidden className="dark:hidden" /><Sun size={18} aria-hidden className="hidden dark:block" />{row && <><span className="dark:hidden">Dark</span><span className="hidden dark:inline">Light</span></>}</button>;
}

export const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/**
 * Goes to the part of the page that the address names after the #. The browser does that by itself only if the part is laid out
 * by the time the page has loaded, and the page arrives in two pieces, of which the second is hidden for a few frames.
 * A page that is loaded again stays where it was.
 */
export function Landing() {
  useEffect(() => {
    if (!location.hash || (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type !== "navigate") return;
    const until = performance.now() + 3000;
    let frame = 0;
    const land = () => {
      if (scrollY) return;
      const part = document.getElementById(location.hash.slice(1));
      if (part?.getClientRects().length) part.scrollIntoView();
      else if (performance.now() < until) frame = requestAnimationFrame(land);
    };
    land();
    return () => cancelAnimationFrame(frame);
  }, []);
  return null;
}

/** Stands in the header of everyone who is signed in. */
export function BellLink({ unread }: { unread: number }) {
  useLost();
  return <Link href="/notifications" className="quiet relative px-2.5" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}><Bell size={18} aria-hidden />{unread > 0 && <span className="absolute top-0 right-0 grid min-w-4.5 place-items-center rounded-full bg-green px-1 text-xs leading-4.5 font-bold text-on-green">{unread > 99 ? "99+" : unread}</span>}</Link>;
}

