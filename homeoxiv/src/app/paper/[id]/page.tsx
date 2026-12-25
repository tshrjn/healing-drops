import { ExternalLink, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Chat } from "@/components/chat";
import { Publisher } from "@/components/page-head";
import { PaperActions } from "@/components/paper-actions";
import { StudyTag } from "@/components/cover";
import { Discussion } from "@/components/discussion";
import { Figures } from "@/components/figures";
import { FollowSheet } from "@/components/follow";
import { NO_THREAD, threadAt } from "@/lib/params";
import { AloneChip, CaveatChip, Notices, PaperLine, ResultChip, SampleChip } from "@/components/paper-card";
import { More } from "@/components/more";
import { Notes, ReadingTools } from "@/components/notes";
import { followState } from "@/components/people";
import { Quotable, QuotingProvider } from "@/components/quoting";
import { SectionBar, type Section } from "@/components/section-bar";
import { SummaryBlock } from "@/components/summary";
import { db } from "@/db";
import { description as describe } from "@/lib/blurb";
import { catalog } from "@/lib/catalog";
import { accountsOpen } from "@/auth/config";
import { CHAT_DAILY_LIMIT, chatEnabled } from "@/lib/env";
import { figuresOf } from "@/lib/figures";
import { authorHref, day, doiHref, institutionHref, num, paperHref, param } from "@/lib/format";
import { notesOn } from "@/lib/notes";
import { activityOf, NO_ACTIVITY, thread } from "@/lib/social";
import { caveatOf, isPlain, noComparison, resultOf, studyLabel, TOPIC_BY_ID } from "@/lib/taxonomy";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ thread?: string | string[]; comment?: string | string[] }> };
const load = cache(async (id: string) => catalog.get(param(id)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).id);
  if (!p) return { title: "Paper not found" };
  const description = describe(p);
  const title = `${p.isRetracted ? "[Retracted] " : ""}${p.title}`;
  // The citation_ tags are what Google Scholar and reference managers read.
  const cite: Record<string, string | string[]> = { citation_title: title, citation_author: p.authors.map((a) => a.name), citation_publication_date: p.publishedAt.replaceAll("-", "/"), citation_journal_title: p.journal };
  for (const [k, v] of Object.entries({ citation_doi: p.doi, citation_pmid: p.pmid, citation_volume: p.volume, citation_issue: p.issue })) if (v) cite[k] = v;
  return { title, description, alternates: { canonical: paperHref(p.id) }, openGraph: { type: "article", title, description, publishedTime: p.publishedAt }, other: cite };
}

