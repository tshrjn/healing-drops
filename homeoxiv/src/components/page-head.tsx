import type { FollowKind } from "@/lib/social";
import Link from "@/components/link";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { num, plural } from "@/lib/format";
import { facetsOf, type ListOf } from "@/lib/lists";
import { liveDb } from "@/lib/live";
import { feedHref, filtersOn } from "@/lib/params";
import { followerCount, followsOf } from "@/lib/social";
import { STUDY_TYPES } from "@/lib/taxonomy";
import type { StudyType } from "@/lib/types";
import { getViewer } from "@/lib/viewer";
import { FollowButton } from "./client";
import { Rail } from "./more";

/** What a sum of citations leaves out. */
export const COUNTED = "Citations of papers on homeopathy here. Retracted papers and other reports of a retracted trial are left out. Papers are cited to criticise as well as to support.";

/** Follow button and follower count. The count appears only once someone follows. */
export async function Follow({ kind, id, name }: { kind: FollowKind; id: string; name: string }) {
  const [db, me] = await Promise.all([liveDb(), getViewer()]);
  const [mine, n] = await Promise.all([db && me ? followsOf(db, me.id) : null, db ? followerCount(db, kind, id) : 0]);
  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1 max-sm:flex-col max-sm:items-end"><FollowButton kind={kind} id={id} name={name} initial={!!mine?.[kind].includes(id)} signedIn={!!me} />{n > 0 && <span className="text-sm text-muted">{plural(n, "follower")}</span>}</div>;
}

/** Readers should know who runs the site, and what it is not, before they read a result. */
export const Publisher = ({ className = "", brief, only }: { className?: string; /** Where the advice has a place of its own nearby, which a phone may not show at once. */ only?: boolean; /** One line on a phone, where the full name is at the foot of the page. */ brief?: boolean }) => <p className={`text-sm text-muted ${brief ? "max-sm:text-note max-sm:leading-4.5" : ""} ${className}`}><strong className={`font-semibold text-warn ${only ? "sm:hidden" : ""}`}>Not medical advice. </strong>{brief ? <><span className="sm:hidden">Run by {BRAND.runBy}.</span><span className="max-sm:hidden">This site is published by {BRAND.publisher}.</span></> : <>This site is published by {BRAND.publisher}.</>}</p>;

/** What the catalogue holds of a person or a place: papers, years, citations and kinds of study. The numbers come from the same papers as the list below. With filters on, each kind of study has the number of papers that its link leads to. */
export async function Holdings({ kind, id, papers, list: { path, state, fallback, scope }, what, children }: { kind: "author" | "institution"; id: string; papers: number; /** The list below, whose filters the links keep. */ list: ListOf; /** After "12 papers here", where there is room for it. */ what?: string; children?: React.ReactNode }) {
  const [counts, years, facets] = await Promise.all([catalog.counts(kind, id), catalog.years({ sort: "new", [kind]: id }), filtersOn(state) || state.q ? facetsOf(state, scope) : null]), had = Object.keys(years).sort(), [first, last] = [had[0], had.at(-1)];
  const n = facets?.study ?? counts.study, only = (s: StudyType) => state.study?.length === 1 && state.study[0] === s, studies = (Object.keys(STUDY_TYPES) as StudyType[]).filter((s) => n[s] || only(s));
  return <>
    <p className="text-sm text-muted">{papers ? plural(papers, "paper") : "No papers"} here{what && <span className="max-sm:hidden"> {what}</span>}{first && (first === last ? `, from ${first}` : `, from ${first} to ${last}`)}{counts.retracted > 0 && <>, <strong className="font-semibold text-warn">{num(counts.retracted)} retracted</strong></>}{counts.trials > 0 && <>, <strong className="font-semibold text-warn">{num(counts.trials)} on a trial with a retracted report</strong></>}{kind === "author" && counts.notices > 0 && `, and ${plural(counts.notices, "correction or notice", "corrections or notices")}`}. {counts.citations > 0 && <span title={COUNTED}>{plural(counts.citations, "citation")}, as counted by Europe PMC{counts.retracted + counts.trials > 0 && ", leaving those out"}. </span>}{children}</p>
    {papers > 1 && <Rail className="mt-1 max-sm:-mx-4 max-sm:px-4 sm:overflow-visible"><ul aria-label="Kinds of study" className="flex gap-x-4 text-sm whitespace-nowrap sm:flex-wrap">{studies.map((s) => <li key={s}><Link href={feedHref(path, state, { study: only(s) ? undefined : [s] }, fallback)} scroll={false} aria-current={only(s) ? "true" : undefined} className="name inline-block py-0.5 aria-[current]:font-semibold aria-[current]:text-green pointer-coarse:py-2.5">{STUDY_TYPES[s].label} <span className="text-muted tabular-nums">{num(n[s] ?? 0)}</span></Link></li>)}</ul></Rail>}
  </>;
}

export function PageHead({ title, mark, children, action }: { title: string; mark?: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    // The button stands in the row of the name at every width. On a phone the text below has the whole width.
    <header className={`grid items-start gap-x-4 pt-5 pb-4 sm:pt-7 ${mark ? "grid-cols-[auto_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"}`}>
      {mark && <div className="sm:row-span-2">{mark}</div>}
      <h1 className="font-display text-2xl leading-tight font-semibold break-words max-sm:self-center">{title}</h1>
      <div className="max-sm:self-center">{action}</div>
      {children && <div className={`mt-1.5 max-w-[70ch] text-soft max-sm:col-span-full max-sm:mt-2.5 ${mark ? "sm:col-start-2" : ""}`}>{children}</div>}
    </header>
  );
}
