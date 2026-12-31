import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { ModerateButtons, Restore, ShowAgain, Suspend } from "@/components/moderate";
import { LongText } from "@/components/more";
import { PageHead } from "@/components/page-head";
import { Closed } from "@/components/closed";
import { paperHref, commentHref, day, plural } from "@/lib/format";
import { hiddenComments, openReports, suspendedAccounts } from "@/lib/social";
import { isAway, liveDb } from "@/lib/live";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

export default async function Moderation() {
  if (await isAway()) return <Closed title="Moderation" />;
  const [db, me] = await Promise.all([liveDb(), getViewer()]);
  if (!db || !me?.isAdmin) notFound();
  const [list, hidden, suspended] = await Promise.all([openReports(db), hiddenComments(db), suspendedAccounts(db)]);
  const Who = ({ name, handle }: { name: string | null; handle: string | null }) => (name && handle ? <Link className="link" href={`/u/${handle}`}>{name}</Link> : "Former member");
  return <div className="mx-auto max-w-3xl"><PageHead title="Moderation"><p>Comments readers reported. Reports of unsafe medical advice come first, then the most reported.</p></PageHead>
    {list.length ? <ul>{list.map((r) => <li key={r.commentId} className="space-y-2 border-t border-rule py-4"><p className="text-sm text-muted"><Who name={r.author} handle={r.handle} />, {plural(r.n, "report")}. {r.gone ? <strong className="text-ink">The writer has since deleted it. This is the text that was reported.</strong> : <Link className="link" href={commentHref(r.paperId, r.commentId)}>See it in the thread</Link>}</p>{r.quote && <p className="rounded-lg bg-sunk px-3 py-2 text-sm text-soft">With this quote: {r.quote}</p>}<LongText text={r.body || "The text was deleted before reports kept a copy."} /><ul className="list-disc pl-5 text-sm text-soft">{r.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul><ModerateButtons id={r.commentId} gone={r.gone} writer={r.authorId && r.author ? { id: r.authorId, name: r.author } : null} /></li>)}</ul> : <p className="border-t border-rule py-14 text-center text-soft">No open reports.</p>}
    {hidden.length > 0 && <section className="mt-8"><h2 className="font-display text-xl font-semibold">Hidden comments</h2><ul>{hidden.map((c) => <li key={c.id} className="space-y-2 border-t border-rule py-4 first:border-0"><p className="text-sm text-muted">{c.author ?? "Former member"}. <Link className="link" href={paperHref(c.paperId)}>See the paper</Link></p><LongText text={c.body} /><ShowAgain id={c.id}>{c.authorId && c.author && !c.suspended && <Suspend id={c.authorId} name={c.author} />}</ShowAgain></li>)}</ul></section>}
    {suspended.length > 0 && <section className="mt-8"><h2 className="font-display text-xl font-semibold">Suspended accounts</h2><p className="mt-1 text-sm text-muted">They can read and delete their data, and nothing else. Lifting a suspension leaves their comments hidden. Show those again one by one above.</p><ul>{suspended.map((u) => <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-rule py-3 first:border-0"><p><Who name={u.name} handle={u.handle} /> <span className="text-sm text-muted">since {day(u.since!.toISOString())}</span></p><Restore id={u.id} /></li>)}</ul></section>}
  </div>;
}
