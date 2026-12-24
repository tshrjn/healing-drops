"use client";
import { CornerDownRight, EyeOff, Flag, Pencil, Star, Trash2, X } from "lucide-react";
import Link from "@/components/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { comment, deleteComment, editComment, hideComment, reportComment, voteComment, type Result } from "@/lib/act";
import { initials, paperHref } from "@/lib/format";
import type { ThreadComment } from "@/lib/social";
import { pending, signInHref } from "./client";
import { showQuote, useQuoting, type Target } from "./quoting";

const EDIT_MS = 15 * 60_000;
const WHERE = { abstract: "On the abstract", summary: "On the AI summary", figure: "On the figure", pdf: "On the PDF" } as const;
/** `open` is false while accounts are not set up. Threads can then be read but not added to. */
type Viewer = { open: boolean; signedIn: boolean; isAdmin: boolean };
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

function Composer({ paperId, parentId, viewer, onDone, autoFocus }: { paperId: string; parentId?: string; viewer: Viewer; onDone?: () => void; autoFocus?: boolean }) {
  const key = `comment:${paperId}:${parentId ?? "top"}`;
  const quoting = useQuoting();
  const target = parentId ? null : quoting.target;
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const post = (text: string, on: Target | null) => start(async () => {
    setError(null);
    const r = await comment({ paperId, parentId, body: text, anchor: on?.anchor, quote: on?.quote, page: on?.page }).catch(offline);
    if (r.ok) { setBody(""); if (!parentId) quoting.setTarget(null); onDone?.(); router.refresh(); return; }
    if (r.signIn) { pending.put(key, JSON.stringify({ text, on })); router.push(signInHref("#discussion")); } else { setBody(text); setError(r.error); }
  });
  useEffect(() => {
    if (!viewer.signedIn) return;
    const draft = pending.take(key);
    if (draft) { const d = JSON.parse(draft) as { text: string; on: Target | null }; post(d.text, d.on); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (body.trim()) post(body, target); }} className="space-y-2.5">
      {target && <div className="flex items-start gap-2 rounded-lg bg-sunk py-2 pr-2 pl-3 text-sm">
        <div className="min-w-0 flex-1"><p className="font-semibold">{WHERE[target.anchor]}{target.page ? `, page ${target.page}` : ""}</p><p className="line-clamp-3 font-read text-base text-soft">{target.quote}</p></div>
        <button type="button" className="quiet" aria-label="Remove the quoted passage" onClick={() => quoting.setTarget(null)}><X size={16} aria-hidden /></button>
      </div>}
      <label className="block"><span className="sr-only">{parentId ? "Your reply" : "Your comment"}</span>
        <textarea id={parentId ? undefined : "comment-box"} value={body} onChange={(e) => setBody(e.target.value)} rows={parentId ? 2 : 3} maxLength={5000} autoFocus={autoFocus} placeholder={parentId ? "Write a reply" : "Ask a question or discuss the methods, results or limits"} className="field resize-y" onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit(); }} />
      </label>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
      <div className="flex items-center gap-2"><button className="btn btn-main" disabled={busy || !body.trim()}>{busy ? "Posting" : parentId ? "Post reply" : "Post comment"}</button>{onDone && <button type="button" className="btn" onClick={onDone}>Cancel</button>}</div>
    </form>
  );
}

