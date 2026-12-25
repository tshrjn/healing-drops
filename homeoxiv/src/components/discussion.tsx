"use client";
import { ArrowLeft, ArrowRight, CornerDownRight, EyeOff, Flag, Pencil, Star, Trash2, X } from "lucide-react";
import Link from "@/components/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { comment, deleteComment, editComment, hideComment, reportComment, voteComment, type Result } from "@/lib/act";
import { BRAND } from "@/lib/brand";
import { drafts } from "@/lib/drafts";
import { initials, NAMESAKE, num, paperHref } from "@/lib/format";
import { tidyComment } from "@/lib/text";
import { LongText } from "./more";
import { CopyLink } from "./share";
import { REASONS } from "@/lib/reports";
import type { Thread, ThreadComment, ThreadOrder } from "@/lib/social";
import { pending, signInHref, useBusy } from "./client";
import { openPanel, partsOf, showQuote, useQuoting, type Target } from "./quoting";

const EDIT_MS = 15 * 60_000;
const WHERE = { abstract: "On the abstract", summary: "On the AI summary", figure: "On the figure", pdf: "On the PDF" } as const;
/** Words we could not find on the page are the reader's account of the paper, not the paper's own. */
const source = (c: ThreadComment) => (c.quoteChecked ? WHERE[c.anchor!] : c.anchor === "pdf" ? `The reader's own selection from the PDF${c.page ? `, page ${c.page}` : ""}. Not checked against the file` : "Quoted by the reader. These words are not in the current text");
/** `open` is false while accounts are not set up. Threads can then be read but not added to. */
type Viewer = { open: boolean; /** The comments cannot be read now, so nobody knows whether there are any. */ away?: boolean; signedIn: boolean; isAdmin: boolean; suspended?: boolean };
const offline = (): Result => ({ ok: false, error: "No connection. Your text is still here, so try again." });

function Ago({ iso }: { iso: string }) {
  // The server and the reader can be in different time zones, so the relative time is filled in after load.
  const [text, setText] = useState(iso.slice(0, 10));
  useEffect(() => {
    const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
    setText(m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }));
  }, [iso]);
  return <time dateTime={iso}>{text}</time>;
}

