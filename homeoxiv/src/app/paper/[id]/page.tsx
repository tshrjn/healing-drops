import { ExternalLink, FileText } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Chat } from "@/components/chat";
import { CiteMenu, ShareButton, StarButton } from "@/components/client";
import { StudyTag } from "@/components/cover";
import { Discussion } from "@/components/discussion";
import { Notices, PaperLine, SampleChip } from "@/components/paper-card";
import { CommentOnFigure, Quotable, QuotingProvider, SelectionButton } from "@/components/quoting";
import { SummaryBlock } from "@/components/summary";
import { db } from "@/db";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { ama, apa, bibtex, ris } from "@/lib/cite";
import { accountsOpen } from "@/auth/config";
import { CHAT_DAILY_LIMIT, chatEnabled } from "@/lib/env";
import { authorHref, day, institutionHref, num, paperHref, param } from "@/lib/format";
import { starredAmong, thread } from "@/lib/social";
import { STUDY_TYPES, TOPIC_BY_ID } from "@/lib/taxonomy";
import { NOTE_BY_PMID } from "@/reference/data";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => catalog.get(param(id)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).id);
  if (!p) return { title: "Paper not found" };
  const text = p.summary?.tldr ?? p.abstract[0]?.text ?? BRAND.description;
  const description = text.length > 200 ? `${text.slice(0, 197).trimEnd()}...` : text;
  const title = `${p.isRetracted ? "[Retracted] " : ""}${p.title}`;
  // The citation_ tags are what Google Scholar and reference managers read.
  const cite: Record<string, string | string[]> = { citation_title: p.title, citation_author: p.authors.map((a) => a.name), citation_publication_date: p.publishedAt.replaceAll("-", "/"), citation_journal_title: p.journal };
  for (const [k, v] of Object.entries({ citation_doi: p.doi, citation_pmid: p.pmid, citation_volume: p.volume, citation_issue: p.issue })) if (v) cite[k] = v;
  return { title, description, alternates: { canonical: paperHref(p.id) }, openGraph: { type: "article", title, description, publishedTime: p.publishedAt }, other: cite };
}

