import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { ModerateButtons, ShowAgain } from "@/components/moderate";
import { PageHead } from "@/components/page-head";
import { db } from "@/db";
import { paperHref, commentHref, plural } from "@/lib/format";
import { hiddenComments, openReports } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

export default async function Moderation() {
  const me = await getViewer();
  if (!db || !me?.isAdmin) notFound();
  const [list, hidden] = await Promise.all([openReports(db), hiddenComments(db)]);
  return <div className="mx-auto max-w-3xl"><PageHead title="Moderation"><p>Comments readers reported. Reports of unsafe medical advice come first, then the most reported.</p></PageHead>
    {list.length ? <ul>{list.map((r) => <li key={r.commentId} className="space-y-2 border-t border-rule py-4"><p className="text-sm text-muted">{r.author ?? "Former member"}, {plural(r.n, "report")}. <Link className="link" href={commentHref(r.paperId, r.commentId)}>See it in the thread</Link></p><p className="whitespace-pre-wrap break-words">{r.body}</p><ul className="list-disc pl-5 text-sm text-soft">{r.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul><ModerateButtons id={r.commentId} /></li>)}</ul> : <p className="border-t border-rule py-14 text-center text-soft">No open reports.</p>}
    {hidden.length > 0 && <section className="mt-8"><h2 className="font-display text-xl font-semibold">Hidden comments</h2><ul>{hidden.map((c) => <li key={c.id} className="space-y-2 border-t border-rule py-4 first:border-0"><p className="text-sm text-muted">{c.author ?? "Former member"}. <Link className="link" href={paperHref(c.paperId)}>See the paper</Link></p><p className="whitespace-pre-wrap break-words">{c.body}</p><ShowAgain id={c.id} /></li>)}</ul></section>}
  </div>;
}
