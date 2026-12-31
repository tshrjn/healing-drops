import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Feed, Filters } from "@/components/feed";
import { Follow, Holdings, PageHead, Publisher } from "@/components/page-head";
import { NameList, Partners, WithRail } from "@/components/people";
import { PerYear } from "@/components/per-year";
import { catalog } from "@/lib/catalog";
import { authorHref, feedOf, initials, institutionHref, known, num, paperHref, param } from "@/lib/format";
import { feedHref, pageHref, readFeed, type Search } from "@/lib/params";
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
  const company = known(REMEDY_COMPANIES, i.id);
  const list = { path: institutionHref(i.id), state: readFeed(await searchParams, "new"), fallback: "new", scope: { institution: i.id } } as const;
  const shown = (change: { by?: string; partner?: string }) => feedHref(list.path, readFeed({}, "new"), change, "new");
  return <>
    <PageHead title={i.name} mark={<span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-lg bg-royal font-display text-xl font-semibold text-paper">{initials(i.name)}</span>} action={<Follow kind="institution" id={i.id} name={i.name} />}>
      {i.country && <p>{i.country}</p>}
      <Holdings kind="institution" id={i.id} papers={i.paperCount} list={list} what="with an author who gave this address" />
      {company && <p className="mt-1 text-sm"><span className="chip mr-1.5">Remedy company</span>{company.why}{company.says && <> “<Link className="link" href={paperHref(company.paper!)}>{company.says}</Link>”.</>}{company.site && <> <a className="link" href={company.site} rel="noreferrer">See its website</a></>}{company.register && <> <a className="link" href={company.register} rel="noreferrer">See an entry</a></>}</p>}
      <Publisher brief className="mt-1" />
    </PageHead>
    <WithRail filters={<Filters {...list} />} feed={<Feed {...list} />} last={partners.length > 0 && <Partners title="Works with" items={partners} href={institutionHref} papers={(id) => shown({ partner: id })} />}>
      <PerYear {...list} />
      <NameList title="Authors here" note="With their papers from this address." items={people.map((a) => ({ id: a.id, name: a.name, href: authorHref(a.id), n: a.n, papers: shown({ by: a.id }), of: "from here by" }))} more={everyone > people.length ? { href: pageHref("/people", { institution: i.id, page: 1 }), label: `See all ${num(everyone)} authors` } : undefined} />
    </WithRail>
  </>;
}
