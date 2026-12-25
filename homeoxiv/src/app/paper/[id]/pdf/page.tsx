import { ArrowLeft, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound, redirect } from "next/navigation";
import { Abstract } from "@/components/abstract";
import { Record, Row, Authors, Topics } from "@/components/details";
import { Discussion } from "@/components/discussion";
import { Figures } from "@/components/figures";
import { FollowSheet } from "@/components/follow";
import { Publisher } from "@/components/page-head";
import { Panels, ToDetails, ToFollow } from "@/components/panels";
import { PaperActions } from "@/components/paper-actions";
import { PaperLine } from "@/components/paper-card";
import { PdfReader } from "@/components/pdf-reader";
import { followState } from "@/components/people";
import { Notes, ReadingTools } from "@/components/notes";
import { QuotingProvider } from "@/components/quoting";
import { SummaryBlock } from "@/components/summary";
import { catalog } from "@/lib/catalog";
import { citeKey, textForms } from "@/lib/cite";
import { figuresOf } from "@/lib/figures";
import { canUseAccounts, isAway, liveDb } from "@/lib/live";
import { authorHref, institutionHref, paperHref, param } from "@/lib/format";
import { NO_THREAD, threadAt } from "@/lib/params";
import { notesOn } from "@/lib/notes";
import { pageIn } from "@/lib/pdf-links";
import { activityOf, NO_ACTIVITY, pdfMarks, thread } from "@/lib/social";
import type { Paper } from "@/lib/types";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ comment?: string | string[]; thread?: string | string[]; note?: string | string[]; page?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await catalog.get(param((await params).id));
  return { title: p ? `PDF: ${p.title}` : "Paper not found", robots: { index: false } };
}

/** The first of the authors or the institutions, and a way to the rest. */
const First = ({ items, href, what }: { items: { id: string; name: string }[]; href: (id: string) => string; what: string }) => items.length > 0 && <span className="flex min-w-0 items-baseline gap-1.5"><Link href={href(items[0].id)} className="name finger truncate">{items[0].name}</Link>{items.length > 1 && <ToDetails label={`${items.length - 1} more ${what}`}>+{items.length - 1}</ToDetails>}</span>;

/** Two lines, because the reader came for the PDF. What does not fit is in the details, one press away. */
const Head = ({ paper: p, children }: { paper: Paper; children: React.ReactNode }) => <header data-paper-head className="pt-1 pb-0.5">
  <div className="flex items-center gap-x-2">
    <Link href={paperHref(p.id)} className="quiet -ml-2 shrink-0 px-2" aria-label="Back to the paper's page" title="Back to the paper's page"><ArrowLeft size={18} aria-hidden /></Link>
    <h1 title={p.title} className="min-w-0 flex-1 font-display text-base leading-snug font-semibold max-md:line-clamp-2 md:truncate md:text-lg">{p.title}</h1>
    {children}
  </div>
  <div className="flex flex-wrap items-baseline gap-x-4 text-sm text-muted md:flex-nowrap">
    <div className="flex min-w-0 flex-1 items-baseline gap-x-4 text-soft max-md:basis-full"><First items={p.authors} href={authorHref} what="authors" /><span className="contents max-sm:hidden"><First items={p.institutions} href={institutionHref} what="institutions" /></span><span className="shrink-0 text-muted max-lg:hidden">{p.publishedAt.slice(0, 4)}</span><ToDetails label="Details of this paper">Details</ToDetails></div>
    <Publisher className="md:shrink-0" />
  </div>
  {p.retractedTrial && <p className="mt-1 text-sm"><strong className="text-warn">Another report of this trial was retracted.</strong> <Link className="link" href={paperHref(p.id)}>See the note on this paper&apos;s page</Link>.</p>}
</header>;

