import { FileText, MessageSquare } from "lucide-react";
import Link from "@/components/link";
import type { Card } from "@/lib/catalog";
import type { Term } from "@/lib/find";
import { authorHref, day, institutionHref, num, paperHref, plural, shortJournal } from "@/lib/format";
import { NO_ACTIVITY, type Activity } from "@/lib/social";
import { CAVEATS, isPlain, OUTCOMES, studyLabel, TOPIC_BY_ID, type Caveat, type Outcome } from "@/lib/taxonomy";
import type { Paper } from "@/lib/types";
import { StarButton } from "./client";
import { StudyTag, StudyTile } from "./cover";
import { Marked } from "./marked";
import { CiteMenu, CopyLink } from "./share";

export function Notices({ paper: p }: { paper: Pick<Paper, "isRetracted" | "isPreprint" | "aboutHomeopathy"> & { retractedTrial?: unknown } }) {
  return <>
    {p.isRetracted && <strong className="rounded bg-warn px-1.5 py-0.5 text-paper">Retracted</strong>}
    {!!p.retractedTrial && <span className="chip chip-warn">A report of this trial was retracted</span>}
    {p.isPreprint && <span className="chip">Preprint, not peer reviewed</span>}
    {p.aboutHomeopathy === false && <span className="chip" title="Homeopathy is in the abstract, but not in the title, journal, keywords or subject headings">Only mentions homeopathy</span>}
  </>;
}

export const SampleChip = ({ n }: { n: number | null | undefined }) => (n ? <span className="chip tabular-nums" title="People randomised, or people analysed where nobody was randomised. Read from the paper by AI">n = {num(n)}</span> : null);

/** Shown beside the study type, because without a comparison a change cannot be put down to the treatment. */
export const AloneChip = () => <span className="chip chip-warn">No comparison group</span>;

/** What a reader should know about a randomised trial before its result. The same for every result. */
export const CaveatChip = ({ caveat }: { caveat: Caveat | null | undefined }) => (caveat ? <span className="chip" title={`${CAVEATS[caveat].note}. Read from the paper by AI`}>{CAVEATS[caveat].label}</span> : null);

/** In one plain colour whatever the result, and always beside the study type, so that it never looks like a verdict of ours. */
export const ResultChip = ({ result }: { result: Outcome | null | undefined }) => (result && result !== "unclear" ? <span className="chip" title="What the authors reported for their main outcome, read from the paper by AI. It does not say whether the treatment works">{OUTCOMES[result].label}</span> : null);

