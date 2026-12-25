import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Feed } from "@/components/feed";
import { Follow, PageHead } from "@/components/page-head";
import { catalog } from "@/lib/catalog";
import { authorHref, initials, institutionHref, num, param, plural } from "@/lib/format";
import { readFeed, type Search } from "@/lib/params";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Search> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await catalog.institution(param((await params).id));
  return i ? { title: i.name, description: `Papers on homeopathy from ${i.name}.`, alternates: { canonical: institutionHref(i.id) } } : { title: "Institution not found" };
}

export default async function InstitutionPage({ params, searchParams }: Props) {
  const i = await catalog.institution(param((await params).id));
  if (!i) notFound();
  const people = await catalog.authors({ institution: i.id, limit: 20 });
  return <>
    <PageHead title={i.name} mark={<span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-lg bg-royal font-display text-xl font-semibold text-paper">{initials(i.name)}</span>} action={<Follow kind="institution" id={i.id} name={i.name} />}>
      <p>{i.country && `${i.country}. `}{plural(i.paperCount, "paper")} here with an author who gave this address.</p>
    </PageHead>
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <Feed path={institutionHref(i.id)} state={readFeed(await searchParams, "new")} fallback="new" scope={{ institution: i.id }} />
      {people.length > 0 && <section className="mt-8 lg:mt-3"><h2 className="rail-title">Authors</h2><ul className="-mx-2">{people.map((a) => <li key={a.id}><Link href={authorHref(a.id)} className="flex min-h-7.5 items-center justify-between gap-3 rounded-md px-2 text-sm text-soft hover:bg-sunk hover:text-ink pointer-coarse:min-h-11"><span>{a.name}</span><span className="text-muted tabular-nums">{num(a.paperCount)}</span></Link></li>)}</ul></section>}
    </div>
  </>;
}
