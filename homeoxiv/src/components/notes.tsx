"use client";
import { Check, Highlighter, MessageSquareQuote, NotebookPen, Pencil, Quote, Trash2 } from "lucide-react";
import Link from "@/components/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { addNote, deleteNote, editNote, type Result } from "@/lib/act";
import { AS_TEXT, quotation, type TextForms } from "@/lib/cite";
import { copyText } from "@/lib/copy";
import { day, num, paperHref } from "@/lib/format";
import type { Note } from "@/lib/notes";
import type { Anchor } from "@/lib/quotes";
import { pending, signInHref, useBusy } from "./client";
import { noteRemoved, noteSaved, useOwnNotes } from "./own-notes";
import { findQuote, nthOf, openPanel, partsOf, showQuote, startComment, useQuoting } from "./quoting";
import { lastForm } from "./share";

const offline = (): Result => ({ ok: false, error: "No connection. Nothing was saved, so try again." });
const said = (r: Result & { ok: false }) => (r.signIn ? "You have been signed out. Copy your note, sign in, and save it again." : r.error);

/** The reader's own highlights that are drawn at this moment, on the page or in the PDF. */
const drawn = new Map<string, Range>();
const shade = (name: string) => { let h = CSS.highlights.get(name); if (!h) CSS.highlights.set(name, (h = new Highlight())); return h; };
/** Shades one highlight and returns the way to take it off. One with a note is also underlined. */
export function drawNote(n: Note, range: Range): () => void {
  if (typeof Highlight === "undefined") return () => {};
  const on = [shade("mine"), ...(n.note ? [shade("mine-note")] : [])];
  drawn.set(n.id, range); on.forEach((h) => h.add(range));
  return () => { if (drawn.get(n.id) === range) drawn.delete(n.id); on.forEach((h) => h.delete(range)); };
}
const drawnAt = (x: number, y: number) => [...drawn].findLast(([, r]) => [...r.getClientRects()].some((b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom));

function Editor({ note = "", label, save, close, changed }: { note?: string; label: string; save: (text: string) => Promise<Result>; close: () => void; changed?: (on: boolean) => void }) {
  const [text, setText] = useState(note), [error, setError] = useState<string | null>(null), [busy, start] = useBusy();
  return <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); setError(null); start(async () => { const r = await save(text).catch(offline); if (r.ok) close(); else setError(said(r)); }); }}>
    <textarea aria-label={label} placeholder="Your note" autoFocus rows={3} maxLength={5000} value={text} onChange={(e) => { setText(e.target.value); changed?.(e.target.value !== note); }} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }} className="field resize-y" />
    {error && <p role="alert" className="text-sm text-warn">{error}</p>}
    <div className="flex gap-2"><button className="btn btn-main" disabled={busy || text.trim() === note}>{busy ? "Saving" : "Save note"}</button><button type="button" className="btn" onClick={close}>Cancel</button></div>
  </form>;
}

/** Takes a plain highlight away in one press, and asks first when a note would go with it. */
function Remove({ n, done }: { n: Note; done: () => void }) {
  const [ask, setAsk] = useState(false), [error, setError] = useState<string | null>(null), [busy, start] = useBusy();
  const go = () => start(async () => { const r = await deleteNote({ id: n.id }).catch(offline); if (r.ok) { noteRemoved(n.id); done(); } else setError(r.signIn ? "Sign in again to remove it." : r.error); });
  if (error) return <p role="alert" className="text-sm text-warn">{error}</p>;
  if (ask) return <span className="flex flex-wrap items-center gap-2 text-sm">Delete {n.quote ? "the highlight and its note" : "this note"}? <button type="button" autoFocus className="btn border-warn text-warn" disabled={busy} onClick={go}>Delete</button><button type="button" className="btn" onClick={() => setAsk(false)}>Keep it</button></span>;
  return <button type="button" className="quiet" disabled={busy} onClick={() => (n.note ? setAsk(true) : go())}><Trash2 size={14} aria-hidden />{n.note ? "Delete" : "Remove"}</button>;
}

type Picked = { anchor: Anchor; quote: string; page: number | null; /** The page it ends on. */ to: number | null; nth: number; /** False for a PDF selection that runs over two pages. */ whole: boolean };
type View = { x: number; top: number; bottom: number } & ({ show: "tools"; t: Picked; error?: string } | { show: "note"; n: Note; fresh?: boolean; edit?: boolean });

/** The words with where they stand and the reference, in the form of reference that this reader used last. */
function CopyQuote({ t, texts }: { t: Picked; texts: TextForms }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async () => { const last = lastForm(), form = AS_TEXT.find((k) => k === last) ?? "apa"; setState(await copyText(quotation(t.quote, t, texts[form])) ? "done" : "failed"); };
  return <button type="button" className="btn" onClick={copy}>{state === "done" ? <Check size={16} aria-hidden /> : <Quote size={16} aria-hidden />}<span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copying was blocked" : "Copy with citation"}</span></button>;
}

