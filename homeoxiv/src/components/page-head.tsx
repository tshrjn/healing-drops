import type { FollowKind } from "@/lib/social";
import { db } from "@/db";
import { BRAND } from "@/lib/brand";
import { num, plural } from "@/lib/format";
import { followerCount, followsOf } from "@/lib/social";
import { getViewer } from "@/lib/viewer";
import { FollowButton } from "./client";

/** Follow button and follower count. The count appears only once someone follows. */
export async function Follow({ kind, id, name }: { kind: FollowKind; id: string; name: string }) {
  const me = await getViewer();
  const [mine, n] = await Promise.all([db && me ? followsOf(db, me.id) : null, db ? followerCount(db, kind, id) : 0]);
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1 max-sm:flex-col max-sm:items-end"><FollowButton kind={kind} id={id} name={name} initial={!!mine?.[kind].includes(id)} signedIn={!!me} />{n > 0 && <span className="text-sm text-muted">{plural(n, "follower")}</span>}</div>;
}

/** Readers should know who runs the site, and what it is not, before they read a result. */
export const Publisher = ({ className = "", brief }: { className?: string; /** One line on a phone, where the full name is at the foot of the page. */ brief?: boolean }) => <p className={`text-sm text-muted ${brief ? "max-sm:text-[0.8125rem] max-sm:leading-4.5" : ""} ${className}`}><strong className="font-semibold text-warn">Not medical advice.</strong> {brief ? <><span className="sm:hidden">Run by {BRAND.runBy}.</span><span className="max-sm:hidden">This site is published by {BRAND.publisher}.</span></> : <>This site is published by {BRAND.publisher}.</>}</p>;

/** In the count of papers of a person or a place, when there are any. */
export const Retracted = ({ n }: { n: number }) => <strong className="font-semibold text-warn">{num(n)} retracted</strong>;

export function PageHead({ title, mark, children, action }: { title: string; mark?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    // The button stands in the row of the name at every width. On a phone the text below has the whole width.
    <header className={`grid items-start gap-x-4 pt-5 pb-4 sm:pt-7 ${mark ? "grid-cols-[auto_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"}`}>
      {mark && <div className="sm:row-span-2">{mark}</div>}
      <h1 className="font-display text-2xl leading-tight font-semibold break-words max-sm:self-center sm:text-[1.75rem]">{title}</h1>
      <div className="max-sm:self-center">{action}</div>
      {children && <div className={`mt-1.5 max-w-[70ch] text-soft max-sm:col-span-full max-sm:mt-2.5 ${mark ? "sm:col-start-2" : ""}`}>{children}</div>}
    </header>
  );
}
