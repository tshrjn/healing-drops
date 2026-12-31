import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { cache } from "react";
import Link from "@/components/link";
import { Publisher } from "@/components/page-head";
import { Notices, PaperLine } from "@/components/paper-card";
import { catalog } from "@/lib/catalog";
import { citedByHref, doiHref, num, paperHref, param, plural } from "@/lib/format";
import { citedHereBy, listsHeld, referencesOf } from "@/lib/references";

type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => catalog.get(param(id)));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).id);
  return { title: p ? `Citations: ${p.title}` : "Paper not found", robots: { index: false } };
}

/** What cites a paper and what it cites. Everything here comes with the site, so opening it asks no other service. */
export default async function CitationsPage({ params }: Props) {
  const p = await load((await params).id);
  if (!p) notFound();
  const references = referencesOf(p.id), from = citedHereBy(p.id);
  const cards = new Map((await catalog.cards([...new Set([...from, ...references.flatMap((r) => r.here ?? [])])])).map((c) => [c.id, c]));
  const citing = from.flatMap((id) => cards.get(id) ?? []).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)), all = citedByHref(p);
  const out = "link pointer-coarse:py-3";
  return <div className="mx-auto max-w-3xl pt-4 sm:pt-7">
    <Link href={paperHref(p.id)} className="quiet -ml-2 px-2 text-sm"><ArrowLeft size={16} aria-hidden />Back to the paper</Link>
    <h1 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">Citations</h1>
    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-lg text-soft"><span className="max-w-[60ch]">{p.title}</span><Notices paper={{ ...p, retractedTrial: p.retractedTrial ?? null }} /></p>
    <Publisher className="mt-1" />

    <section id="cited-by" aria-labelledby="cited-by-title" className="mt-8 scroll-mt-20">
      <h2 id="cited-by-title" className="font-display text-xl font-semibold">Cited by</h2>
      <p className="mt-1 text-soft">{p.citedBy > 0 ? <>Europe PMC counts {all ? <a className={out} href={all}>{plural(p.citedBy, "paper")}</a> : plural(p.citedBy, "paper")} that {p.citedBy === 1 ? "cites" : "cite"} this one. </> : "Europe PMC counted no paper that cites this one when it was last asked. "}{citing.length ? `${plural(citing.length, "paper")} on this site ${citing.length === 1 ? "does" : "do"}, as far as we know: we have the reference lists of ${num(listsHeld())} papers.` : `We found none on this site, but we have the reference lists of only ${num(listsHeld())} papers.`} Being cited says nothing about whether a paper is right.</p>
      {citing.length > 0 && <ul className="mt-2">{citing.map((c) => <PaperLine key={c.id} paper={c} />)}</ul>}
    </section>

    <section id="references" aria-labelledby="references-title" className="mt-10 scroll-mt-20">
      <h2 id="references-title" className="font-display text-xl font-semibold">References{references.length > 0 && <span className="ml-2 font-normal text-muted tabular-nums">{num(references.length)}</span>}</h2>
      {!references.length ? <p className="mt-1 text-soft">Our sources have no reference list of this paper that we can show.</p> : <ol className="mt-2 divide-y divide-rule">{references.map((r, i) => { const here = r.here ? cards.get(r.here) : undefined; return <li key={i} className="grid grid-cols-[2.25rem_minmax(0,1fr)] py-2.5">
        <span className="text-muted tabular-nums">{num(i + 1)}</span>
        <div><p className="break-words">{here ? <Link className="link" href={paperHref(here.id)}>{r.text}</Link> : r.text}</p>
          {(r.doi || r.pmid || here) && <p className="mt-0.5 flex flex-wrap items-center gap-x-4 text-sm text-muted">{here && <span>On this site</span>}{r.doi && <a className={out} href={doiHref(r.doi)} aria-label={`DOI of reference ${i + 1}`}>DOI</a>}{r.pmid && <a className={out} href={`https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`} aria-label={`Reference ${i + 1} on PubMed`}>PubMed</a>}{here && <Notices paper={here} />}</p>}</div>
      </li>; })}</ol>}
    </section>
  </div>;
}