/**
 * The box beside a selection, and beside a highlight that was clicked. One per page. Listening to selectionchange also covers
 * keyboards and touch.
 */
export function ReadingTools({ paperId, notes: listed, signedIn, open, texts }: { paperId: string; notes: Note[]; signedIn: boolean; /** Comments and highlights can be written. */ open: boolean; /** The reference, for a quotation. */ texts: TextForms }) {
  const { setTarget } = useQuoting(), router = useRouter(), notes = useOwnNotes(listed, paperId);
  const [view, setView] = useState<View | null>(null), [busy, start] = useBusy(), [, resized] = useState(0);
  const box = useRef<HTMLDivElement>(null), dirty = useRef(false), tools = useRef(false), key = `highlight:${paperId}`;
  const close = () => { dirty.current = false; setView(null); };

  const highlight = (t: Picked, at: { x: number; top: number; bottom: number }) => start(async () => {
    const r = await addNote({ paperId, anchor: t.anchor, quote: t.quote, page: t.page, nth: t.nth }).catch(offline);
    if (!r.ok) {
      if (r.signIn) router.push(signInHref("", pending.put(key, JSON.stringify(t)))); else setView({ ...at, show: "tools", t, error: r.error });
      return;
    }
    const n: Note = { id: r.id!, paperId, anchor: t.anchor as Note["anchor"], quote: t.quote, page: t.page, nth: t.nth, note: "", createdAt: new Date().toISOString(), current: true };
    if (!notes.some((x) => x.id === n.id)) noteSaved(n); // the same place again gives back the highlight that is there, with its note
    setView({ ...at, show: "note", n, fresh: true });
    getSelection()?.removeAllRanges();
    router.refresh();
  });

  // Finishes the highlight that sent the reader to sign in.
  useEffect(() => {
    const t = signedIn ? pending.take(key) : null;
    if (t) try { highlight(JSON.parse(t) as Picked, { x: innerWidth / 2, top: 0, bottom: innerHeight * 0.4 }); } catch { /* not ours */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The PDF draws its own, page by page.
  useEffect(() => {
    const off = notes.flatMap((n) => { const r = n.anchor && n.anchor !== "pdf" && n.quote && n.current ? findQuote(partsOf(n.anchor), n.quote, n.nth) : null; return r ? [drawNote(n, r)] : []; });
    return () => off.forEach((f) => f());
  }, [notes]);

  // A link from the library names a highlight after the #. Its passage is a better place to land than the list.
  useEffect(() => {
    const n = notes.find((x) => location.hash === `#note-${x.id}`);
    if (n?.quote && n.anchor && n.anchor !== "pdf") showQuote(partsOf(n.anchor), n.quote, n.nth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, moving = false;
    // The path is taken when the event starts, so it still holds a button that its own click has replaced.
    const inside = (e: Event) => !!box.current && e.composedPath().includes(box.current);
    const read = () => {
      moving = false;
      const s = getSelection(), quote = s?.toString().replace(/\s+/g, " ").trim() ?? "";
      const range = s?.rangeCount ? s.getRangeAt(0) : null, from = range?.startContainer.parentElement, el = from?.closest<HTMLElement>("[data-anchor]");
      if (dirty.current) return;
      if (!s || !range || !el || quote.length < 3 || !el.contains(s.focusNode)) return setView((v) => (v?.show === "tools" ? null : v));
      const anchor = el.dataset.anchor as Anchor, page = from!.closest<HTMLElement>("[data-page]"), r = range.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return; // scrolled out of sight
      const parts = anchor === "pdf" ? [page?.querySelector(".textLayer") ?? el] : partsOf(anchor);
      setView({ x: r.left + r.width / 2, top: r.top, bottom: r.bottom, show: "tools", t: { anchor, quote, page: Number(page?.dataset.page) || null, to: Number((range.endContainer instanceof Element ? range.endContainer : range.endContainer.parentElement)?.closest<HTMLElement>("[data-page]")?.dataset.page) || null, nth: nthOf(parts, quote, range), whole: !!findQuote(parts, quote) } });
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(read, 200); };
    // The box goes while the page moves. It comes back once the page rests, if the words are still selected.
    const scrolled = (e: Event) => {
      if (dirty.current || inside(e) || box.current?.querySelector("textarea")) return;
      if (tools.current || moving) { moving = true; later(); }
      setView(null);
    };
    const click = (e: MouseEvent) => {
      if (inside(e) || dirty.current) return;
      const at = getSelection()?.isCollapsed !== false && !(e.target as Element).closest?.("a, button, summary") ? drawnAt(e.clientX, e.clientY) : undefined;
      const n = at && notes.find((x) => x.id === at[0]);
      if (n) { const r = at[1].getBoundingClientRect(); setView({ x: e.clientX, top: r.top, bottom: Math.min(r.bottom, e.clientY + 24), show: "note", n }); }
      else setView((v) => (v?.show === "note" ? null : v));
    };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && !dirty.current) setView(null); };
    const resize = () => resized((x) => x + 1);
    document.addEventListener("selectionchange", later); document.addEventListener("click", click); document.addEventListener("keydown", escape);
    addEventListener("scroll", scrolled, { capture: true, passive: true }); visualViewport?.addEventListener("resize", resize);
    later(); // for words that were selected before this was listening
    return () => {
      clearTimeout(timer); document.removeEventListener("selectionchange", later); document.removeEventListener("click", click); document.removeEventListener("keydown", escape);
      removeEventListener("scroll", scrolled, { capture: true }); visualViewport?.removeEventListener("resize", resize);
    };
  }, [notes]);

  // Under the words, and wholly on the screen, also when a phone's keyboard takes half of it.
  useLayoutEffect(() => {
    const b = box.current;
    tools.current = view?.show === "tools";
    if (!b || !view) return;
    const h = visualViewport?.height ?? innerHeight, below = view.bottom + 8;
    b.style.left = `${Math.max(8, Math.min(document.documentElement.clientWidth - b.offsetWidth - 8, view.x - b.offsetWidth / 2))}px`;
    b.style.top = `${Math.max(8, below + b.offsetHeight + 8 <= h ? below : Math.min(h - b.offsetHeight - 8, Math.max(view.top - b.offsetHeight - 8, 8)))}px`;
  });

  if (!view) return null;
  const n = view.show === "note" ? notes.find((x) => x.id === view.n.id) ?? view.n : null;
  const comment = (t: { anchor: Anchor; quote: string; page: number | null }) => { setTarget({ anchor: t.anchor, quote: t.quote.slice(0, 600), page: t.page }); close(); getSelection()?.removeAllRanges(); startComment(); };
  return <div ref={box} data-reading-tools role="group" aria-label={n ? "Your highlight" : "The selected passage"} className="fixed z-40 w-max max-w-[min(32rem,calc(100vw-1rem))] rounded-xl border border-rule bg-card p-1.5 shadow-lg shadow-ink/20">
    {view.show === "tools" ? <div className="flex flex-wrap items-center gap-1.5" onPointerDown={(e) => e.preventDefault()}>
      {open && view.t.anchor !== "figure" && (view.t.whole ? <button type="button" className="btn" disabled={busy} onClick={() => highlight(view.t, view)}><Highlighter size={16} aria-hidden />{busy ? "Saving" : "Highlight"}</button> : <span className="px-2 text-sm text-muted">To highlight, select within one page.</span>)}
      {open && <button type="button" className="btn btn-main" onClick={() => comment(view.t)}><MessageSquareQuote size={16} aria-hidden />Comment on this</button>}
      <CopyQuote key={`${view.t.anchor}-${view.t.page}-${view.t.quote}`} t={view.t} texts={texts} />
      {view.error && <p role="alert" className="w-full px-2 pb-1 text-sm text-warn">{view.error}</p>}
    </div>
      : n && (view.edit ? <div className="w-[min(20rem,calc(100vw-2rem))] p-1.5"><Editor note={n.note} label="Your note on this passage" changed={(on) => { dirty.current = on; }} save={async (note) => { const r = await editNote({ id: n.id, note }); if (r.ok) { noteSaved({ ...n, note: note.trim() }); router.refresh(); } return r; }} close={close} /></div>
        : <>
          {view.fresh && <p role="status" className="px-2 pt-1 pb-0.5 text-sm">Highlighted. Only you can see it.</p>}
          {n.note && <p tabIndex={0} className="max-h-60 overflow-y-auto px-2 pt-1 pb-1.5 text-base break-words whitespace-pre-wrap">{n.note}</p>}
          <div className="flex flex-wrap items-center"><button type="button" className="quiet" autoFocus={view.fresh} onClick={() => setView({ ...view, edit: true })}><Pencil size={14} aria-hidden />{n.note ? "Edit note" : "Add a note"}</button><Remove n={n} done={() => { close(); router.refresh(); }} />{!view.fresh && n.quote && n.anchor && <button type="button" className="quiet" onClick={() => comment({ anchor: n.anchor!, quote: n.quote!, page: n.page })}><MessageSquareQuote size={14} aria-hidden />Comment</button>}</div>
        </>)}
  </div>;
}

const WHERE = { abstract: "Abstract", summary: "AI summary", pdf: "PDF" } as const;
const where = (n: Note) => `${WHERE[n.anchor!]}${n.page ? `, page ${n.page}` : ""}${n.current === false ? ". The text has changed since, and no longer has these words" : ""}`;

/** One highlight or note. In the library it is a link to the paper, and on the paper it leads to the passage. */
function Item({ n, to, inPdf, linked }: { n: Note; to?: string; inPdf?: boolean; /** The paper is still in the catalogue. */ linked: boolean }) {
  const [edit, setEdit] = useState(false), router = useRouter();
  const jump = () => {
    if (n.anchor === "pdf") return inPdf ? dispatchEvent(new CustomEvent("pdf:goto", { detail: { page: n.page, quote: n.quote, nth: n.nth } })) : router.push(`${paperHref(n.paperId)}/pdf?note=${n.id}`);
    if (n.anchor) openPanel(n.anchor);
    const parts = partsOf(n.anchor!);
    if (!parts.length) return router.push(`${paperHref(n.paperId)}#note-${n.id}`);
    if (!showQuote(parts, n.quote!, n.nth)) parts[0].scrollIntoView({ block: "center" });
  };
  const quote = n.quote && <><span className="block text-sm font-semibold">{where(n)}</span><span className="line-clamp-4 font-read text-base text-soft">{n.quote}</span></>, look = "block w-full rounded-lg border-l-4 border-mark bg-sunk px-3 py-2 text-left";
  return <li id={`note-${n.id}`} className="scroll-mt-32 py-3">
    {quote && (!linked ? <div className={look}>{quote}</div> : to ? <Link href={to} className={`${look} hover:bg-green-soft`}>{quote}</Link> : <button type="button" onClick={jump} className={`${look} hover:bg-green-soft`}>{quote}</button>)}
    {edit ? <div className="mt-2"><Editor note={n.note} label="Your note" save={async (note) => { const r = await editNote({ id: n.id, note }); if (r.ok) { noteSaved({ ...n, note: note.trim() }); router.refresh(); } return r; }} close={() => setEdit(false)} /></div>
      : <>{n.note && <p className={`max-w-[70ch] break-words whitespace-pre-wrap ${quote ? "mt-2" : ""}`}>{n.note}</p>}
        <div className="-ml-2 flex flex-wrap items-center text-sm"><span className="px-2 text-muted">{!quote && "On the whole paper, "}{day(n.createdAt.slice(0, 10))}</span><button type="button" className="quiet" onClick={() => setEdit(true)}><Pencil size={14} aria-hidden />{n.note ? "Edit" : "Add a note"}</button><Remove n={n} done={() => router.refresh()} /></div></>}
  </li>;
}

/** A paper's list, for its reader. */
export function Notes({ paperId, notes: listed, inPdf = false }: { paperId: string; notes: Note[]; inPdf?: boolean }) {
  const [write, setWrite] = useState(false), router = useRouter(), notes = useOwnNotes(listed, paperId);
  return <section id="notes" aria-labelledby="notes-title">
    <h2 id="notes-title" className="font-display text-lg font-semibold sm:text-2xl">Your notes{notes.length > 0 && <span className="ml-2 text-lg font-normal text-muted tabular-nums">{num(notes.length)}</span>}</h2>
    <p className="mt-1 text-sm text-muted">Only you can see these. Select any passage of the {inPdf ? "PDF" : "summary or abstract"} to highlight it, and click a highlight to write a note on it.</p>
    {notes.length > 0 && <ul className="mt-2 divide-y divide-rule">{notes.map((n) => <Item key={n.id} n={n} inPdf={inPdf} linked />)}</ul>}
    <div className="mt-3">{write ? <Editor label="Your note on this paper" save={async (note) => { const r = await addNote({ paperId, note }); if (r.ok) { noteSaved({ id: r.id!, paperId, anchor: null, quote: null, page: null, nth: 0, note: note.trim(), createdAt: new Date().toISOString(), current: null }); router.refresh(); } return r; }} close={() => setWrite(false)} /> : <button type="button" className="btn" onClick={() => setWrite(true)}><NotebookPen size={15} aria-hidden />Add a note on the whole paper</button>}</div>
  </section>;
}

/** One paper's notes in the library. */
export const LibraryNotes = ({ notes, linked }: { notes: Note[]; linked: boolean }) => <ul className="divide-y divide-rule">{useOwnNotes(notes).map((n) => <Item key={n.id} n={n} linked={linked} to={n.anchor === "pdf" ? `${paperHref(n.paperId)}/pdf?note=${n.id}` : `${paperHref(n.paperId)}#note-${n.id}`} />)}</ul>;
