import { FileText, MessageSquare } from "lucide-react";
import Link from "next/link";
import type { Listed } from "@/lib/catalog";
import { authorHref, day, institutionHref, num, paperHref, plural } from "@/lib/format";
import { STUDY_TYPES } from "@/lib/taxonomy";
import { CopyLink, StarButton } from "./client";
import { Cover, StudyTag } from "./cover";

export function Notices({ paper: p }: { paper: Listed }) {
  return <>
    {p.isRetracted && <strong className="rounded bg-warn px-1.5 py-0.5 text-paper">Retracted</strong>}
    {p.isPreprint && <span className="chip">Preprint, not peer reviewed</span>}
  </>;
}

export const SampleChip = ({ n }: { n: number | null | undefined }) => (n ? <span className="chip tabular-nums" title="Sample size, read from the paper by AI">n = {num(n)}</span> : null);

export function PaperCard({ paper: p, starred, signedIn }: { paper: Listed; starred: boolean; signedIn: boolean }) {
  const shown = p.authors.slice(0, 3), more = p.authors.length - shown.length, text = p.summary?.tldr ?? p.abstract[0]?.text, href = paperHref(p.id);
  return (
    <article data-paper className="grid grid-cols-[minmax(0,1fr)_5rem] gap-x-4 border-b border-rule py-4 sm:grid-cols-[minmax(0,1fr)_9.5rem] sm:gap-x-6">
      <div className="min-w-0">
        <p className="mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] text-muted">
          <StudyTag type={p.studyType} label={STUDY_TYPES[p.studyType].label} /><SampleChip n={p.summary?.participants} /><time dateTime={p.publishedAt}>{day(p.publishedAt)}</time><Notices paper={p} />
        </p>
        <h2 className="font-display text-[1.125rem] leading-[1.3] font-semibold sm:text-[1.1875rem]"><Link href={href} className={`line-clamp-3 hover:text-green ${p.isRetracted ? "line-through decoration-warn decoration-1" : ""}`}>{p.title}</Link></h2>
      </div>
      <Link href={href} tabIndex={-1} aria-hidden className="sm:row-span-2"><Cover paper={p} className="aspect-4/3 w-full" /></Link>
      <div className="col-span-2 min-w-0 sm:col-span-1">
        {text && <p className="mt-1.5 line-clamp-2 max-w-[75ch] font-read text-base leading-normal text-soft">{text}</p>}
        <p className="mt-1.5 truncate text-[0.8125rem] text-muted">
          {p.institutions[0] && <><Link href={institutionHref(p.institutions[0].id)} className="font-semibold text-soft hover:text-green hover:underline">{p.institutions[0].name}</Link>{p.institutions.length > 1 && ` +${num(p.institutions.length - 1)}`}{shown.length > 0 && <span aria-hidden className="mx-1.5 text-rule-strong">/</span>}</>}
          {shown.map((a, i) => <span key={a.id}>{i > 0 && ", "}<Link href={authorHref(a.id)} className="hover:text-green hover:underline">{a.name}</Link></span>)}{more > 0 && ` +${num(more)}`}
          {!shown.length && !p.institutions.length && <span className="italic">{p.journal}</span>}
        </p>
        <div className="-mb-1.5 -ml-2 flex flex-wrap items-center gap-x-0.5 text-[0.8125rem] text-muted">
          <StarButton id={p.id} count={p.stars} initial={starred} signedIn={signedIn} />
          <Link href={`${href}#discussion`} className="quiet" aria-label={`Comment. ${plural(p.comments, "comment")} so far.`}><MessageSquare size={15} aria-hidden /><span className="tabular-nums">{p.comments}</span></Link>
          <CopyLink path={href} />
          {p.pdfUrl && <Link href={`${href}/pdf`} className="quiet"><FileText size={15} aria-hidden />PDF</Link>}
          {p.citedBy > 0 && <span className="px-2">Cited by {num(p.citedBy)}</span>}
        </div>
      </div>
    </article>
  );
}

export function PaperLine({ paper: p }: { paper: Listed }) {
  return <li className="border-b border-rule py-3 last:border-0"><Link href={paperHref(p.id)} className="block font-display leading-snug font-medium hover:text-green">{p.title}</Link><p className="mt-1 flex flex-wrap items-center gap-x-3 text-[0.8125rem] text-muted"><span>{STUDY_TYPES[p.studyType].label}, {p.publishedAt.slice(0, 4)}</span><Notices paper={p} /></p></li>;
}
