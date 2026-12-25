import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Feed, Filters } from "@/components/feed";
import { FirstOf, Fold, More } from "@/components/more";
import { Follow, Holdings, PageHead, Publisher } from "@/components/page-head";
import { Initials, Partners, WithRail } from "@/components/people";
import { PerYear } from "@/components/per-year";
import { catalog } from "@/lib/catalog";
import { authorHref, feedOf, institutionHref, num, papersOf, param } from "@/lib/format";
import { nameKey } from "@/lib/names";
import { feedHref, readFeed, type Search } from "@/lib/params";
import { maybeSame } from "@/lib/people";

/** How many affiliations stand at the top. */
const FIRST = 2;
const at = (places: { id: string; name: string }[]) => places.length > 0 && <ul>{places.map((i) => <li key={i.id}><Link href={institutionHref(i.id)} className="name pointer-coarse:inline-block pointer-coarse:py-2.5">{i.name}</Link></li>)}</ul>;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Search> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await catalog.author(param((await params).id));
  return a ? { title: a.name, description: `Papers on homeopathy by ${a.name}.`, alternates: { canonical: authorHref(a.id), ...feedOf(authorHref(a.id), `New papers by ${a.name}`) } } : { title: "Author not found" };
}

export default async function AuthorPage({ params, searchParams }: Props) {
  const a = await catalog.author(param((await params).id));
  if (!a) notFound();
  const key = nameKey(a), surname = key.block.split(" ")[0]; // folded, as names are stored for search
  const [{ items }, same, alike, partners] = await Promise.all([catalog.institutions({ ids: a.institutionIds, limit: 100 }), catalog.authors({ q: surname, limit: 500 }), key.full ? catalog.authors({ q: key.given[0], limit: 500 }) : null, catalog.partners("author", a.id, 10)]);
  const places = a.institutionIds.flatMap((id) => items.find((i) => i.id === id) ?? []); // the address on most of their papers first
  const others = await maybeSame(a, [...new Map([...same.items, ...(alike?.items ?? [])].map((x) => [x.id, x])).values()], async (id) => (await catalog.partners("author", id, 1000)).map((x) => x.id)), list = { path: authorHref(a.id), state: readFeed(await searchParams, "new"), fallback: "new", scope: { author: a.id } } as const;
  return <>
    <PageHead title={a.name} mark={<Initials id={a.id} name={a.name} className="size-14 text-xl" />} action={<Follow kind="author" id={a.id} name={a.name} />}>
      {places.length > 0 && <div className="mb-0.5 sm:hidden"><FirstOf low about="affiliations" more={places.length - 1} first={<Link href={institutionHref(places[0].id)} className="name py-5">{places[0].name}</Link>}>{at(places)}</FirstOf></div>}
      <div className="mb-1.5 max-sm:hidden">{at(places.slice(0, FIRST))}{places.length > FIRST && <More lines label={`+${num(places.length - FIRST)}`} about="affiliations">{at(places.slice(FIRST))}</More>}</div>
      <Holdings kind="author" id={a.id} papers={a.paperCount} list={list} />
      <Fold label="About this page" line={a.orcid ? "Matched by ORCID and name." : a.paperCount > 1 ? "Matched by name, not confirmed." : "Matched by name alone."}>
      <p>{a.orcid && <>ORCID <a className="link pointer-coarse:relative pointer-coarse:py-3" href={`https://orcid.org/${a.orcid}`}>{a.orcid}</a>. </>}{places.length > 0 && "Affiliations are as printed on the papers, and may be out of date."}</p>
      <p>{a.orcid ? "We grouped these papers by ORCID and name." : a.paperCount > 1 ? "We grouped these papers by matching the name, plus a shared institution, co-authors or journal. The match has not been confirmed." : "This page is based on a name match alone."} The author did not make this page and has not joined this site by being listed.</p>
      </Fold>
      <Publisher brief className="mt-1" />
    </PageHead>
    {others.length > 0 && <div className="mb-4 rounded-lg bg-sunk px-4 py-3 text-sm"><h2 className="font-bold">May be the same person</h2><p>The name fits or is one letter apart, but the papers do not link {others.length === 1 ? "this author" : "these authors"} to {a.name} firmly enough, so we keep them apart.</p><ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">{others.slice(0, 8).map((o) => <li key={o.id}><Link className="link" href={authorHref(o.id)}>{o.name}, {papersOf(o)}</Link></li>)}{others.length > 8 && <li className="text-muted">and {num(others.length - 8)} more</li>}</ul></div>}
    <WithRail filters={<Filters {...list} />} feed={<Feed {...list} />}><PerYear {...list} /><Partners title="Writes with" items={partners} href={authorHref} papers={(id) => feedHref(list.path, readFeed({}, "new"), { with: id }, "new")} /></WithRail>
  </>;
}
