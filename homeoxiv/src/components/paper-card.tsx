import { FileText, MessageSquare } from "lucide-react";
import Link from "@/components/link";
import type { Card } from "@/lib/catalog";
import type { Term } from "@/lib/find";
import { authorHref, day, institutionHref, num, paperHref, plural, shortJournal } from "@/lib/format";
import { NO_ACTIVITY, type Activity } from "@/lib/social";
import { CAVEATS, caveatsIn, isPlain, OUTCOMES, studyLabel, TOPIC_BY_ID, underRetraction, type Caveat, type Outcome } from "@/lib/taxonomy";
import type { Paper } from "@/lib/types";
import { StarButton } from "./client";
import { CardFigure } from "./card-figure";
import { StudyTag } from "./cover";
import { Marked } from "./marked";
import { CiteMenu, CopyLink } from "./share";
import { StudyTile } from "./tile";
import { besideFigure } from "@/lib/card";

export function Notices({ paper: p }: { paper: Pick<Paper, "isRetracted" | "isPreprint" | "aboutHomeopathy"> & { retractedTrial?: unknown } }) {
  return <>
    {p.isRetracted && <strong className="rounded bg-warn px-1.5 py-0.5 text-paper">Retracted</strong>}
    {!!p.retractedTrial && <span className="chip chip-warn">A report of this trial was retracted</span>}
    {p.isPreprint && <span className="chip">Preprint, not peer reviewed</span>}
    {p.aboutHomeopathy === false && <span className="chip" title="Homeopathy is in the abstract, but not in the title, journal, keywords or subject headings">Only mentions homeopathy</span>}
  </>;
}

export const SampleChip = ({ n, analysed }: { n: number | null | undefined; /** Only those whose results were analysed. */ analysed?: boolean }) => (n ? <span className="chip tabular-nums" title={`${analysed ? "People whose results were analysed. More may have taken part" : "People who took part, or who were randomised"}. Read from the paper by AI`}>n = {num(n)}{analysed && " analysed"}</span> : null);

/** Shown beside the study type, because without a comparison a change cannot be put down to the treatment. */
export const AloneChip = () => <span className="chip text-warn">No comparison group</span>;

/** What a reader should know about a randomised trial before its result: all that applies, and the same for every result. */
export const CaveatChips = ({ caveats }: { caveats: Caveat[] }) => <>{caveats.map((c) => <span key={c} className="chip" title={`${CAVEATS[c].note}. Read from the paper by AI`}>{CAVEATS[c].label}</span>)}</>;

/** Where a search found a paper, when that is not its abstract. */
const FOUND = { funding: "funding", conflicts: "conflicts of interest", summary: "AI summary" };

/** Who has a stake in the medicine, before anybody opens the paper. The same whatever it found. Its page says which company, and how. */
export const MakerChip = ({ company }: { company?: boolean }) => (company ? <span className="chip" title="The record names a company that makes or sells homeopathic or anthroposophic medicines, a company of the same group, or a pharmacy, shop or clinic that sells them: as a funder, as the source of the medicine or of the samples, as an author's address, or in what an author declares. The paper's page says which">Remedy company</span> : null);

/** In one plain colour whatever the result, an unclear one too, and always beside the study type, so that it never looks like a verdict of ours. */
export const ResultChip = ({ result }: { result: Outcome | null | undefined }) => (result ? <span className="chip" title={result === "unclear" ? "The authors found too little to tell, or the source does not say how the groups compared. Read from the paper by AI" : "What the authors reported for their main outcome, read from the paper by AI. It does not say whether the treatment works"}>{OUTCOMES[result].label}</span> : null);

/** What the drawing of a study says, where there is no drawing. */
const Facts = ({ paper: p }: { paper: Card }) => <>{p.alone && <AloneChip />}<CaveatChips caveats={caveatsIn(p)} />{besideFigure(p).map((t) => <span key={t} className="chip">{t}</span>)}<ResultChip result={p.result} /><SampleChip n={p.participants} analysed={p.analysed} /></>;