export default async function PaperPage({ params }: Props) {
  const p = await load((await params).id);
  if (!p) notFound();
  const me = await getViewer();
  const [related, comments, starred] = await Promise.all([catalog.related(p, 5), db ? thread(db, p.id, me?.id ?? null) : [], db && me ? starredAmong(db, me.id, [p.id]) : null]);
  const institutions = new Map(p.institutions.map((i, n) => [i.id, n + 1]));
  const source = p.doi ? `https://doi.org/${p.doi}` : p.sourceUrl;
  const Authors = ({ from, to }: { from: number; to?: number }) => <>{p.authors.slice(from, to).map((a, i) => <span key={a.id}>{from + i > 0 && ", "}<Link href={authorHref(a.id)} className="hover:text-green hover:underline">{a.name}</Link>{p.institutions.length > 1 && a.institutionIds.some((x) => institutions.has(x)) && <sup className="ml-0.5 text-muted">{a.institutionIds.map((x) => institutions.get(x)).filter(Boolean).join(",")}</sup>}</span>)}</>;
  const details: [string, React.ReactNode][] = [
    ["Journal", [p.journal, p.volume && `${p.volume}${p.issue ? `(${p.issue})` : ""}`, p.pages].filter(Boolean).join(", ")], ["Published", day(p.publishedAt)],
    ...(p.doi ? [["DOI", <a key="d" className="link break-all" href={source}>{p.doi}</a>]] as [string, React.ReactNode][] : []),
    ...(p.pmid ? [["PubMed", <a key="p" className="link" href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`}>{p.pmid}</a>]] as [string, React.ReactNode][] : []),
    ["Licence", p.license ?? (p.isOpenAccess ? "Open access, licence not stated" : "All rights reserved, or not stated")],
    ...(p.citedBy > 0 ? [["Cited by", `${num(p.citedBy)} (Europe PMC)`]] as [string, React.ReactNode][] : []),
    ["Funding", p.funding ?? <span className="text-muted">The record we hold does not state it.</span>], ["Conflicts of interest", p.conflicts ?? <span className="text-muted">The record we hold does not state them.</span>],
  ];
  return (
    <QuotingProvider>
      <article data-paper-page>
        <header className="pt-6 pb-5 sm:pt-8">
          {p.isRetracted && <p role="note" className="mb-5 rounded-xl border-2 border-warn bg-warn-soft px-4 py-3"><strong className="text-warn">This paper has been retracted.</strong> The journal has withdrawn it, so its results should not be relied on or cited as evidence. <a className="link" href={source}>Read the notice at the journal</a>.</p>}
          <p className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"><StudyTag type={p.studyType} label={STUDY_TYPES[p.studyType].label} /><SampleChip n={p.summary?.participants} /><span>{p.journal}, {day(p.publishedAt)}</span><Notices paper={p} /></p>
          <h1 className={`max-w-[34ch] font-display text-[1.625rem] leading-[1.2] font-semibold sm:max-w-[46ch] sm:text-[2.125rem] ${p.isRetracted ? "line-through decoration-warn decoration-2" : ""}`}>{p.title}</h1>
          {p.authors.length > 0 && <p className="mt-3 max-w-[90ch]"><Authors from={0} to={10} />{p.authors.length > 10 && <details className="inline"><summary className="link ml-1 inline list-none">and {num(p.authors.length - 10)} more</summary><Authors from={10} /></details>}</p>}
          {p.institutions.length > 0 && <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-soft">{p.institutions.map((i, n) => <li key={i.id}>{p.institutions.length > 1 && <sup className="mr-0.5 text-muted">{n + 1}</sup>}<Link href={institutionHref(i.id)} className="hover:text-green hover:underline">{i.name}{i.country && !i.name.includes(i.country) && `, ${i.country}`}</Link></li>)}</ul>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {p.pdfUrl && <Link href={`${paperHref(p.id)}/pdf`} className="btn btn-main"><FileText size={15} aria-hidden />Read PDF</Link>}
            <a href={p.fullTextUrl ?? source} className={`btn ${p.pdfUrl ? "" : "btn-main"}`}><ExternalLink size={15} aria-hidden />{p.fullTextUrl ? "Free full text" : "View at source"}</a>
            <StarButton big id={p.id} count={p.stars} initial={!!starred?.has(p.id)} signedIn={!!me} />
            {p.pmid && NOTE_BY_PMID.has(p.pmid) && <Link href={`/notes/${NOTE_BY_PMID.get(p.pmid)!.id}`} className="btn">In plain words</Link>}
            <CiteMenu apa={apa(p)} ama={ama(p)} bibtex={bibtex(p)} ris={ris(p)} /><ShareButton path={paperHref(p.id)} title={p.title} />
          </div>
        </header>
        <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <SummaryBlock paper={p} />
          <div className="space-y-8 lg:pt-5">
            <section aria-labelledby="abstract-title">
              <h2 id="abstract-title" className="mb-2 font-display text-xl font-semibold">{p.abstractIsExcerpt ? "Abstract, excerpt" : "Original abstract"}</h2>
              {p.abstract.length ? <Quotable anchor="abstract" className="max-w-[70ch] space-y-3 font-read text-[1.0625rem] leading-relaxed">{p.abstract.map((s, i) => <p key={i}>{s.label && <strong className="font-sans text-[0.9375rem] font-bold">{s.label}. </strong>}{s.text}</p>)}</Quotable> : <p className="text-soft">The source record has no abstract.</p>}
              {p.abstractIsExcerpt && <p className="mt-3 text-sm"><a className="link" href={p.sourceUrl}>Read the whole abstract at the source</a></p>}
            </section>
            {p.figure && <figure data-anchor="figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <a href={p.figure.url}><img src={p.figure.url} alt={p.figure.caption ? "Figure from the paper, described in the caption below" : "Figure from the paper"} loading="lazy" className="max-h-96 rounded-lg border border-rule bg-white object-contain" /></a>
              <figcaption className="mt-2 max-w-[70ch] text-sm text-soft">{p.figure.caption} <span className="text-muted">{p.figure.attribution}. {p.figure.license}.</span></figcaption>
              {accountsOpen && <CommentOnFigure caption={p.figure.caption.slice(0, 200)} />}
            </figure>}
          </div>
        </div>
      </article>
      {chatEnabled && <Chat paperId={p.id} signedIn={!!me} limit={CHAT_DAILY_LIMIT} />}
      <div className="mt-12 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <Discussion paperId={p.id} comments={comments} viewer={{ open: accountsOpen, signedIn: !!me, isAdmin: !!me?.isAdmin }} />
          {related.length > 0 && <section className="mt-12" aria-labelledby="related-title"><h2 id="related-title" className="font-display text-xl font-semibold">Related papers</h2><ul>{related.map((r) => <PaperLine key={r.id} paper={r} />)}</ul></section>}
        </div>
        <aside aria-label="About this paper" className="space-y-6">
          <section><h2 className="mb-1 font-display text-xl font-semibold">Details</h2><dl className="text-sm">{details.map(([k, v]) => <div key={k} className="border-t border-rule py-2.5 first:border-0"><dt className="font-bold">{k}</dt><dd className="break-words text-soft">{v}</dd></div>)}</dl></section>
          {p.topics.length > 0 && <section><h2 className="rail-title">Topics</h2><ul className="flex flex-wrap gap-2">{p.topics.map((t) => TOPIC_BY_ID.get(t) && <li key={t}><Link href={`/topic/${t}`} className="btn">{TOPIC_BY_ID.get(t)!.name}</Link></li>)}</ul></section>}
        </aside>
      </div>
      {accountsOpen && <SelectionButton />}
    </QuotingProvider>
  );
}
