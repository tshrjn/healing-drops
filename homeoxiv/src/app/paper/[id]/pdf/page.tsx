import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Discussion } from "@/components/discussion";
import { PdfReader } from "@/components/pdf-reader";
import { QuotingProvider, SelectionButton } from "@/components/quoting";
import { db } from "@/db";
import { catalog } from "@/lib/catalog";
import { accountsOpen } from "@/auth/config";
import { paperHref, param } from "@/lib/format";
import { NO_THREAD, threadAt } from "@/lib/params";
import { thread } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ comment?: string | string[]; thread?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await catalog.get(param((await params).id));
  return { title: p ? `PDF: ${p.title}` : "Paper not found", robots: { index: false } };
}

export default async function PdfPage({ params, searchParams }: Props) {
  const p = await catalog.get(param((await params).id));
  if (!p?.pdfUrl) notFound();
  const me = await getViewer();
  const at = threadAt(await searchParams);
  const discussion = db ? await thread(db, p.id, me?.id ?? null, at) : NO_THREAD;
  const from = discussion.items.find((c) => c.id === at.focus && c.anchor === "pdf");
  return (
    <QuotingProvider>
      <header className="py-4">
        <Link href={paperHref(p.id)} className="quiet -ml-2"><ArrowLeft size={15} aria-hidden />Summary and details</Link>
        <h1 className="mt-1 font-display text-xl leading-snug font-semibold">{p.title}</h1>
        {p.isRetracted && <p className="mt-2 font-semibold text-warn">This paper has been retracted.</p>}
        <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted"><span>{p.journal}, {p.publishedAt.slice(0, 4)}. {p.license}.</span><span>Not medical advice</span><a className="link inline-flex items-center gap-1" href={p.pdfUrl}><ExternalLink size={14} aria-hidden />Open the file</a></p>
      </header>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8">
        <PdfReader src={`/api/pdf/${encodeURIComponent(p.id)}`} start={from ? { page: from.page, quote: from.quote } : null} />
        <aside className="mt-8 lg:sticky lg:top-14 lg:mt-0 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:py-2 lg:pr-1 lg:pl-1"><Discussion paperId={p.id} thread={discussion} viewer={{ open: accountsOpen, signedIn: !!me, isAdmin: !!me?.isAdmin }} inPdf /></aside>
      </div>
      {accountsOpen && <SelectionButton />}
    </QuotingProvider>
  );
}
