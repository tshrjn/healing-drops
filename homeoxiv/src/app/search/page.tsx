import type { Metadata } from "next";
import Link from "@/components/link";
import { Feed, Filters } from "@/components/feed";
import { PageHead } from "@/components/page-head";
import { catalog } from "@/lib/catalog";
import { authorHref, institutionHref, plural } from "@/lib/format";
import { readFeed, type Search } from "@/lib/params";
import { TOPICS } from "@/lib/taxonomy";
import { searchRubrics, type RubricIndex } from "@/reference/search";
import { ReferenceResults } from "@/reference/search-results";
import rubricIndex from "../../../public/reference/repertory/index.json";

type Props = { searchParams: Promise<Search> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = readFeed(await searchParams, "relevance");
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false } };
}

const Group = ({ title, items }: { title: string; items: { id: string; href: string; name: string; n: number }[] }) => items.length > 0 && (
  <section><h2 className="rail-title">{title}</h2><ul className="flex flex-wrap gap-2">{items.map((i) => <li key={i.id}><Link href={i.href} className="btn">{i.name}<span className="font-normal text-muted tabular-nums">{i.n}<span className="sr-only"> papers</span></span></Link></li>)}</ul></section>
);
const Topics = () => <ul className="mt-3 flex flex-wrap justify-center gap-2">{TOPICS.slice(0, 9).map((t) => <li key={t.id}><Link className="btn" href={`/topic/${t.id}`}>{t.name}</Link></li>)}</ul>;

export default async function SearchPage({ searchParams }: Props) {
  const state = readFeed(await searchParams, "relevance");
  if (!state.q) return <div className="mx-auto max-w-2xl py-16 text-center"><h1 className="font-display text-2xl font-semibold">Search the catalogue</h1><p className="mt-2 text-soft">Type a condition, a remedy, an author or an institution in the box at the top. You can also start from a topic.</p><Topics /></div>;
  const [people, places] = await Promise.all([catalog.authors({ q: state.q, limit: 6 }), catalog.institutions({ q: state.q, limit: 6 })]);
  const found = people.length + places.length > 0;
  return <>
    <PageHead title={`Results for “${state.q}”`} />
    {state.page === 1 && <div className="mb-10"><ReferenceResults q={state.q} rubrics={searchRubrics(rubricIndex as unknown as RubricIndex, state.q)} /></div>}
    {found && state.page === 1 && <div className="mb-5 space-y-4"><Group title="People" items={people.map((a) => ({ id: a.id, href: authorHref(a.id), name: a.name, n: a.paperCount }))} /><Group title="Institutions" items={places.map((i) => ({ id: i.id, href: institutionHref(i.id), name: i.name, n: i.paperCount }))} /></div>}
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <div className="lg:order-2 lg:pt-3"><Filters path="/search" state={state} fallback="relevance" /></div>
      <Feed path="/search" state={state} fallback="relevance" empty={<><p>No papers mention {/\s/.test(state.q!.trim()) && "every word of "}“{state.q}”{found && `, but ${plural(people.length + places.length, "name")} above ${people.length + places.length === 1 ? "matches" : "match"}`}.</p><p className="mt-1">Try fewer words, or the Latin name of a remedy. You can also start from a topic.</p><Topics /></>} />
    </div>
  </>;
}