export default async function PaperPage({ params, searchParams }: Props) {
  const p = await load((await params).id);
  if (!p) notFound();
  const me = await getViewer();
  const [report, related, discussion, activity, notes, { mine }] = await Promise.all([p.retractedTrial ? catalog.get(p.retractedTrial.report) : null, catalog.related(p, 5), db ? thread(db, p.id, me?.id ?? null, threadAt(await searchParams)) : NO_THREAD, activityOf(db, me?.id, [p.id]), db && me ? notesOn(db, me.id, p) : [], followState()]);
  const readers = activity.get(p.id) ?? NO_ACTIVITY, alone = noComparison(p), caveat = caveatOf(p);
  const institutions = new Map(p.institutions.map((i, n) => [i.id, n + 1]));
  const source = p.doi ? doiHref(p.doi) : p.sourceUrl;
  const Authors = ({ from, to }: { from: number; to?: number }) => <>{p.authors.slice(from, to).map((a, i) => <span key={a.id}>{from + i > 0 && ", "}<Link href={authorHref(a.id)} className="name pointer-coarse:py-3.5">{a.name}</Link>{p.institutions.length > 1 && a.institutionIds.some((x) => institutions.has(x)) && <sup className="ml-0.5 text-muted">{a.institutionIds.map((x) => institutions.get(x)).filter(Boolean).join(",")}</sup>}</span>)}</>;
  const place = (i: (typeof p.institutions)[number], n: number) => <span key={i.id}>{p.institutions.length > 1 && <sup className="mr-0.5 text-muted">{n + 1}</sup>}<Link href={institutionHref(i.id)} className="name pointer-coarse:py-3.5">{i.name}{i.country && !i.name.includes(i.country) && `, ${i.country}`}</Link></span>;
  const figures = figuresOf(p), followed = <FollowSheet authors={p.authors.map(({ id, name }) => ({ id, name }))} places={p.institutions.map(({ id, name }) => ({ id, name }))} mine={mine} signedIn={!!me} />;
  const sections: Section[] = [{ id: "summary", label: p.summary ? "Summary" : "At a glance" }, { id: "abstract", label: "Abstract", right: true, beside: true }, ...(figures.length ? [{ id: "figure", label: figures.length > 1 ? "Figures" : "Figure", right: true }] : []), ...(me ? [{ id: "notes", label: notes.length ? `Your notes ${num(notes.length)}` : "Your notes" }] : []), { id: "discussion", label: discussion.count ? `Discussion ${num(discussion.count)}` : "Discussion" }, ...(related.length ? [{ id: "related", label: "Related", right: true }] : [])];
  const abstract = <Quotable anchor="abstract" className="max-w-[70ch] space-y-3 leading-relaxed">{p.abstract.map((s, i) => <p key={i}>{s.label && <strong className="font-bold">{s.label}. </strong>}{s.text}</p>)}</Quotable>;
  const details: [string, React.ReactNode][] = [
    ["Journal", [p.journal, p.volume && `${p.volume}${p.issue ? `(${p.issue})` : ""}`, p.pages].filter(Boolean).join(", ")], ["Published", day(p.publishedAt)],
    ...(p.institutions.length ? [[p.institutions.length > 1 ? "Institutions" : "Institution", <ul key="i">{p.institutions.map((i, n) => <li key={i.id} className="pointer-coarse:leading-11">{place(i, n)}</li>)}</ul>]] as [string, React.ReactNode][] : []),
    ...(p.doi ? [["DOI", <a key="d" className="link break-all" href={source}>{p.doi}</a>]] as [string, React.ReactNode][] : []),
    ...(p.pmid ? [["PubMed", <a key="p" className="link" href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`}>{p.pmid}</a>]] as [string, React.ReactNode][] : []),
    ["Licence", p.license ?? (p.isOpenAccess ? "Open access, licence not stated" : "All rights reserved, or not stated")],
    ...(p.citedBy > 0 ? [["Cited by", `${num(p.citedBy)} (Europe PMC)`]] as [string, React.ReactNode][] : []),
  ];
  return (
    <QuotingProvider>
      <article data-paper-page>
        <header className="pt-3 pb-1 sm:pt-7 sm:pb-3">
          {p.isRetracted && <p role="note" className="mb-5 rounded-xl border-2 border-warn bg-warn-soft px-4 py-3"><strong className="text-warn">This paper has been retracted.</strong> The journal has withdrawn it, so its results should not be relied on or cited as evidence. {p.retractionNotice ? <a className="link" href={p.retractionNotice.url}>Read the retraction notice</a> : <a className="link" href={source}>See the original record</a>}.</p>}
          {p.retractedTrial && report && <p role="note" className="mb-5 rounded-xl border border-warn bg-warn-soft px-4 py-3"><strong className="text-warn">Another report of this trial was retracted.</strong> Both belong to the trial registered as {p.retractedTrial.number}. Read <Link className="link" href={paperHref(report.id)}>{report.isRetracted ? "the retracted report and its notice" : "the retraction notice"}</Link> before you rely on this one.</p>}
          <p className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted sm:mb-1.5"><span className="flex max-w-full"><span className="truncate">{p.journal}</span><span className="shrink-0">, {day(p.publishedAt)}</span></span><Notices paper={{ ...p, retractedTrial: null }} /></p>
          <h1 className={`max-w-[34ch] font-display text-[1.375rem] leading-[1.22] font-semibold sm:max-w-[46ch] sm:text-[2.125rem] ${p.isRetracted ? "line-through decoration-warn decoration-2" : ""}`}>{p.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:mt-3"><StudyTag large type={p.studyType} label={studyLabel(p.studyType, alone)} plain={isPlain({ ...p, alone, caveat })} />{alone && <AloneChip />}<CaveatChip caveat={caveat} /><ResultChip result={resultOf(p)} /><SampleChip n={p.summary?.participants} /></p>
          {/* A phone shows three names and the first institution. */}
          <div className="mt-1 sm:hidden pointer-coarse:leading-11">
            {p.authors.length > 0 && <p><Authors from={0} to={3} />{p.authors.length > 3 && <More label={`and ${num(p.authors.length - 3)} more`}><Authors from={3} /></More>}</p>}
            {p.institutions.length > 0 && <p className="text-sm text-soft pointer-coarse:leading-11">{place(p.institutions[0], 0)}{p.institutions.length > 1 && <More label={`+${num(p.institutions.length - 1)}`} about="institutions">{p.institutions.slice(1).map((i, n) => <span key={i.id} className="block">{place(i, n + 1)}</span>)}</More>}</p>}
          </div>
          <div className="mt-3 max-sm:hidden">
            {p.authors.length > 0 && <p className="max-w-[90ch] pointer-coarse:leading-11"><Authors from={0} to={10} />{p.authors.length > 10 && <More label={`and ${num(p.authors.length - 10)} more`}><Authors from={10} /></More>}</p>}
            {p.institutions.length > 0 && <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-soft pointer-coarse:leading-11">{p.institutions.map(place)}</p>}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:mt-4">
            {p.pdfUrl && <Link href={`${paperHref(p.id)}/pdf`} data-pdf className="btn btn-main"><FileText size={15} aria-hidden />Read PDF</Link>}
            {followed}
            <a href={p.fullTextUrl ?? source} className={p.pdfUrl || p.isRetracted ? "quiet min-h-9 text-soft" : "btn btn-main"}><ExternalLink size={15} aria-hidden />{p.fullTextUrl ? "Free full text" : "View at source"}</a>
            <PaperActions paper={p} activity={readers} signedIn={!!me} />
          </div>
          <Publisher className="mt-3" />
        </header>
        <SectionBar sections={sections} />
        {/* Two columns that run on past each other. On a phone they become one, with the details of the record last. */}
        <div className="grid grid-cols-1 items-start gap-x-10 gap-y-9 pt-3 sm:pt-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
          <SummaryBlock paper={p} />
          <div className="max-lg:contents lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:space-y-9 lg:pt-5">
            <section id="abstract" aria-labelledby="abstract-title">
              <h2 id="abstract-title" className="mb-2 font-display text-xl font-semibold">{p.isRetracted ? "Abstract of the retracted paper" : p.abstractIsExcerpt ? "Abstract, excerpt" : "Original abstract"}</h2>
              {!p.abstract.length ? <p className="text-soft">The source record has no abstract.</p> : p.isRetracted ? <details><summary className="btn list-none">Show the abstract of this retracted paper</summary><div className="mt-3">{abstract}</div></details> : abstract}
              {p.abstractIsExcerpt && <p className="mt-3 text-sm"><a className="link" href={p.sourceUrl}>Read the whole abstract at the source</a></p>}
            </section>
            {figures.length > 0 && <Figures items={figures} canComment={accountsOpen} />}
            <section aria-labelledby="details-title" className="max-lg:order-3"><h2 id="details-title" className="mb-1 font-display text-xl font-semibold">Details</h2><dl className="text-sm">{details.map(([k, v]) => <div key={k} className="border-t border-rule py-2 first:border-0 sm:grid sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-4"><dt className="font-bold">{k}</dt><dd className="min-w-0 break-words text-soft">{v}</dd></div>)}</dl></section>
            {p.topics.length > 0 && <section aria-labelledby="topics-title" className="max-lg:order-3"><h2 id="topics-title" className="rail-title">Topics</h2><ul className="flex flex-wrap gap-2">{p.topics.map((t) => TOPIC_BY_ID.get(t) && <li key={t}><Link href={`/topic/${t}`} className="btn">{TOPIC_BY_ID.get(t)!.name}</Link></li>)}</ul></section>}
            {related.length > 0 && <section id="related" className="max-lg:order-2" aria-labelledby="related-title"><h2 id="related-title" className="font-display text-xl font-semibold">Related papers</h2><ul>{related.map((r) => <PaperLine key={r.id} paper={r} />)}</ul></section>}
          </div>
          <div className="min-w-0 space-y-10 max-lg:order-1 lg:col-start-1">
            {chatEnabled && !p.isRetracted && <Chat paperId={p.id} signedIn={!!me} limit={CHAT_DAILY_LIMIT} />}
            {me && <Notes paperId={p.id} notes={notes} />}
            <Discussion paperId={p.id} thread={discussion} viewer={{ open: accountsOpen, signedIn: !!me, isAdmin: !!me?.isAdmin, suspended: me?.suspended }} />
          </div>
        </div>
      </article>
      {accountsOpen && <ReadingTools paperId={p.id} notes={notes} signedIn={!!me} />}
    </QuotingProvider>
  );
}
