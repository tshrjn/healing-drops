import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { AccountData, ChangeName } from "@/components/account";
import { PageHead } from "@/components/page-head";
import { db } from "@/db";
import { BRAND } from "@/lib/brand";
import { SignOut } from "@/auth/ui";
import { day, initials, num, commentHref, param } from "@/lib/format";
import { publicProfile } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = db && (await publicProfile(db, param((await params).handle)));
  return { title: found ? found.user.name : "Profile not found", robots: { index: false } };
}

export default async function Profile({ params }: Props) {
  const found = db && (await publicProfile(db, param((await params).handle)));
  if (!found) notFound();
  const me = await getViewer(), mine = me?.id === found.user.id;
  return <div className="mx-auto max-w-3xl">
    <PageHead title={found.user.name} mark={<span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-green-soft font-display text-xl font-semibold text-green">{initials(found.user.name)}</span>}><p className="text-sm text-muted">{found.staff && <><span className="chip">{BRAND.name} staff</span> </>}Joined {day(found.user.createdAt.toISOString())}.{!found.staff && " Readers choose their own names, and we do not check them."}</p></PageHead>
    <h2 className="font-display text-xl font-semibold">Comments</h2>
    {found.comments.length ? <ul>{found.comments.map((c) => <li key={c.id} className="border-t border-rule py-4 first:border-0"><Link href={commentHref(c.paperId, c.id)} className="font-display font-medium hover:text-green">{c.title}</Link><p className="mt-1 whitespace-pre-wrap break-words">{c.body}</p><p className="mt-1 text-sm text-muted">{day(c.createdAt.toISOString())}{c.votes > 0 && `, ${num(c.votes)} found this helpful`}</p></li>)}</ul> : <p className="py-6 text-soft">{mine ? "You have not commented yet." : "No comments yet."}</p>}
    {mine && <ChangeName name={found.user.name} />}
    {mine && <AccountData signOut={<SignOut />} />}
  </div>;
}
