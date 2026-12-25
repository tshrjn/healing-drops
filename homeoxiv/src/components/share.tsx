"use client";
import { Check, Copy, Download, Link2, Mail, Quote, Share2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Citations } from "@/lib/cite";
import { copyText } from "@/lib/copy";
import { doiHref, paperHref } from "@/lib/format";
import { say } from "./client";
import { Rail } from "./more";

/** Copies the address of a page. Where the browser refuses, the address is shown, to be copied by hand. */
export function CopyLink({ path, label = "Copy link", words }: { path: string; label?: string; /** Shown beside the mark. */ words?: string }) {
  const [state, setState] = useState<"idle" | "done" | { url: string }>("idle");
  const copy = async () => {
    const url = new URL(path, location.origin).href;
    if (!await copyText(url)) return setState({ url });
    setState("done"); setTimeout(() => setState((s) => (s === "done" ? "idle" : s)), 2000);
  };
  const done = state === "done";
  return <>
    <button type="button" className="quiet" aria-label={label} title={words ? undefined : label} onClick={copy}>{done ? <Check size={15} aria-hidden /> : <Link2 size={16} aria-hidden />}<span aria-live="polite">{done ? "Copied" : words ?? ""}</span></button>
    {typeof state === "object" && <span role="alert" className="flex w-full items-center gap-2 py-1 pl-2 text-sm text-ink">
      <label className="min-w-0 flex-1">Your browser blocked copying. Copy this address:<input readOnly autoFocus value={state.url} onFocus={(e) => e.currentTarget.select()} className="field mt-1 font-sans text-base" /></label>
      <button type="button" className="quiet self-end" aria-label="Close" onClick={() => setState("idle")}><X size={16} aria-hidden /></button>
    </span>}
  </>;
}