export default async function PdfPage({ params, searchParams }: Props) {
  const p = await catalog.get(param((await params).id));
  if (!p) notFound();
  if (!p.pdfUrl) redirect(paperHref(p.id)); // the layout has seen to this already
  const [db, me, away, open] = await Promise.all([liveDb(), getViewer(), isAway(), canUseAccounts()]), src = `/api/pdf/${encodeURIComponent(p.id)}`, name = `${citeKey(p)}.pdf`;
  const query = await searchParams, at = threadAt(query);
  const [discussion, marks, activity, notes, related, { mine }] = await Promise.all([db ? thread(db, p.id, me?.id ?? null, at) : NO_THREAD, db ? pdfMarks(db, p.id) : [], activityOf(db, me?.id, [p.id]), db && me ? notesOn(db, me.id, p) : [], catalog.related(p, 5), followState()]);
  const note = notes.find((n) => n.id === query.note), from = discussion.items.find((c) => c.id === at.focus && c.anchor === "pdf") ?? (note?.anchor === "pdf" ? note : undefined);
  // A page in the address is where the reader was last, so it comes before the place of the comment or note that brought them.
  const page = pageIn(query.page), start = from && (!page || page === from.page) ? { page: from.page, quote: from.quote, nth: "nth" in from ? from.nth : 0 } : page ? { page, quote: null } : null;
  const figures = figuresOf(p), follow = p.authors.length + p.institutions.length > 0;
  const details = <div className="space-y-6">
    <div className="space-y-3"><h2 className="font-display text-lg leading-snug font-semibold">{p.title}</h2>{follow && <ToFollow className="btn btn-follow lg:hidden"><UserPlus size={15} aria-hidden />Follow authors and institutions</ToFollow>}</div>
    <Record paper={p}>
      {p.authors.length > 0 && <Row name={p.authors.length > 1 ? "Authors" : "Author"}><span className="pointer-coarse:leading-11"><Authors paper={p} first={10} /></span></Row>}
      <Row name="File"><a className="link" href={p.pdfUrl}>Open the file</a> or <a className="link" href={src} download={name}>download it</a></Row>
    </Record>
    {p.topics.length > 0 && <section aria-labelledby="topics-title"><h2 id="topics-title" className="rail-title">Topics</h2><Topics paper={p} /></section>}
    {related.length > 0 && <section aria-labelledby="related-title"><h2 id="related-title" className="font-display text-lg font-semibold">Related papers</h2><ul>{related.map((r) => <PaperLine key={r.id} paper={r} />)}</ul></section>}
  </div>;
  return (
    <QuotingProvider>
      <div data-paper-page={p.id} data-wide>
      <Head paper={p}><FollowSheet className="max-lg:hidden" authors={p.authors.map(({ id, name }) => ({ id, name }))} places={p.institutions.map(({ id, name }) => ({ id, name }))} mine={mine} signedIn={!!me} /><PaperActions bibtex="max-xl:hidden" paper={p} activity={activity.get(p.id) ?? NO_ACTIVITY} signedIn={!!me} /></Head>
      <Panels start={note ? "notes" : at.focus || at.page > 1 ? "discussion" : "summary"} front={from || page ? "pdf" : note ? "notes" : at.focus || at.page > 1 ? "discussion" : "pdf"} count={discussion.count} noteCount={notes.length}
        pdf={<PdfReader paperId={p.id} src={src} file={p.pdfUrl} name={name} start={start} marks={marks} notes={notes} />}
        summary={<SummaryBlock paper={p} />} abstract={<Abstract paper={p} small />} figures={figures.length > 0 && <Figures items={figures} canComment={open} beside />} notes={me ? <Notes paperId={p.id} notes={notes} inPdf /> : null} details={details}
        discussion={<Discussion paperId={p.id} thread={discussion} viewer={{ open, away, signedIn: !!me, isAdmin: !!me?.isAdmin, suspended: me?.suspended }} inPdf />} />
      </div>
      <ReadingTools paperId={p.id} notes={notes} signedIn={!!me} open={open} texts={textForms(p)} />
    </QuotingProvider>
  );
}