/** `terms` are the words of a search, which are marked where they appear. */
export function PaperCard({ paper: p, activity = NO_ACTIVITY, signedIn, terms }: { paper: Card; activity?: Activity; signedIn: boolean; terms?: Term[] }) {
  const more = p.authorCount - p.authors.length, text = p.blurb, href = paperHref(p.id), place = p.places[0], topics = (p.topics ?? []).flatMap((t) => TOPIC_BY_ID.get(t) ?? []), most = p.figure ? 1 : 2;
  // The facts of the study stand on its drawing. Where a figure of the paper takes that place, they stand beside the study type.
  return (
    <article data-paper className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-x-3 border-b border-rule py-3 sm:grid-cols-[minmax(0,1fr)_9.5rem] sm:gap-x-6 sm:py-2.5">
      <div className="min-w-0">
        <div className="mb-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] text-muted sm:flex-nowrap sm:items-start sm:justify-between sm:gap-x-5"><p className="flex min-h-6 max-w-full min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <StudyTag type={p.studyType} label={studyLabel(p.studyType, p.alone)} plain={isPlain(p)} mark={!!p.figure} />{p.figure && <>{p.alone && <AloneChip />}<CaveatChip caveat={p.caveat} /><ResultChip result={p.result} /><SampleChip n={p.participants} /></>}<span className="max-w-full truncate sm:max-w-88" title={p.journal}><time dateTime={p.publishedAt}>{day(p.publishedAt)}</time>, {shortJournal(p.journal)}</span>{p.citedBy > 0 && <span>Cited by {num(p.citedBy)}</span>}<Notices paper={p} />
        </p>{topics.length > 0 && <p className="pointer-coarse:leading-11 sm:min-w-24 sm:shrink-[9999] sm:truncate sm:text-right sm:leading-6">{topics.slice(0, most).map((t, i) => <span key={t.id} className={i > 0 ? "max-sm:hidden" : ""}>{i > 0 && ", "}<Link href={`/topic/${t.id}`} className="name font-medium pointer-coarse:py-3.5">{t.name}</Link></span>)}{topics.length > 1 && <span className="sm:hidden"> +{topics.length - 1}</span>}{topics.length > most && <span className="max-sm:hidden"> +{topics.length - most}</span>}</p>}</div>
      </div>
      {/* Plain <img>: the files are already small and sit on a public CDN-backed bucket. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="relative sm:row-span-3">{p.figure ? <img src={p.figure} alt="" loading="lazy" decoding="async" className="aspect-4/3 w-full rounded-lg border border-rule bg-white object-contain" /> : <StudyTile paper={p} />}<Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0" /></div>
      <h2 className="col-span-2 mt-1 font-display sm:col-span-1 sm:mt-0 text-[1.125rem] leading-[1.3] font-semibold [text-wrap:wrap] max-sm:line-clamp-4 sm:text-[1.1875rem]"><Link href={href} className={`hover:text-green ${p.isRetracted ? "line-through decoration-warn decoration-1" : ""}`}><Marked text={p.title} terms={terms} /></Link></h2>
      <div className="col-span-2 min-w-0 sm:col-span-1">
        {/* A summary is shown whole at every width, because its last words are usually the result or a limit. */}
        {text && <p className={`mt-1 max-w-[58rem] text-soft ${text.label === "AI summary" ? "font-read text-base leading-[1.4]" : "line-clamp-3 text-[0.9375rem] leading-[1.45] sm:line-clamp-2"}`}>{text.label && <span className="mr-2 font-sans text-[0.8125rem] font-semibold text-ink">{text.label}</span>}<Marked text={text.text} terms={terms} /></p>}
        {p.sample && <p className="mt-1 text-sm text-muted"><span className="font-semibold">Sample:</span> {p.sample}</p>}
        {p.match && <p className="mt-1 line-clamp-2 text-sm text-muted"><span className="font-semibold">Found in the abstract:</span> <Marked text={p.match} terms={terms} /></p>}
        <div className="mt-1.5 sm:mt-0.5 sm:-mb-1 sm:flex sm:items-center sm:gap-4">
        <p className="-my-1 truncate py-1 text-[0.8125rem] text-muted sm:min-w-0 sm:flex-1 pointer-coarse:-mt-2.5 pointer-coarse:py-3 pointer-coarse:text-sm">
          {place && <><Link href={institutionHref(place.id)} className="name py-1 font-semibold text-soft pointer-coarse:py-3"><Marked text={place.name} terms={terms} /></Link>{p.placeCount > 1 && ` +${num(p.placeCount - 1)}`}{p.authors.length > 0 && <span aria-hidden className="mx-1.5 text-rule-strong">/</span>}</>}
          {p.authors.map((a, i) => <span key={a.id}>{i > 0 && ", "}<Link href={authorHref(a.id)} className="name py-1 pointer-coarse:py-3"><Marked text={a.name} terms={terms} /></Link></span>)}{more > 0 && ` +${num(more)}`}
        </p>
        <div className="relative z-[1] -mb-1.5 -ml-2 flex shrink-0 flex-wrap items-center sm:mb-0 gap-x-0.5 text-[0.8125rem] text-muted">
          {(!p.isRetracted || activity.starred) && <StarButton id={p.id} count={activity.stars} initial={activity.starred} signedIn={signedIn} />}
          <Link href={`${href}#discussion`} data-discuss className="quiet" aria-label={activity.comments ? `Discussion, ${plural(activity.comments, "comment")}` : "Comment"}><MessageSquare size={15} aria-hidden />{activity.comments > 0 && <span className="tabular-nums">{num(activity.comments)}</span>}</Link>
          <CiteMenu small id={p.id} retracted={p.isRetracted} trial={!!p.retractedTrial} />
          <CopyLink path={href} />
          {p.hasPdf && <Link href={`${href}/pdf`} data-pdf className="quiet"><FileText size={15} aria-hidden />PDF</Link>}
        </div>
        </div>
      </div>
    </article>
  );
}

export function PaperLine({ paper: p }: { paper: Card }) {
  return <li className="border-b border-rule py-3 last:border-0"><Link href={paperHref(p.id)} className="block font-display leading-snug font-medium hover:text-green pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center">{p.title}</Link><p className="mt-1 flex flex-wrap items-center gap-x-3 text-[0.8125rem] text-muted"><span>{studyLabel(p.studyType, p.alone)}, {p.publishedAt.slice(0, 4)}</span>{p.alone && <AloneChip />}<CaveatChip caveat={p.caveat} /><Notices paper={p} /></p></li>;
}