function Composer({ paperId, parentId, viewer, onDone, onPosted, autoFocus }: { paperId: string; parentId?: string; viewer: Viewer; onDone?: () => void; onPosted: (id?: string) => void; autoFocus?: boolean }) {
  const key = `comment:${paperId}:${parentId ?? "top"}`;
  const quoting = useQuoting();
  const target = parentId ? null : quoting.target;
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const [back, setBack] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null), loaded = useRef(false), sent = useRef<{ id: string; what: string } | null>(null);
  const router = useRouter();
  const leave = () => { pending.put(key); router.push(signInHref(parentId ? `#c-${parentId}` : "#discussion")); };
  const post = () => { setError(null); start(async () => {
    // One id for one text, kept with the draft: a second press or a try after a lost answer posts nothing twice, and a changed text is a new one.
    const what = JSON.stringify([body, target?.quote]);
    if (sent.current?.what !== what) sent.current = { id: crypto.randomUUID(), what };
    drafts.set(paperId, parentId, { text: body, on: target, sent: sent.current.id });
    const r = await comment({ paperId, parentId, body, draftId: sent.current.id, anchor: target?.anchor, quote: target?.quote, page: target?.page }).catch(offline);
    if (r.ok) { drafts.drop(paperId, parentId); setBody(""); setBack(false); if (!parentId) quoting.setTarget(null); onDone?.(); onPosted(r.id); return; }
    if (r.signIn) leave(); else setError(r.error);
  }); };
  // An unposted text comes back into its own box. Posting it stays the reader's choice.
  useEffect(() => {
    const d = drafts.get<Target>(paperId, parentId);
    if (d) { if (d.sent) sent.current = { id: d.sent, what: JSON.stringify([d.text, d.on?.quote]) }; setBody(d.text); setBack(true); if (!parentId && d.on) quoting.setTarget(d.on); }
    loaded.current = true;
    if (d && viewer.signedIn && pending.take(key) !== null) requestAnimationFrame(() => { openPanel("discussion"); box.current?.scrollIntoView({ block: "center" }); box.current?.focus({ preventScroll: true }); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (loaded.current && body) drafts.set(paperId, parentId, { text: body, on: target, sent: sent.current?.what === JSON.stringify([body, target?.quote]) ? sent.current.id : undefined }); }, [body, target, paperId, parentId]);
  const write = (text: string) => { setBody(text); if (!text.trim()) { drafts.drop(paperId, parentId); setBack(false); } };
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!viewer.signedIn) leave(); else if (body.trim()) post(); }} className="space-y-2.5">
      {target && <div className="flex items-start gap-2 rounded-lg bg-sunk py-2 pr-2 pl-3 text-sm">
        <div className="min-w-0 flex-1"><p className="font-semibold">{WHERE[target.anchor]}{target.page ? `, page ${target.page}` : ""}</p><p className="line-clamp-3 font-read text-base text-soft">{target.quote}</p></div>
        <button type="button" className="quiet" aria-label="Remove the quoted passage" onClick={() => quoting.setTarget(null)}><X size={16} aria-hidden /></button>
      </div>}
      <label className="block"><span className="sr-only">{parentId ? "Your reply" : "Your comment"}</span>
        <textarea ref={box} id={parentId ? undefined : "comment-box"} value={body} onChange={(e) => write(e.target.value)} rows={parentId ? 2 : 3} maxLength={5000} autoFocus={autoFocus} placeholder={parentId ? "Write a reply" : "Ask a question or discuss the methods, results or limits"} className="field resize-y" onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }} />
      </label>
      {back && <p role="status" className="text-sm font-semibold">Your draft is back. It has not been posted.</p>}
      {!viewer.signedIn && <p className="text-sm">You need an account to comment. Your text is kept while you sign in.</p>}
      <p className="text-sm text-muted">Comments are public. Please do not post details about your health or anyone else&apos;s.</p>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
      <div className="flex items-center gap-2"><button className="btn btn-main" disabled={busy || (viewer.signedIn && !body.trim())}>{!viewer.signedIn ? "Sign in to post" : busy ? "Posting" : parentId ? "Post reply" : "Post comment"}</button>{onDone && <button type="button" className="btn" onClick={() => { drafts.drop(paperId, parentId); onDone(); }}>Cancel</button>}</div>
    </form>
  );
}

