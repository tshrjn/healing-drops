"use client";
import { Check, Copy, Download, Link2, Mail, Quote, Share2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Citations } from "@/lib/cite";
import { copyText } from "@/lib/copy";
import { doiHref, paperHref } from "@/lib/format";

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
    <button type="button" className="quiet" aria-label={label} onClick={copy}>{done ? <Check size={15} aria-hidden /> : <Link2 size={16} aria-hidden />}<span aria-live="polite">{done ? "Copied" : words ?? ""}</span></button>
    {typeof state === "object" && <span role="alert" className="flex w-full items-center gap-2 py-1 pl-2 text-sm text-ink">
      <label className="min-w-0 flex-1">Your browser blocked copying. Copy this address:<input readOnly autoFocus value={state.url} onFocus={(e) => e.currentTarget.select()} className="field mt-1 font-sans text-base" /></label>
      <button type="button" className="quiet self-end" aria-label="Close" onClick={() => setState("idle")}><X size={16} aria-hidden /></button>
    </span>}
  </>;
}

export function CopyButton({ label, text, icon: Icon = Copy, row, className }: { label: string; text: string; icon?: typeof Copy; /** A line of its own in a menu. */ row?: boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  return <button type="button" className={row ? ROW : className ?? "btn px-3"} onClick={async () => {
    setState(await copyText(text) ? "done" : "failed");
    setTimeout(() => setState("idle"), 2000);
  }}>{state === "done" ? <Check size={row ? 17 : 14} aria-hidden /> : <Icon size={row ? 17 : 14} aria-hidden />}<span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copying was blocked. Select the text and copy it" : label}</span></button>;
}
const ROW = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-semibold hover:bg-sunk";

/** A dialog in the middle of a wide screen, and a sheet at the bottom of a phone. It closes with its button, Escape or a click outside. What is in it exists only while it is open, unless `keep`. */
export function Sheet({ button, title, children, footer, keep, onOpen, onToggle }: { button: (open: () => void) => React.ReactNode; title: string; children: React.ReactNode; /** Stays in sight below what scrolls. */ footer?: React.ReactNode; keep?: boolean; onOpen?: () => void; onToggle?: (open: boolean) => void }) {
  const box = useRef<HTMLDialogElement>(null), id = useId(), [open, setOpen] = useState(false);
  return <>
    {button(() => { setOpen(true); onToggle?.(true); onOpen?.(); box.current?.showModal(); })}
    <dialog ref={box} aria-labelledby={id} onClose={() => { setOpen(false); onToggle?.(false); }} onClick={(e) => { if (e.target === box.current) box.current.close(); }} className="sheet rounded-2xl border border-rule bg-card text-left font-sans text-[0.9375rem] font-normal whitespace-normal text-ink backdrop:bg-black/50">
      {(open || keep) && <div className="flex max-h-[80dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-rule py-2 pr-2 pl-5"><p id={id} className="font-display text-xl font-semibold">{title}</p><form method="dialog"><button className="quiet px-3"><X size={17} aria-hidden />Close</button></form></div>
        <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
        {footer}
      </div>}
    </dialog>
  </>;
}

/** The texts are fetched when a card asks for them, because a list of twenty papers would otherwise carry them all. */
export function CiteMenu({ id, retracted, trial, texts, small }: { id: string; retracted?: boolean; /** Another report of the same trial was retracted. */ trial?: boolean; texts?: Citations; /** On a card. */ small?: boolean }) {
  const path = `${paperHref(id)}/cite`, [got, setGot] = useState<Citations | "failed" | null>(texts ?? null);
  const load = () => { if (!got || got === "failed") { setGot(null); fetch(`${path}?as=json`).then((r) => (r.ok ? (r.json() as Promise<Citations>) : Promise.reject())).then(setGot, () => setGot("failed")); } };
  return <Sheet keep={!!texts} title="Cite this paper" onOpen={load} button={(open) => <button type="button" data-cite className={small ? "quiet" : "btn"} aria-haspopup="dialog" aria-label={small ? "Cite" : undefined} onClick={open}><Quote size={15} aria-hidden />{!small && "Cite"}</button>}>
    <div className="space-y-5 px-5 py-4">
      {retracted && <p role="note" className="rounded-lg bg-warn-soft px-3 py-2 text-sm"><strong className="text-warn">This paper has been retracted.</strong> Do not cite it as evidence. If you write about the retraction, keep the word “Retracted” in the reference.</p>}
      {trial && <p role="note" className="rounded-lg bg-warn-soft px-3 py-2 text-sm"><strong className="text-warn">Another report of this trial was retracted.</strong> If you cite this paper, say so. Every form of the reference below carries a note of it.</p>}
      {got === "failed" ? <p role="alert">The reference did not load. <button type="button" className="link" onClick={load}>Try again</button></p> : !got ? <p role="status" className="text-muted">Loading the reference</p> : <>
        {([["APA", got.apa], ["AMA", got.ama], ["Vancouver", got.vancouver]] as const).map(([name, text]) => <div key={name}><div className="mb-1 flex items-center justify-between gap-3"><p className="text-sm font-bold">{name}</p><CopyButton label={`Copy ${name}`} text={text} /></div><p className="text-sm break-words text-soft select-all">{text}</p></div>)}
        {([["BibTeX", got.bibtex, "bib"], ["RIS", got.ris, "ris"]] as const).map(([name, text, as]) => <div key={name}><div className="mb-1 flex items-center justify-between gap-2"><p className="mr-auto text-sm font-bold">{name}</p><a className="btn px-3" href={`${path}?as=${as}`} download><Download size={14} aria-hidden />.{as}</a><CopyButton label={`Copy ${name}`} text={text} /></div><pre tabIndex={0} aria-label={`The reference as ${name}`} className="max-h-44 overflow-auto rounded-lg bg-sunk px-3 py-2 font-mono text-[0.8125rem] leading-normal text-soft select-all">{text.trim()}</pre></div>)}
      </>}
    </div>
  </Sheet>;
}

/** Nothing here loads anything from another site. The reader's own email program or share sheet does the sending. */
export function ShareMenu({ id, title, doi, text }: { id: string; title: string; doi: string | null; /** Title, kind of study and summary, as they are sent. */ text: string }) {
  const [able, setAble] = useState(false), [url, setUrl] = useState(paperHref(id)), [failed, setFailed] = useState(false);
  useEffect(() => { setAble(!!navigator.share && matchMedia("(pointer: coarse)").matches); setUrl(new URL(paperHref(id), location.origin).href); }, [id]);
  const whole = `${text}\n\n${url}`;
  return <Sheet title="Share this paper" button={(open) => <button type="button" className="btn" aria-haspopup="dialog" onClick={open}><Share2 size={15} aria-hidden />Share</button>}>
    <div className="p-2">
      <CopyButton row icon={Link2} label="Copy link" text={url} />
      {doi && <CopyButton row label="Copy DOI" text={doiHref(doi)} />}
      <CopyButton row label="Copy title, summary and link" text={whole} />
      <a className={ROW} href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(whole)}`}><Mail size={17} aria-hidden />Email</a>
      {/* Closing the share sheet without choosing anything is not a failure. */}
      {able && <button type="button" className={ROW} onClick={() => { setFailed(false); navigator.share({ url, title }).catch((e) => setFailed(e?.name !== "AbortError")); }}><Share2 size={17} aria-hidden /><span aria-live="polite">{failed ? "Not shared" : "More apps on this device"}</span></button>}
    </div>
    <p className="border-t border-rule px-5 py-4 text-sm break-words whitespace-pre-line text-soft select-all">{whole}</p>
  </Sheet>;
}