export function CopyButton({ label, text, icon: Icon = Copy, row, className, mark }: { label: string; /** What the list of commands finds it by. */ mark?: { [name: `data-${string}`]: boolean }; text: string; icon?: typeof Copy; /** A line of its own in a menu. */ row?: boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return <button type="button" {...mark} className={row ? ROW : className ?? "btn px-3"} onClick={async (e) => {
    const ok = await copyText(text), unseen = !e.nativeEvent.isTrusted;
    setState(ok ? "done" : "failed");
    // Pressed from the list of commands, when the button itself may be out of sight.
    if (unseen) say(ok ? "Copied" : "That did not work. Your browser may have blocked copying.");
    setTimeout(() => setState("idle"), 2000);
  }}>{state === "done" ? <Check size={row ? 17 : 14} aria-hidden /> : <Icon size={row ? 17 : 14} aria-hidden />}<span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copying was blocked. Select the text and copy it" : label}</span></button>;
}
const ROW = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-semibold hover:bg-sunk";

/** A dialog in the middle of a wide screen, and a sheet at the bottom of a phone. It closes with its button, Escape or a click outside. What is in it exists only while it is open, unless `keep`. */
export function Sheet({ button, title, children, footer, keep, first = "[data-body] :is(a, button)", note, onOpen, onToggle }: { button: (open: () => void) => React.ReactNode; title: string; /** What the keyboard is at when it opens: what the reader came for, and not the button that closes it again. */ first?: string; /** The id of a warning in it, which a screen reader then says with the title. */ note?: string; children: React.ReactNode; /** Stays in sight below what scrolls. */ footer?: React.ReactNode; keep?: boolean; onOpen?: () => void; onToggle?: (open: boolean) => void }) {
  const box = useRef<HTMLDialogElement>(null), id = useId(), [open, setOpen] = useState(false), rest = useRef<Element | null>(null);
  // Some of it arrives after the sheet has opened. The focus moves once, and not when the reader has moved it by then.
  useEffect(() => {
    const el = open && rest.current ? box.current?.querySelector<HTMLElement>(first) : null;
    if (!el) return;
    if (document.activeElement === rest.current) el.focus({ preventScroll: true });
    rest.current = null;
  });
  return <>
    {button(() => { setOpen(true); onToggle?.(true); onOpen?.(); box.current?.showModal(); rest.current = document.activeElement; })}
    <dialog ref={box} aria-labelledby={id} aria-describedby={note} onClose={() => { setOpen(false); onToggle?.(false); }} onClick={(e) => { if (e.target === box.current) box.current.close(); }} className="sheet rounded-2xl border border-rule bg-card text-left font-sans text-base font-normal whitespace-normal text-ink backdrop:bg-black/50">
      {(open || keep) && <div className="flex max-h-[80dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-rule py-2 pr-2 pl-5"><p id={id} className="font-display text-xl font-semibold">{title}</p><form method="dialog"><button className="quiet px-3"><X size={17} aria-hidden />Close</button></form></div>
        <div data-body className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
        {footer}
      </div>}
    </dialog>
  </>;
}

const FORMS: [keyof Citations, string][] = [["apa", "APA"], ["ama", "AMA"], ["vancouver", "Vancouver"], ["bibtex", "BibTeX"], ["ris", "RIS"], ["markdown", "Markdown"]];
const FORM = "cite";
/** The form of the reference that this reader chose last. */
export const lastForm = (): keyof Citations | null => { try { const last = localStorage.getItem(FORM); return FORMS.find(([k]) => k === last)?.[0] ?? null; } catch { return null; /* private browsing */ } };

/**
 * One form of the reference at a time, and first the one that this reader used last. Copying and the files stay in sight below it.
 * The texts are fetched when a card asks for them, because a list of twenty papers would otherwise carry them all.
 */
export function CiteMenu({ id, retracted, trial, texts, small }: { id: string; retracted?: boolean; /** Another report of the same trial was retracted. */ trial?: boolean; texts?: Citations; /** On a card. */ small?: boolean }) {
  const path = `${paperHref(id)}/cite`, [got, setGot] = useState<Citations | "failed" | null>(texts ?? null), [form, setForm] = useState<keyof Citations>("apa"), row = useId();
  const load = () => {
    const last = lastForm(); if (last) setForm(last);
    if (!got || got === "failed") { setGot(null); fetch(`${path}?as=json`).then((r) => (r.ok ? (r.json() as Promise<Citations>) : Promise.reject())).then(setGot, () => setGot("failed")); }
  };
  const choose = (k: keyof Citations) => { setForm(k); try { localStorage.setItem(FORM, k); } catch { /* private browsing */ } };
  const all = got && got !== "failed" ? got : null, name = FORMS.find(([k]) => k === form)![1], code = form === "bibtex" || form === "ris" ? "font-mono whitespace-pre" : form === "markdown" ? "font-mono break-words" : "font-sans break-words";
  const keys = (e: React.KeyboardEvent) => {
    const at = FORMS.findIndex(([k]) => k === form), to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: FORMS.length - 1 }[e.key];
    if (to === undefined) return;
    const [next] = FORMS[(to + FORMS.length) % FORMS.length];
    e.preventDefault(); choose(next); document.getElementById(`${row}-${next}`)?.focus();
  };
  return <Sheet keep={!!texts} title="Cite this paper" first="[data-foot] button" note={retracted || trial ? `${row}-note` : undefined} onOpen={load} button={(open) => <button type="button" data-cite className={small ? "quiet" : "btn"} aria-haspopup="dialog" aria-label={small ? "Cite" : undefined} title={small ? "Cite" : undefined} onClick={open}><Quote size={15} aria-hidden />{!small && "Cite"}</button>}
    footer={all && <div data-foot className="flex flex-wrap items-center gap-2 border-t border-rule px-5 py-3">
      <CopyButton key={form} label={`Copy ${name}`} text={all[form]} className={`btn ${retracted ? "" : "btn-main"}`} />
      {(["bib", "ris"] as const).map((as) => <a key={as} className="btn px-3" href={`${path}?as=${as}`} aria-label={`Download as .${as}`} download><Download size={14} aria-hidden />.{as}</a>)}
    </div>}>
    <div className="px-5 pb-4">
      {retracted && <p id={`${row}-note`} role="note" className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-sm"><strong className="text-warn">This paper has been retracted.</strong> Do not cite it as evidence. If you write about the retraction, keep the word “Retracted” in the reference.</p>}
      {trial && <p id={`${row}-note`} role="note" className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-sm"><strong className="text-warn">Another report of this trial was retracted.</strong> If you cite this paper, say so. Every form of the reference carries a note of it.</p>}
      {got === "failed" ? <p role="alert" className="pt-4">The reference did not load. <button type="button" className="link" onClick={load}>Try again</button></p> : !all ? <p role="status" className="pt-4 text-muted">Loading the reference</p> : <>
        <Rail role="tablist" aria-label="Form of the reference" className="-mx-5 border-b border-rule px-5 sm:justify-between" onKeyDown={keys}>{FORMS.map(([k, label]) => <button key={k} id={`${row}-${k}`} type="button" role="tab" aria-selected={form === k} aria-controls={`${row}-text`} tabIndex={form === k ? 0 : -1} onClick={() => choose(k)} className="-mb-px min-h-11 shrink-0 border-b-2 border-transparent px-2 text-sm font-semibold text-muted first:-ml-2 hover:text-ink aria-selected:border-green aria-selected:text-ink">{label}</button>)}</Rail>
        <div role="tabpanel" id={`${row}-text`} aria-labelledby={`${row}-${form}`} tabIndex={0} className={`mt-3 h-56 overflow-auto rounded-lg bg-sunk px-3 py-2.5 text-sm text-soft select-all ${code}`}>{all[form].trim()}</div>
      </>}
    </div>
  </Sheet>;
}

/** Nothing here loads anything from another site, and every way out but the bare link carries the kind of study and its warnings. The reader's own email program or share sheet does the sending. */
export function ShareMenu({ id, title, doi, text }: { id: string; title: string; doi: string | null; /** Title, kind of study and summary, as they are sent. */ text: string }) {
  const [able, setAble] = useState(false), [url, setUrl] = useState(paperHref(id)), [failed, setFailed] = useState(false);
  useEffect(() => { setAble(!!navigator.share && matchMedia("(pointer: coarse)").matches); setUrl(new URL(paperHref(id), location.origin).href); }, [id]);
  const whole = `${text}\n\n${url}`;
  return <Sheet title="Share this paper" button={(open) => <button type="button" data-share className="btn" aria-haspopup="dialog" onClick={open}><Share2 size={15} aria-hidden />Share</button>}>
    <div className="p-2">
      <CopyButton row icon={Link2} label="Copy link" text={url} />
      {doi && <CopyButton row label="Copy DOI" text={doiHref(doi)} />}
      <CopyButton row label="Copy title, summary and link" text={whole} />
      <a className={ROW} href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(whole)}`}><Mail size={17} aria-hidden />Email</a>
      {/* Closing the share sheet without choosing anything is not a failure. */}
      {able && <button type="button" className={ROW} onClick={() => { setFailed(false); navigator.share({ url, title, text }).catch((e) => setFailed(e?.name !== "AbortError")); }}><Share2 size={17} aria-hidden /><span aria-live="polite">{failed ? "Not shared" : "More apps on this device"}</span></button>}
    </div>
    <p className="border-t border-rule px-5 py-4 text-sm break-words whitespace-pre-line text-soft select-all">{whole}</p>
  </Sheet>;
}
