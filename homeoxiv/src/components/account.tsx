"use client";
import { Menu as MenuIcon } from "lucide-react";
import Link from "@/components/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { eraseMe, markRead, rename } from "@/lib/act";
import { drafts } from "@/lib/drafts";
import { BRAND } from "@/lib/brand";
import { signInHref, ThemeToggle } from "./client";

/** Sends the reader back to the page they were on. */
export function SignInLink() {
  const router = useRouter();
  return <Link href="/sign-in" className="btn btn-main ml-1" onClick={(e) => { if (e.metaKey || e.ctrlKey || location.pathname.startsWith("/sign-")) return; e.preventDefault(); router.push(signInHref()); }}>Sign in</Link>;
}

/** Marks the page itself, and the part of the site that a page such as the notes in the library belongs to. */
const current = (path: string, href: string) => (path === href ? "page" : href !== "/" && path.startsWith(`${href}/`) ? "true" : undefined);
export function MainNav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return <nav aria-label="Main" className="hidden items-center gap-1 lg:ml-auto lg:flex">{links.map((l) => <Link key={l.href} href={l.href} aria-current={current(path, l.href)} className="quiet aria-[current]:bg-sunk aria-[current]:font-semibold aria-[current]:text-ink">{l.label}</Link>)}</nav>;
}

/** The small-screen menu. It also holds the links the wide header leaves out. */
export function NavMenu({ links }: { links: { href: string; label: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  useEffect(() => {
    const close = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) { d.open = false; if (e instanceof KeyboardEvent) d.querySelector("summary")?.focus(); }
    };
    document.addEventListener("click", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, []);
  return <details ref={ref} className="relative lg:hidden"><summary className="quiet list-none px-2.5" aria-label="Menu"><MenuIcon size={19} aria-hidden /></summary>
    <nav aria-label="Menu" className="menu absolute right-0 z-40 mt-2 w-52 rounded-xl border border-rule bg-card p-1.5 shadow-lg shadow-ink/10">{links.map((l) => <Link key={l.href} href={l.href} aria-current={current(path, l.href)} className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-sunk aria-[current]:text-green">{l.label}</Link>)}<ThemeToggle row /></nav>
  </details>;
}

/** Leads to what a notification is about, and marks it as read, also when it is opened in a new tab. */
export function Notice({ id, unread, href, className, children }: { id: string; unread: boolean; href: string; className: string; children: React.ReactNode }) {
  const router = useRouter();
  const read = () => { if (unread) markRead({ id }).then((r) => { if (r.ok) router.refresh(); }, () => {}); };
  return <Link href={href} className={className} onClick={read} onAuxClick={(e) => { if (e.button === 1) read(); }}>{children}</Link>;
}

export function MarkRead() {
  const router = useRouter();
  const [busy, start] = useTransition();
  return <button type="button" className="btn" disabled={busy} onClick={() => start(async () => { await markRead({}).catch(() => {}); router.refresh(); })}>Mark all as read</button>;
}

export function ChangeName({ name }: { name: string }) {
  const router = useRouter();
  const [text, setText] = useState(name), [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null), [busy, start] = useTransition();
  return <form className="mt-10 max-w-prose border-t border-rule pt-6" onSubmit={(e) => {
    e.preventDefault(); setMessage(null);
    start(async () => {
      const r = await rename({ name: text }).catch(() => ({ ok: false as const, error: "No connection. Try again." }));
      if (!r.ok) return setMessage({ ok: false, text: r.error });
      setMessage({ ok: true, text: "Saved." });
      if (location.pathname === `/u/${r.id}`) router.refresh(); else router.replace(`/u/${r.id}`);
    });
  }}>
    <label htmlFor="your-name" className="font-display text-xl font-semibold">Your name</label>
    <p id="your-name-hint" className="mt-1 text-soft">Shown beside your comments. It does not have to be your real name.</p>
    <div className="mt-3 flex flex-wrap items-center gap-2"><input id="your-name" aria-describedby="your-name-hint" autoComplete="name" required maxLength={80} value={text} onChange={(e) => setText(e.target.value)} className="field max-w-sm flex-1" /><button className="btn" disabled={busy || !text.trim() || text.trim() === name}>{busy ? "Saving" : "Save name"}</button></div>
    {message && <p role={message.ok ? "status" : "alert"} className={`mt-2 text-sm ${message.ok ? "" : "text-warn"}`}>{message.text}</p>}
  </form>;
}

export function AccountData({ signOut, suspended }: { signOut: React.ReactNode; suspended?: boolean }) {
  const [step, setStep] = useState<"" | "ask" | "busy" | "kept">("");
  const [error, setError] = useState<string | null>(null);
  async function erase() {
    setStep("busy"); setError(null);
    const r = await eraseMe({}).catch(() => ({ ok: false as const, error: "No connection. Try again." }));
    if (!r.ok) { setError(r.error); return setStep("ask"); }
    drafts.clear();
    // It stays on "Deleting..." until the front page has replaced this one.
    if (r.id === "data") setStep("kept"); else location.assign("/");
  }
  if (step === "kept") return <section className="mt-10 max-w-prose border-t border-rule pt-6"><p role="status">Your stars, follows, highlights, notes, notifications and comments are deleted. Your sign-in could not be deleted, so your name and email address are still held for it. To have those removed, write to <a className="link" href={`mailto:${BRAND.contact}`}>{BRAND.contact}</a>.</p><div className="mt-3">{signOut}</div></section>;
  return (
    <section aria-labelledby="your-data" aria-busy={step === "busy"} className="mt-10 max-w-prose border-t border-rule pt-6">
      <h2 id="your-data" className="font-display text-xl font-semibold">Your data</h2>
      <p className="mt-1 text-soft">You can delete everything this site holds about you: stars, follows, highlights, notes, notifications and the text of your comments, and your sign-in.{suspended && " Because your account is suspended, a scrambled code made from your email address stays, with the date of the suspension. It cannot be turned back into the address, and it keeps the suspension in place if you sign up with that address again."}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {step === "busy" ? <p role="status" className="py-1.5 font-semibold">Deleting... This can take a few seconds.</p>
          : step === "ask" ? <><span>This cannot be undone.</span><button type="button" className="btn border-warn text-warn" onClick={erase}>Delete my data</button><button type="button" className="btn" onClick={() => { setStep(""); setError(null); }}>Keep it</button></>
          : <button type="button" className="btn" onClick={() => setStep("ask")}>Delete my data</button>}
        {step !== "busy" && signOut}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-warn">{error}</p>}
    </section>
  );
}