const EMPTY = { body: "", anchor: null, quote: null, page: null, author: null } as const;
function Item({ c: listed, showParent, paperId, viewer, inPdf, onPosted }: { c: ThreadComment; showParent: boolean; paperId: string; viewer: Viewer; inPdf: boolean; onPosted: (id?: string) => void }) {
  // What this reader has just changed shows as soon as it is saved. The page from the server takes its place when it comes.
  const [change, setChange] = useState<{ on: ThreadComment; to: Partial<ThreadComment> } | null>(null);
  const c = change?.on === listed ? { ...listed, ...change.to } : listed;
  const [mode, setMode] = useState<"read" | "reply" | "edit" | "report" | "delete">("read");
  const [text, setText] = useState(c.body);
  const [reason, setReason] = useState(""), [detail, setDetail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [voted, setVoted] = useState(c.voted);
  const [editable, setEditable] = useState(false);
  const [busy, start] = useBusy();
  const router = useRouter();
  useEffect(() => { if (viewer.open && !c.removed && drafts.get(paperId, c.id)) setMode("reply"); }, [viewer.open, c.removed, c.id, paperId]);
  useEffect(() => { setEditable(c.mine && Date.now() - Date.parse(c.createdAt) < EDIT_MS); }, [c.mine, c.createdAt]);
  const run = (fn: () => Promise<Result>, to: Partial<ThreadComment> = {}, done?: string) => start(async () => {
    const r = await fn().catch(offline);
    if (r.ok) { setMode("read"); setMessage(done ?? null); setChange({ on: listed, to }); router.refresh(); } else if (r.signIn) router.push(signInHref("#discussion")); else setMessage(r.error);
  });
  const jump = () => {
    if (c.anchor === "pdf" && !inPdf) return router.push(`${paperHref(paperId)}/pdf?comment=${c.id}`);
    if (c.anchor === "pdf") return dispatchEvent(new CustomEvent("pdf:goto", { detail: { page: c.page, quote: c.quote } }));
    if (c.anchor) openPanel(c.anchor);
    const parts = partsOf(c.anchor!);
    if (!parts.length) return router.push(paperHref(paperId));
    if (!showQuote(parts, c.quote ?? "")) parts[0].scrollIntoView({ block: "center" });
  };
  // The server never sees what follows the #, so the comment is named before it too. It opens the right page of a long discussion.
  const link = <CopyLink path={`${paperHref(paperId)}?comment=${c.id}#c-${c.id}`} label="Copy a link to this comment" words="Link" />;
  const votes = c.votes + (voted ? 1 : 0) - (c.voted ? 1 : 0);
  return (
    <li id={`c-${c.id}`} style={{ marginLeft: `calc(${c.depth} * var(--step))` }} className={`target:[&>div]:bg-green-soft ${c.depth ? "border-l border-rule pt-4 pl-3 sm:pl-5" : "pt-5"}`}>
      <div className="rounded-lg">
        {c.replyTo !== undefined && <p className={showParent ? "mb-1 text-sm text-muted" : "sr-only"}>Reply to {c.replyTo ?? "a removed comment"}</p>}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          {c.author ? <><span aria-hidden className="grid size-7 place-items-center rounded-full bg-green-soft text-xs font-bold text-green">{initials(c.author.name)}</span><Link href={`/u/${c.author.handle}`} className="min-w-0 font-semibold break-words hover:underline">{c.author.name}</Link><span className="min-w-0 text-muted break-all">@{c.author.handle}</span>{c.author.namesake && <span className="chip text-note">{NAMESAKE}</span>}{c.author.staff && <span className="chip text-note">{BRAND.name} staff</span>}</> : <span className="text-muted italic">{c.removed === "deleted" ? "Deleted" : c.removed ? "Hidden" : "Former member"}</span>}
          <span className="text-muted"><Ago iso={c.createdAt} />{c.editedAt && ", edited"}</span>
        </div>
        {c.quote && c.anchor && <button type="button" onClick={jump} className="mt-2 block w-full rounded-lg bg-sunk px-3 py-2 text-left text-sm hover:bg-green-soft"><span className="font-semibold">{source(c)}</span><span className="line-clamp-2 font-read text-base text-soft">{c.quote}</span></button>}
        {mode === "edit" ? <form className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); run(() => editComment({ id: c.id, body: text }), { body: tidyComment(text), editedAt: new Date().toISOString() }); }}><textarea aria-label="Edit your comment" className="field" rows={3} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} /><div className="flex gap-2"><button className="btn btn-main" disabled={busy || !text.trim()}>Save</button><button type="button" className="btn" onClick={() => { setText(c.body); setMode("read"); }}>Cancel</button></div></form>
          : c.removed ? <p className="mt-1.5 text-muted italic">{c.removed === "deleted" ? "The writer deleted this comment." : "A moderator hid this comment."}</p> : <LongText key={c.body} text={c.body} className="mt-1.5 max-w-[70ch]" />}
        {viewer.open && !c.removed && mode !== "edit" && <div className="-ml-2 flex flex-wrap items-center text-sm">
          {c.mine ? votes > 0 && <span className="quiet"><Star size={14} aria-hidden /><span aria-label={`${votes} found this helpful`}>{votes}</span></span>
            : <button type="button" className={`quiet ${voted ? "text-green" : ""}`} aria-pressed={voted} disabled={busy} aria-label={`Helpful. ${votes} so far.`} onClick={() => { const on = !voted; setVoted(on); start(async () => { const r = await voteComment({ id: c.id, on }).catch(offline); if (!r.ok) { setVoted(!on); if (r.signIn) router.push(signInHref("#discussion")); else setMessage(r.error); } }); }}><Star size={14} aria-hidden fill={voted ? "currentColor" : "none"} />Helpful {votes > 0 && votes}</button>}
          <button type="button" className="quiet" onClick={() => setMode(mode === "reply" ? "read" : "reply")}><CornerDownRight size={14} aria-hidden />Reply</button>
          {editable && <button type="button" className="quiet" onClick={() => setMode("edit")}><Pencil size={14} aria-hidden />Edit</button>}
          {viewer.isAdmin && !c.mine && <button type="button" className="quiet" disabled={busy} onClick={() => run(() => hideComment({ id: c.id, hidden: true }), { ...EMPTY, removed: "hidden" })}><EyeOff size={14} aria-hidden />Hide</button>}
          {c.mine && <button type="button" className="quiet" onClick={() => setMode("delete")}><Trash2 size={14} aria-hidden />Delete</button>}
          {link}
          {!c.mine && <button type="button" className="quiet" onClick={() => setMode(mode === "report" ? "read" : "report")}><Flag size={14} aria-hidden />Report</button>}
        </div>}
        {!viewer.open && !c.removed && <div className="-ml-2 flex flex-wrap items-center text-sm">{link}</div>}
        {message && <p role="status" className="mt-1 text-sm text-soft">{message}</p>}
        {mode === "delete" && <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">Delete this comment for good? <button type="button" className="btn border-warn text-warn" disabled={busy} onClick={() => run(() => deleteComment({ id: c.id }), { ...EMPTY, removed: "deleted" })}>Delete comment</button><button type="button" className="btn" onClick={() => setMode("read")}>Keep it</button></p>}
        {mode === "report" && <form className="mt-2 flex max-w-xl flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(() => reportComment({ id: c.id, reason: [reason, detail.trim()].filter(Boolean).join(": ") }), {}, "Reported. A moderator will look at it."); }}>
          <select required aria-label="What is wrong with this comment?" value={reason} onChange={(e) => setReason(e.target.value)} className="field min-w-52 flex-1"><option value="">What is wrong with it?</option>{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
          <input aria-label="More detail, if it helps" placeholder="More detail, if it helps" maxLength={400} value={detail} onChange={(e) => setDetail(e.target.value)} className="field min-w-52 flex-1" /><button className="btn" disabled={busy}>Send report</button>
        </form>}
        {mode === "reply" && <div className="mt-3"><Composer paperId={paperId} parentId={c.id} viewer={viewer} autoFocus onDone={() => setMode("read")} onPosted={onPosted} /></div>}
      </div>
    </li>
  );
}

