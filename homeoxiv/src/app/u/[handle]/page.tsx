import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { AccountData, ChangeName } from "@/components/account";
import { LongText } from "@/components/more";
import { PageHead } from "@/components/page-head";
import { Closed } from "@/components/closed";
import { BRAND } from "@/lib/brand";
import { SignOut } from "@/auth/ui";
import { day, initials, NAMESAKE, num, commentHref, param } from "@/lib/format";
import { isAway, liveDb } from "@/lib/live";
import { publicProfile, SUSPENDED } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const db = await liveDb(), found = db && (await publicProfile(db, param((await params).handle), (await getViewer())?.id));
  return { title: found ? found.user.name : (await isAway()) ? "Profile" : "Profile not found", robots: { index: false } };
}

export default async function Profile({ params }: Props) {
  if (await isAway()) return <Closed title="Profile" />;
  const [db, me] = await Promise.all([liveDb(), getViewer()]), found = db && (await publicProfile(db, param((await params).handle), me?.id));
  if (!found) notFound();
  const mine = me?.id === found.user.id, suspended = !!found.user.suspendedAt;
  return <div className="mx-auto max-w-3xl">
    <PageHead title={found.user.name} mark={<span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-green-soft font-display text-xl font-semibold text-green">{initials(found.user.name)}</span>}><p className="text-sm text-muted">@{found.user.handle}. {found.staff && <><span className="chip">{BRAND.name} staff</span> </>}{found.namesake && <><span className="chip">{NAMESAKE}</span> </>}Joined {day(found.user.createdAt.toISOString())}.{!found.staff && " Readers choose their own names, and we do not check them."}</p></PageHead>
    {suspended && <p className="mb-6 rounded-lg border border-warn px-4 py-3">{mine ? SUSPENDED : "This account is suspended. Only its owner and moderators can see this page."}</p>}
    <h2 className="font-display text-xl font-semibold">Comments</h2>
    {found.comments.length ? <ul>{found.comments.map((c) => <li key={c.id} className="border-t border-rule py-4 first:border-0"><Link href={commentHref(c.paperId, c.id)} className="font-display font-medium hover:text-green">{c.title}</Link><LongText text={c.body} className="mt-1" /><p className="mt-1 text-sm text-muted">{day(c.createdAt.toISOString())}{c.votes > 0 && `, ${num(c.votes)} found this helpful`}</p></li>)}</ul> : <p className="py-6 text-soft">{suspended ? "Its comments are hidden." : mine ? "You have not commented yet." : "No comments yet."}</p>}
    {mine && !suspended && <ChangeName name={found.user.name} />}
    {mine && <AccountData suspended={suspended} signOut={<SignOut />} />}
  </div>;
}