function Item({ c, replies, depth, paperId, viewer, inPdf }: { c: ThreadComment; replies: Map<string | null, ThreadComment[]>; depth: number; paperId: string; viewer: Viewer; inPdf: boolean }) {
  const [mode, setMode] = useState<"read" | "reply" | "edit" | "report" | "delete">("read");
  const [text, setText] = useState(c.body);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [voted, setVoted] = useState(c.voted);
  const [editable, setEditable] = useState(false);
  const [busy, start] = useTransition();
  const router = useRouter();
  useEffect(() => { setEditable(c.mine && Date.now() - Date.parse(c.createdAt) < EDIT_MS); }, [c]);
  const run = (fn: () => Promise<Result>, done?: string) => start(async () => {
    const r = await fn().catch(offline);
    if (r.ok) { setMode("read"); setMessage(done ?? null); router.refresh(); } else if (r.signIn) router.push(signInHref("#discussion")); else setMessage(r.error);
  });
  const jump = () => {
    if (c.anchor === "pdf" && !inPdf) return router.push(`${paperHref(paperId)}/pdf?comment=${c.id}`);
    if (c.anchor === "pdf") return dispatchEvent(new CustomEvent("pdf:goto", { detail: { page: c.page, quote: c.quote } }));
    const root = document.querySelector(`[data-anchor="${c.anchor}"]`);
    if (!root) return router.push(paperHref(paperId));
    if (!showQuote(root, c.quote ?? "")) root.scrollIntoView({ block: "center" });
  };
  const children = replies.get(c.id) ?? [];
  const votes = c.votes + (voted ? 1 : 0) - (c.voted ? 1 : 0);
  return (
    <li id={`c-${c.id}`} className="pt-5 target:[&>div]:bg-green-soft">
      <div className="rounded-lg">
        <div className="flex items-center gap-2 text-sm">
          {c.author ? <><span aria-hidden className="grid size-7 place-items-center rounded-full bg-green-soft text-[0.6875rem] font-bold text-green">{initials(c.author.name)}</span><Link href={`/u/${c.author.handle}`} className="font-semibold hover:underline">{c.author.name}</Link></> : <span className="text-muted italic">{c.removed === "deleted" ? "Deleted" : c.removed ? "Hidden" : "Former member"}</span>}
          <span className="text-muted"><Ago iso={c.createdAt} />{c.editedAt && ", edited"}</span>
        </div>
        {c.quote && c.anchor && <button type="button" onClick={jump} className="mt-2 block w-full rounded-lg bg-sunk px-3 py-2 text-left text-sm hover:bg-green-soft"><span className="font-semibold">{WHERE[c.anchor]}{c.page ? `, page ${c.page}` : ""}</span><span className="line-clamp-2 font-read text-base text-soft">{c.quote}</span></button>}
        {mode === "edit" ? <form className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); run(() => editComment({ id: c.id, body: text })); }}><textarea aria-label="Edit your comment" className="field" rows={3} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} /><div className="flex gap-2"><button className="btn btn-main" disabled={busy || !text.trim()}>Save</button><button type="button" className="btn" onClick={() => { setText(c.body); setMode("read"); }}>Cancel</button></div></form>
          : <p className="mt-1.5 max-w-[70ch] whitespace-pre-wrap break-words">{c.removed ? <span className="text-muted italic">{c.removed === "deleted" ? "The writer deleted this comment." : "A moderator hid this comment."}</span> : c.body}</p>}
        {viewer.open && !c.removed && mode !== "edit" && <div className="-ml-2 flex flex-wrap items-center text-sm">
          {c.mine ? votes > 0 && <span className="quiet"><Star size={14} aria-hidden /><span aria-label={`${votes} found this helpful`}>{votes}</span></span>
            : <button type="button" className={`quiet ${voted ? "text-green" : ""}`} aria-pressed={voted} disabled={busy} aria-label={`Helpful. ${votes} so far.`} onClick={() => { const on = !voted; setVoted(on); start(async () => { const r = await voteComment({ id: c.id, on }).catch(offline); if (!r.ok) { setVoted(!on); if (r.signIn) router.push(signInHref("#discussion")); else setMessage(r.error); } }); }}><Star size={14} aria-hidden fill={voted ? "currentColor" : "none"} />Helpful {votes > 0 && votes}</button>}
          <button type="button" className="quiet" onClick={() => setMode(mode === "reply" ? "read" : "reply")}><CornerDownRight size={14} aria-hidden />Reply</button>
          {editable && <button type="button" className="quiet" onClick={() => setMode("edit")}><Pencil size={14} aria-hidden />Edit</button>}
          {viewer.isAdmin && !c.mine && <button type="button" className="quiet" disabled={busy} onClick={() => run(() => hideComment({ id: c.id, hidden: true }))}><EyeOff size={14} aria-hidden />Hide</button>}
          {c.mine && <button type="button" className="quiet" onClick={() => setMode("delete")}><Trash2 size={14} aria-hidden />Delete</button>}
          {!c.mine && <button type="button" className="quiet" onClick={() => setMode(mode === "report" ? "read" : "report")}><Flag size={14} aria-hidden />Report</button>}
        </div>}
        {message && <p role="status" className="mt-1 text-sm text-soft">{message}</p>}
        {mode === "delete" && <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">Delete this comment for good? <button type="button" className="btn border-warn text-warn" disabled={busy} onClick={() => run(() => deleteComment({ id: c.id }))}>Delete comment</button><button type="button" className="btn" onClick={() => setMode("read")}>Keep it</button></p>}
        {mode === "report" && <form className="mt-2 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); run(() => reportComment({ id: c.id, reason }), "Reported. A moderator will look at it."); }}><input aria-label="What is wrong with this comment?" placeholder="What is wrong with it?" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="field max-w-sm flex-1" /><button className="btn" disabled={busy}>Send report</button></form>}
        {mode === "reply" && <div className="mt-3"><Composer paperId={paperId} parentId={c.id} viewer={viewer} autoFocus onDone={() => setMode("read")} /></div>}
      </div>
      {children.length > 0 && <ul className={depth < 4 ? "ml-3 border-l border-rule pl-4 sm:ml-3.5 sm:pl-5" : ""}>{children.map((r) => <Item key={r.id} c={r} replies={replies} depth={depth + 1} paperId={paperId} viewer={viewer} inPdf={inPdf} />)}</ul>}
    </li>
  );
}

export function Discussion({ paperId, comments, viewer, inPdf = false }: { paperId: string; comments: ThreadComment[]; viewer: Viewer; inPdf?: boolean }) {
  const replies = useMemo(() => {
    const m = new Map<string | null, ThreadComment[]>();
    for (const c of comments) m.set(c.parentId, [...(m.get(c.parentId) ?? []), c]);
    return m.set(null, [...(m.get(null) ?? [])].sort((a, b) => b.votes - a.votes || a.createdAt.localeCompare(b.createdAt)));
  }, [comments]);
  const top = replies.get(null)!, n = comments.filter((c) => !c.removed).length;
  return (
    <section id="discussion" aria-labelledby="discussion-title">
      <h2 id="discussion-title" className="font-display text-2xl font-semibold">Discussion{n > 0 && <span className="ml-2 text-lg font-normal text-muted tabular-nums">{n}</span>}</h2>
      <p className="mt-1 mb-4 text-sm text-muted">Comments are readers&apos; own views. They are not reviewed and are not medical advice. {viewer.open && `Select any passage of the ${inPdf ? "PDF" : "summary or abstract"} to comment on it.`}</p>
      {viewer.open ? <Composer paperId={paperId} viewer={viewer} /> : <p className="rounded-lg bg-sunk px-4 py-3 text-soft">Accounts are not open yet, so commenting is unavailable.</p>}
      {top.length ? <ul>{top.map((c) => <Item key={c.id} c={c} replies={replies} depth={0} paperId={paperId} viewer={viewer} inPdf={inPdf} />)}</ul> : <p className="mt-6 text-soft">No comments yet.</p>}
    </section>
  );
}