/** `terms` are the words of a search, which are marked where they appear. */
export function PaperCard({ paper: p, activity = NO_ACTIVITY, signedIn, terms, at }: { paper: Card; activity?: Activity; signedIn: boolean; terms?: Term[]; /** In a list of the papers of one institution, that one is named and not the first address of the paper. */ at?: { id: string; name: string } | null }) {
  const more = p.authorCount - p.authors.length, text = p.blurb, href = paperHref(p.id), place = at ?? p.places[0], topics = (p.topics ?? []).flatMap((t) => TOPIC_BY_ID.get(t) ?? []), most = p.figure ? 1 : 2;
  // The facts of the study stand on its drawing. Where a figure of the paper takes that place, they stand beside the study type.
  return (
    <article data-paper={p.id} className="border-b border-rule py-3 sm:grid sm:grid-cols-[minmax(0,1fr)_9.5rem] sm:gap-x-6 sm:py-2.5">
      <div className="min-w-0 sm:col-start-1 sm:row-start-1">
        <div className="mb-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-note text-muted sm:flex-nowrap sm:items-start sm:justify-between sm:gap-x-5"><p className="flex min-h-6 max-w-full min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <StudyTag type={p.studyType} label={studyLabel(p.studyType, p.alone)} plain={isPlain(p)} mark={!!p.figure} />{p.figure && <Facts paper={p} />}<MakerChip company={p.company} /><span className="max-w-full truncate sm:max-w-88" title={p.journal}><time dateTime={p.publishedAt}>{day(p.publishedAt)}</time>, {shortJournal(p.journal)}</span>{p.citedBy > 0 && <span>Cited by {num(p.citedBy)}</span>}<Notices paper={p} />
        </p>{topics.length > 0 && <p className="min-w-24 shrink-[9999] truncate text-right leading-6 max-sm:hidden pointer-coarse:leading-11">{topics.slice(0, most).map((t, i) => <span key={t.id}>{i > 0 && ", "}<Link href={`/topic/${t.id}`} className="name font-medium pointer-coarse:py-3.5">{t.name}</Link></span>)}{topics.length > most && ` +${topics.length - most}`}</p>}</div>
      </div>
      <h2 className="mt-1 font-display text-lg leading-[1.3] font-semibold [text-wrap:wrap] sm:col-start-1 sm:row-start-2 sm:mt-0"><Link href={href} className={`hover:text-green pointer-coarse:py-2.5 ${p.isRetracted ? "line-through decoration-warn decoration-1" : ""}`}><Marked text={p.title} terms={terms} /></Link></h2>
      {/* Beside the words on a wide screen, and a strip under the title on a phone, where the title has the whole width. */}
      {/* Plain <img>: the files are already small and sit on a public CDN-backed bucket. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="relative max-sm:mt-2 max-sm:mb-1.5 sm:col-start-2 sm:row-span-3 sm:row-start-1">{p.figure ? <CardFigure src={p.figure}><StudyTile paper={p} /></CardFigure> : <StudyTile paper={p} />}<Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0" /></div>
      <div className="min-w-0 sm:col-start-1 sm:row-start-3">
        {/* A summary is shown whole at every width, because its last words are usually the result or a limit. */}
        {text && <p className={`mt-1 max-w-[58rem] text-soft ${text.label === "AI summary" ? "font-read text-base leading-[1.4]" : "line-clamp-3 text-sm sm:line-clamp-2"}`}>{text.label && <span className="mr-2 font-sans text-note font-semibold text-ink">{text.label}</span>}<Marked text={text.text} terms={terms} /></p>}
        {p.sample && <p className="mt-1 text-sm text-muted"><span className="font-semibold">Sample:</span> {p.sample}</p>}
        {p.match && <p className="mt-1 line-clamp-2 text-sm text-muted"><span className="font-semibold">Found in the {p.matchIn ? FOUND[p.matchIn] : "abstract"}:</span> <Marked text={p.match} terms={terms} /></p>}
        <div className="mt-1.5 sm:mt-0.5 sm:-mb-1 sm:flex sm:items-center sm:gap-4">
        {/* On a phone the authors have a line of their own, so a long institution never takes their room. The institution takes its room for a finger from above, the authors from both sides, and the buttons below them from beneath their icons. */}
        <p className="-my-1 py-1 max-sm:relative max-sm:z-[2] text-note text-muted max-sm:text-sm sm:min-w-0 sm:flex-1 sm:truncate">
          {place && <span className="max-sm:block max-sm:truncate max-sm:-mt-7 max-sm:pt-7"><Link href={institutionHref(place.id)} className="name py-1 font-semibold text-soft max-sm:pt-7"><Marked text={place.name} terms={terms} /></Link>{p.placeCount > 1 && ` +${num(p.placeCount - 1)}`}{p.authors.length > 0 && <span aria-hidden className="mx-1.5 text-rule-strong max-sm:hidden">/</span>}</span>}
          {p.authors.length > 0 && <span className="max-sm:block max-sm:truncate max-sm:-mt-1 max-sm:-mb-3.5 max-sm:pt-3 max-sm:pb-3.5">{p.authors.map((a, i) => <span key={a.id}>{i > 0 && ", "}<Link href={authorHref(a.id)} className="name py-1 max-sm:pt-3 max-sm:pb-3.5"><Marked text={a.name} terms={terms} /></Link></span>)}{more > 0 && ` +${num(more)}`}</span>}
        </p>
        {/* Above the authors while it says something of its own, such as how to sign in. */}
        <div className="card-icons relative z-[1] -ml-2 flex shrink-0 items-center gap-x-0.5 text-note text-muted has-[[role=alert]]:z-[3]">
          {(!underRetraction(p) || activity.starred) && <StarButton id={p.id} count={activity.stars} initial={activity.starred} signedIn={signedIn} />}
          <Link href={`${href}#discussion`} data-discuss className="quiet" title={activity.comments ? "Read the discussion" : "Comment"} aria-label={activity.comments ? `Discussion, ${plural(activity.comments, "comment")}` : "Comment"}><MessageSquare size={15} aria-hidden />{activity.comments > 0 && <span className="tabular-nums">{num(activity.comments)}</span>}</Link>
          <CiteMenu small id={p.id} retracted={p.isRetracted} trial={!!p.retractedTrial} />
          <CopyLink path={href} />
          {p.hasPdf && <Link href={`${href}/pdf`} data-pdf className="quiet shrink-0" title="Read the PDF here"><FileText size={15} aria-hidden />PDF</Link>}
          {topics[0] && <Link href={`/topic/${topics[0].id}`} className="name ml-auto min-w-0 truncate pb-7 pl-3 leading-4 font-medium max-[22.5rem]:hidden sm:hidden">{topics[0].name}</Link>}
        </div>
        </div>
      </div>
    </article>
  );
}

