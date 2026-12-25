import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { MarkRead, Notice } from "@/components/account";
import { PageHead } from "@/components/page-head";
import { accountsOpen } from "@/auth/config";
import { Closed } from "@/components/closed";
import { day, num, paperHref, commentHref, signInPath } from "@/lib/format";
import { inbox } from "@/lib/social";
import { TOPIC_BY_ID } from "@/lib/taxonomy";
import { liveDb } from "@/lib/live";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

/** Says which of the things the reader follows a new paper belongs to. */
function because(why: Awaited<ReturnType<typeof inbox>>[number]["why"]) {
  const names = (why ?? []).flatMap((w) => (w.kind === "topic" ? TOPIC_BY_ID.get(w.id)?.name : w.name) ?? []);
  if (!names.length) return "New paper";
  const [shown, more] = [names.slice(0, 3), names.length - 3], last = more > 0 ? `${num(more)} more` : shown.length > 1 ? shown.pop()! : null;
  return `New paper, because you follow ${shown.join(", ")}${last ? ` and ${last}` : ""}`;
}

export default async function Notifications() {
  const db = await liveDb();
  if (!accountsOpen || !db) return <Closed title="Notifications" />;
  const me = await getViewer();
  if (!me) redirect(signInPath("/notifications"));
  const list = await inbox(db, me.id);
  return <div className="mx-auto max-w-3xl">
    <PageHead title="Notifications" action={list.some((n) => !n.readAt) && <MarkRead />}><p>Replies to your comments, and new papers from the authors, institutions and topics you follow.</p></PageHead>
    {list.length ? <ul>{list.map((n) => <li key={n.id} className="border-t border-rule"><Notice id={n.id} unread={!n.readAt} href={n.commentId ? commentHref(n.paperId, n.commentId) : paperHref(n.paperId)} className={`block rounded-lg px-3 py-3 hover:bg-sunk ${n.readAt ? "" : "bg-green-soft"}`}>
      <span className="block text-sm text-muted">{n.kind === "reply" ? `${n.actor ?? "Someone"} replied to you` : because(n.why)}, {day(n.createdAt.toISOString())}{!n.readAt && <span className="sr-only">, unread</span>}</span>
      <span className="block font-display font-medium">{n.title}</span>{n.body && <span className="line-clamp-2 text-soft">{n.body}</span>}
    </Notice></li>)}</ul> : <p className="border-t border-rule py-14 text-center text-soft">Nothing yet. Follow a <Link className="link" href="/explore">topic, author or institution</Link> to hear about new papers.</p>}
  </div>;
}
