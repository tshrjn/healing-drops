import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { MarkRead } from "@/components/account";
import { PageHead } from "@/components/page-head";
import { db } from "@/db";
import { accountsOpen } from "@/auth/config";
import { Closed } from "@/components/closed";
import { day, paperHref, commentHref, signInPath } from "@/lib/format";
import { inbox } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };

export default async function Notifications() {
  if (!accountsOpen || !db) return <Closed title="Notifications" />;
  const me = await getViewer();
  if (!me) redirect(signInPath("/notifications"));
  const list = await inbox(db, me.id);
  return <div className="mx-auto max-w-3xl">
    <PageHead title="Notifications" action={list.some((n) => !n.readAt) && <MarkRead />}><p>Replies to your comments, and new papers from authors and institutions you follow.</p></PageHead>
    {list.length ? <ul>{list.map((n) => <li key={n.id} className="border-t border-rule"><Link href={n.commentId ? commentHref(n.paperId, n.commentId) : paperHref(n.paperId)} className={`block rounded-lg px-3 py-3 hover:bg-sunk ${n.readAt ? "" : "bg-green-soft"}`}>
      <span className="block text-sm text-muted">{n.kind === "reply" ? `${n.actor ?? "Someone"} replied to you` : "New paper from someone you follow"}, {day(n.createdAt.toISOString())}{!n.readAt && <span className="sr-only">, unread</span>}</span>
      <span className="block font-display font-medium">{n.title}</span>{n.body && <span className="line-clamp-2 text-soft">{n.body}</span>}
    </Link></li>)}</ul> : <p className="border-t border-rule py-14 text-center text-soft">Nothing yet. Follow an <Link className="link" href="/explore">author or institution</Link> to hear about new papers.</p>}
  </div>;
}