/** Beside another paper: enough to choose from without opening each. */
export function PaperLine({ paper: p }: { paper: Card }) {
  const who = p.authors[0], place = p.places[0];
  return <li data-other className="border-b border-rule py-3 last:border-0">
    <Link href={paperHref(p.id)} className={`block font-display leading-snug font-medium hover:text-green pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center ${p.isRetracted ? "line-through decoration-warn decoration-1" : ""}`}>{p.title}</Link>
    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-note text-muted"><span>{studyLabel(p.studyType, p.alone)}, {p.publishedAt.slice(0, 4)}</span><Facts paper={p} /><MakerChip company={p.company} /><Notices paper={p} /></p>
    {p.blurb && <p className={`mt-1 text-soft ${p.blurb.label === "AI summary" ? "font-read text-base leading-[1.4]" : "line-clamp-2 text-sm"}`}>{p.blurb.label && <span className="mr-2 font-sans text-note font-semibold text-ink">{p.blurb.label}</span>}{p.blurb.text}</p>}
    {(who || place) && <p className="mt-1 flex text-note text-muted pointer-coarse:leading-11">{who && <span className={place ? "shrink-0" : ""}><Link href={authorHref(who.id)} className="name pointer-coarse:py-3.5">{who.name}</Link>{p.authorCount > 1 && ` +${num(p.authorCount - 1)}`}{place && <span aria-hidden className="mx-1.5 text-rule-strong">/</span>}</span>}{place && <span className="min-w-0 truncate"><Link href={institutionHref(place.id)} className="name pointer-coarse:py-3.5">{place.name}</Link></span>}</p>}
  </li>;
}