const ORDERS: [ThreadOrder, string][] = [["oldest", "Oldest first"], ["newest", "Newest first"], ["helpful", "Most helpful first"]];

export function Discussion({ paperId, thread: { items, count, page, pages, order }, viewer: who, inPdf = false }: { paperId: string; thread: Thread; viewer: Viewer; inPdf?: boolean }) {
  const router = useRouter(), path = usePathname(), [lost, setLost] = useState(0), [fresh, setFresh] = useState<string | null>(null), viewer = who.suspended ? { ...who, open: false } : who;
  const at = (o: { order?: string; comment?: string; thread?: number }, hash: string) => { const all = { order, ...o }, q = new URLSearchParams(Object.entries(all).filter(([, v]) => v !== "oldest").map(([k, v]) => [k, String(v)])); return `${path}${q.size ? `?${q}` : ""}#${hash}`; };
  // A new comment lands below the older ones, out of sight of the box it was written in.
  useEffect(() => {
    if (!fresh || !items.some((c) => c.id === fresh)) return;
    document.getElementById(`c-${fresh}`)?.scrollIntoView({ block: "center" });
    setFresh(null);
  }, [fresh, items]);
  // A link to a comment names it after the #, which the server never sees. If it is on another page of the discussion, go there.
  useEffect(() => {
    const id = /^#c-([0-9a-f-]{36})$/.exec(location.hash)?.[1];
    if (id && pages > 1 && !document.getElementById(`c-${id}`) && !location.search.includes(id)) router.replace(at({ comment: id }, `c-${id}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, pages, router]);
  // A reply whose comment has gone moves to the main box, so the words are not lost.
  useEffect(() => {
    if (viewer.away) return;
    for (const id of drafts.replies(paperId)) if (pages === 1 && !items.some((c) => c.id === id && !c.removed)) {
      const d = drafts.get(paperId, id);
      drafts.drop(paperId, id);
      if (d && !drafts.get(paperId)) { drafts.set(paperId, undefined, d); setLost((n) => n + 1); }
    }
  }, [paperId, items, pages, viewer.away]);
  // In a long discussion a new comment can land on another page, so follow it there.
  const posted = (id?: string) => { if (id && (pages > 1 || items.length >= 50)) return router.push(at({ comment: id }, `c-${id}`)); setFresh(id ?? null); router.refresh(); };
  const to = (n: number) => at({ thread: n }, "discussion");
  return (
    <section id="discussion" aria-labelledby="discussion-title">
      <h2 id="discussion-title" className="font-display text-lg font-semibold sm:text-2xl">Discussion{count > 0 && <span className="ml-2 text-lg font-normal text-muted tabular-nums">{num(count)}</span>}</h2>
      <p className="mt-1 mb-4 text-sm text-muted">Comments are readers&apos; own views. They are not reviewed and are not medical advice. {viewer.open && `Select any passage of the ${inPdf ? "PDF" : "summary or abstract"} to comment on it.`}</p>
      {viewer.open ? <Composer key={lost} paperId={paperId} viewer={viewer} onPosted={posted} /> : <p className="rounded-lg bg-sunk px-4 py-3 text-soft">{who.suspended ? "A moderator has suspended your account, so you cannot comment. You can still read everything." : who.away ? "The comments on this paper cannot be shown right now, and nobody can comment. Try again in a few minutes. What you have begun to write is kept in this browser." : "Accounts are not open yet, so commenting is unavailable."}</p>}
      {count > 1 && <label className="mt-6 flex items-center justify-end gap-2 text-sm text-muted">Order<select value={order} onChange={(e) => router.push(at({ order: e.target.value }, "discussion"), { scroll: false })} className="field w-auto py-1.5 text-ink">{ORDERS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>}
      {items.length ? <ul className="[--step:0.625rem] sm:[--step:1.5rem]">{items.map((c, i) => <Item key={c.id} c={c} showParent={i === 0 || c.depth >= 5} paperId={paperId} viewer={viewer} inPdf={inPdf} onPosted={posted} />)}</ul> : !who.away && <p className="mt-6 text-soft">No comments yet.</p>}
      {pages > 1 && <nav aria-label="Pages of the discussion" className="mt-6 flex items-center justify-between border-t border-rule pt-4">
        {page > 1 ? <Link className="btn" href={to(page - 1)}><ArrowLeft size={15} aria-hidden />Previous</Link> : <span className="w-24" />}
        <span className="text-sm text-muted">Page {num(page)} of {num(pages)}</span>
        {page < pages ? <Link className="btn" href={to(page + 1)}>Next<ArrowRight size={15} aria-hidden /></Link> : <span className="w-24" />}
      </nav>}
    </section>
  );
}
