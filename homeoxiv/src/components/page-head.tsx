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
  return <div className="flex flex-wrap items-center gap-3"><FollowButton kind={kind} id={id} name={name} initial={!!mine?.[kind].includes(id)} signedIn={!!me} />{n > 0 && <span className="text-sm text-muted">{plural(n, "follower")}</span>}</div>;
}

/** Readers should know who runs the site, and what it is not, before they read a result. */
export const Publisher = ({ className = "" }: { className?: string }) => <p className={`text-sm text-muted ${className}`}><strong className="font-semibold text-warn">Not medical advice.</strong> This site is published by {BRAND.publisher}.</p>;

/** In the count of papers of a person or a place, when there are any. */
export const Retracted = ({ n }: { n: number }) => <strong className="font-semibold text-warn">{num(n)} retracted</strong>;

export function PageHead({ title, mark, children, action }: { title: string; mark?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-4 pt-7 pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-4">{mark}<div className="min-w-0"><h1 className="font-display text-[1.75rem] leading-tight font-semibold break-words">{title}</h1>{children && <div className="mt-1.5 max-w-[70ch] text-soft">{children}</div>}</div></div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
