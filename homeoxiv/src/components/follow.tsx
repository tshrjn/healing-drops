"use client";
import { UserPlus } from "lucide-react";
import Link from "@/components/link";
import { authorHref, institutionHref } from "@/lib/format";
import type { Follows } from "@/lib/catalog/types";
import { FollowButton } from "./client";
import { Sheet } from "./share";

type Named = { id: string; name: string };

/** Who wrote a paper and where, each with a button to follow them. They stay in the page while it is closed, because a follow that led to sign-in is finished by its own button. */
export function FollowSheet({ authors, places, mine, signedIn, className = "" }: { authors: Named[]; places: Named[]; mine: Follows; signedIn: boolean; /** For its button. */ className?: string }) {
  const groups = [{ kind: "author" as const, title: "Authors", items: authors, href: authorHref }, { kind: "institution" as const, title: "Institutions", items: places, href: institutionHref }].filter((g) => g.items.length);
  const n = groups.reduce((sum, g) => sum + g.items.filter((x) => mine[g.kind].includes(x.id)).length, 0);
  if (!groups.length) return null;
  // A bare "Follow" beside a paper reads as following the paper.
  const [lead, all] = [groups[0], groups].map((g) => [g].flat().map((x) => (x.items.length > 1 ? x.title : x.title.slice(0, -1)).toLowerCase()).join(" and "));
  return <Sheet keep first="[data-body] button" title={`Follow ${all}`} button={(open) => <button type="button" data-follow onClick={open} aria-haspopup="dialog" aria-label={n ? `Following ${n} of the ${all} of this paper` : `Follow ${all}`} className={`btn btn-follow ${n ? "btn-on" : ""} ${className}`}><UserPlus size={15} aria-hidden />{n ? `Following ${n}` : `Follow ${lead}`}</button>}>
    <div className="space-y-4 px-5 py-4">
      <p className="text-sm text-muted">New papers by the people and institutions you follow are listed under Following on the front page.</p>
      {groups.map((g) => <section key={g.kind}><h2 className="rail-title mb-0">{g.title}</h2><ul>{g.items.map((x) => <li key={x.id} className="flex items-center justify-between gap-3 border-b border-rule py-2 last:border-0"><Link href={g.href(x.id)} className="name min-w-0 pointer-coarse:py-2">{x.name}</Link><FollowButton quiet kind={g.kind} id={x.id} name={x.name} initial={mine[g.kind].includes(x.id)} signedIn={signedIn} /></li>)}</ul></section>)}
    </div>
  </Sheet>;
}
