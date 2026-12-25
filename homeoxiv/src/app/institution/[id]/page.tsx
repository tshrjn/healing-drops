import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Feed, Filters } from "@/components/feed";
import { Follow, Holdings, PageHead, Publisher } from "@/components/page-head";
import { Partners, WithRail } from "@/components/people";
import { PerYear } from "@/components/per-year";
import { catalog } from "@/lib/catalog";
import { authorHref, feedOf, initials, institutionHref, num, paperHref, param } from "@/lib/format";
import { pageHref, readFeed, type Search } from "@/lib/params";
import { REMEDY_COMPANIES } from "@/lib/remedy-companies";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Search> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await catalog.institution(param((await params).id));
  return i ? { title: i.name, description: `Papers on homeopathy from ${i.name}.`, alternates: { canonical: institutionHref(i.id), ...feedOf(institutionHref(i.id), `New papers from ${i.name}`) } } : { title: "Institution not found" };
}

export default async function InstitutionPage({ params, searchParams }: Props) {
  const i = await catalog.institution(param((await params).id));
  if (!i) notFound();
  const [people, { total: everyone }, partners] = await Promise.all([catalog.authorsAt(i.id, 12), catalog.authors({ institution: i.id, limit: 1 }), catalog.partners("institution", i.id, 8)]);
  const company = REMEDY_COMPANIES[i.id];
  const list = { path: institutionHref(i.id), state: readFeed(await searchParams, "new"), fallback: "new", scope: { institution: i.id } } as const;
  return <>
    <PageHead title={i.name} mark={<span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-lg bg-royal font-display text-xl font-semibold text-paper">{initials(i.name)}</span>} action={<Follow kind="institution" id={i.id} name={i.name} />}>
      {i.country && <p>{i.country}</p>}
      <Holdings kind="institution" id={i.id} papers={i.paperCount} path={list.path} what="here with an author who gave this address" />
      {company && <p className="mt-1 text-sm"><span className="chip mr-1.5">Remedy company</span>{company.why}{company.says && <> “<Link className="link" href={paperHref(company.paper!)}>{company.says}</Link>”.</>}</p>}
      <Publisher className="mt-1" />
    </PageHead>
    <WithRail filters={<Filters {...list} />} feed={<Feed {...list} />}>
      <PerYear kind="institution" id={i.id} path={list.path} />
      {people.length > 0 && <section><h2 className="rail-title">Authors here</h2><p className="-mt-1 mb-1 text-sm text-muted">With their papers from this address.</p><ul className="-mx-2">{people.map((a) => <li key={a.id}><Link href={authorHref(a.id)} className="flex min-h-7.5 items-center justify-between gap-3 rounded-md px-2 text-sm text-soft hover:bg-sunk hover:text-ink pointer-coarse:min-h-11"><span>{a.name}</span><span className="text-muted tabular-nums">{num(a.n)}<span className="sr-only"> {a.n === 1 ? "paper" : "papers"} from here</span></span></Link></li>)}</ul>{everyone > people.length && <Link className="link text-sm pointer-coarse:inline-block pointer-coarse:py-3" href={pageHref("/people", { institution: i.id, page: 1 })}>See all {num(everyone)} authors</Link>}</section>}
      <Partners title="Works with" items={partners} href={institutionHref} />
    </WithRail>
  </>;
}
