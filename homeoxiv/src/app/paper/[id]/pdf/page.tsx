import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound, redirect } from "next/navigation";
import { Discussion } from "@/components/discussion";
import { Publisher } from "@/components/page-head";
import { Panels } from "@/components/panels";
import { PaperActions } from "@/components/paper-actions";
import { PdfReader } from "@/components/pdf-reader";
import { Notes, ReadingTools } from "@/components/notes";
import { QuotingProvider } from "@/components/quoting";
import { SummaryBlock } from "@/components/summary";
import { db } from "@/db";
import { catalog } from "@/lib/catalog";
import { accountsOpen } from "@/auth/config";
import { paperHref, param } from "@/lib/format";
import { NO_THREAD, threadAt } from "@/lib/params";
import { notesOn } from "@/lib/notes";
import { activityOf, NO_ACTIVITY, pdfMarks, thread } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ comment?: string | string[]; thread?: string | string[]; note?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await catalog.get(param((await params).id));
  return { title: p ? `PDF: ${p.title}` : "Paper not found", robots: { index: false } };
}

export default async function PdfPage({ params, searchParams }: Props) {
  const p = await catalog.get(param((await params).id));
  if (!p) notFound();
  if (!p.pdfUrl) redirect(paperHref(p.id)); // one that is not shown here, such as a retracted one. Its page says where to read it
  const me = await getViewer();
  const query = await searchParams, at = threadAt(query);
  const [discussion, marks, activity, notes] = await Promise.all([db ? thread(db, p.id, me?.id ?? null, at) : NO_THREAD, db ? pdfMarks(db, p.id) : [], activityOf(db, me?.id, [p.id]), db && me ? notesOn(db, me.id, p) : []]);
  const note = notes.find((n) => n.id === query.note), from = discussion.items.find((c) => c.id === at.focus && c.anchor === "pdf") ?? (note?.anchor === "pdf" ? note : undefined);
  return (
    <QuotingProvider>
      <div data-paper-page>
      <header className="py-4">
        <Link href={paperHref(p.id)} className="quiet -ml-2"><ArrowLeft size={15} aria-hidden />Summary and details</Link>
        <h1 className="mt-1 font-display text-xl leading-snug font-semibold">{p.title}</h1>
        {p.retractedTrial && <p className="mt-2 text-sm"><strong className="text-warn">Another report of this trial was retracted.</strong> <Link className="link" href={paperHref(p.id)}>See the note on this paper&apos;s page</Link>.</p>}
        <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted"><span>{p.journal}, {p.publishedAt.slice(0, 4)}. {p.license}.</span><a className="link inline-flex items-center gap-1" href={p.pdfUrl}><ExternalLink size={14} aria-hidden />Open the file</a></p>
        <Publisher className="mt-1" />
        <div className="mt-3 max-md:mt-0"><PaperActions paper={p} activity={activity.get(p.id) ?? NO_ACTIVITY} signedIn={!!me} /></div>
      </header>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8">
        <PdfReader src={`/api/pdf/${encodeURIComponent(p.id)}`} file={p.pdfUrl} start={from ? { page: from.page, quote: from.quote, nth: "nth" in from ? from.nth : 0 } : null} marks={marks} notes={notes} />
        <aside className="mt-8 lg:sticky lg:top-14 lg:mt-0 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:px-1 lg:pb-4"><Panels start={note ? "notes" : at.focus || at.page > 1 ? "discussion" : "summary"} count={discussion.count} notes={me ? <Notes paperId={p.id} notes={notes} inPdf /> : null} noteCount={notes.length} summary={<SummaryBlock paper={p} />}
          discussion={<Discussion paperId={p.id} thread={discussion} viewer={{ open: accountsOpen, signedIn: !!me, isAdmin: !!me?.isAdmin }} inPdf />} /></aside>
      </div>
      </div>
      {accountsOpen && <ReadingTools paperId={p.id} notes={notes} signedIn={!!me} />}
    </QuotingProvider>
  );
}
