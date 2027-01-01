import type { Metadata } from "next";
import Link from "@/components/link";
import { HeaderSearch } from "@/components/search";
import { Feed, Filters, Shelf } from "@/components/feed";
import { Marked } from "@/components/marked";
import { ToPapers } from "@/components/more";
import { PageHead, Publisher } from "@/components/page-head";
import { catalog } from "@/lib/catalog";
import { identifier, loose, parse, terms, type Term } from "@/lib/find";
import { authorHref, institutionHref, num, plural } from "@/lib/format";
import { feedHref, filtersOn, listQuery, narrows, readFeed, type Search } from "@/lib/params";
import { shareTags } from "@/lib/share-tags";
import { didYouMean, topicsFor } from "@/lib/suggest";
import { TOPICS } from "@/lib/taxonomy";
import { searchRubrics, type RubricIndex } from "@/reference/search";
import { ReferenceResults } from "@/reference/search-results";
import rubricIndex from "../../../public/reference/repertory/index.json";

/** Below this many papers, the closest others are offered too. */
const FEW = 10;
type Props = { searchParams: Promise<Search> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = readFeed(await searchParams, "relevance");
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false }, openGraph: { ...shareTags(q ? `/search?${new URLSearchParams({ q })}` : "/search"), type: "website" } };
}

const Group = ({ title, items, terms: mark, more }: { title: string; items: { id: string; href: string; name: string; n?: number }[]; terms: Term[]; more?: { href: string; label: string } }) => items.length > 0 && (
  <section><h2 className="rail-title">{title}</h2><ul className="flex flex-wrap items-center gap-2">{items.map((i) => <li key={i.id}><Link href={i.href} className="btn"><span><Marked text={i.name} terms={mark} /></span>{i.n !== undefined && <span className="font-normal text-muted tabular-nums">{num(i.n)}<span className="sr-only"> papers</span></span>}</Link></li>)}{more && <li><Link className="link px-2 text-sm" href={more.href}>{more.label}</Link></li>}</ul></section>
);
const Topics = () => <ul className="mt-3 flex flex-wrap justify-center gap-2">{TOPICS.slice(0, 9).map((t) => <li key={t.id}><Link className="btn" href={`/topic/${t.id}`}>{t.name}</Link></li>)}</ul>;

export default async function SearchPage({ searchParams }: Props) {
  const state = readFeed(await searchParams, "relevance");
  if (!state.q) return <div className="mx-auto max-w-2xl py-4 text-center md:py-16"><div className="mb-8 md:hidden"><HeaderSearch hint={false} /></div><h1 className="font-display text-2xl font-semibold">Search the catalogue</h1><p className="mt-2 text-soft">Type a condition, a remedy, an author, an institution or its initials, a DOI, or a PubMed or PMC number in the search box. You can also start from a topic.</p><Publisher className="mt-2" /><Topics /></div>;
  const listed = catalog.list(listQuery(state));
  const [people, places, { total }] = await Promise.all([catalog.authors({ q: state.q, limit: 6 }), catalog.institutions({ q: state.q, limit: 6 }), listed]);
  const names = people.total + places.total, topics = topicsFor(state.q), wide = !narrows(state) || state.mentions;
  const filtered = filtersOn(state) > 0;
  // Papers that only mention homeopathy are left out, so say so when nothing else was found.
  const passing = !total && !wide && !filtered ? (await catalog.list({ ...listQuery({ ...state, mentions: true }), pageSize: 1 })).total : 0;
  // Quotes, OR and a minus sign ask for something exact, and so does a number.
  const exact = /"|(^|\s)-\S/.test(state.q) || parse(state.q).length > 1 || !!identifier(state.q) || (loose(state.q).length < 2 && !/\b(19|20)\d\d\b/.test(state.q));
  const none = !exact && !total && !passing && !(filtered && (await catalog.list({ sort: "relevance", q: state.q, pageSize: 1 })).total);
  const near = none ? await catalog.list(listQuery(state, { any: true })) : null, scope = near ? { any: true } : undefined;
  const others = !exact && total > 0 && total < FEW && state.page === 1 ? await Promise.all([listed, catalog.list({ ...listQuery(state, { any: true }), pageSize: FEW + total })]).then(([own, all]) => all.items.filter((p) => !own.items.some((o) => o.id === p.id)).slice(0, FEW)) : [];
  const better = filtered ? null : await didYouMean(catalog, state.q, { found: total + names, few: total + passing + names < 4, about: !wide });
  // Only the order by best match puts the closest first.
  const mark = terms(state.q), best = state.sort === "relevance";
  return <>
    <div className="pt-2 md:hidden"><HeaderSearch hint={false} /></div>
    <PageHead title={`Results for “${state.q}”`}><Publisher /></PageHead>
    {better && <p className="mb-4 text-lg">Did you mean <Link className="link" href={`/search?q=${encodeURIComponent(better)}`}>{better}</Link>?</p>}
    {state.page === 1 && <div className="mb-10"><ReferenceResults q={state.q} rubrics={searchRubrics(rubricIndex as unknown as RubricIndex, state.q)} /></div>}
    {names + topics.length > 0 && state.page === 1 && <div className="mb-5 space-y-4">
      <Group title="Topics" terms={mark} items={topics.map((t) => ({ id: t.id, href: `/topic/${t.id}`, name: t.name }))} />
      <Group title="People" terms={mark} more={people.total > 6 ? { href: `/people?q=${encodeURIComponent(state.q)}`, label: `All ${num(people.total)} people` } : undefined} items={people.items.map((a) => ({ id: a.id, href: authorHref(a.id), name: a.name, n: a.paperCount }))} />
      <Group title="Institutions" terms={mark} more={places.total > 6 ? { href: `/institutions?q=${encodeURIComponent(state.q)}`, label: `All ${num(places.total)} institutions` } : undefined} items={places.items.map((i) => ({ id: i.id, href: institutionHref(i.id), name: i.name, n: i.paperCount }))} />
    </div>}
    {near && near.total > 0 && <p role="status" className="mb-3 rounded-lg bg-sunk px-4 py-3"><strong>No paper has every word.</strong> {best ? "These are the closest." : "These are partial matches, which have some of them."}</p>}
    <ToPapers />
    <div className="with-filters relative">
      <div className="lg:order-2 lg:pt-3"><Filters path="/search" state={state} fallback="relevance" scope={scope} listed={near ? Promise.resolve(near) : listed} /></div>
      <div><Feed path="/search" state={state} fallback="relevance" scope={scope} listed={near ? Promise.resolve(near) : listed} empty={passing ? <p>No paper about homeopathy has {/\s/.test(state.q) ? "every word of" : "the word"} “{state.q}”. {plural(passing, "paper")} that only {passing === 1 ? "mentions" : "mention"} homeopathy {passing === 1 ? "does" : "do"}. <Link className="link" href={feedHref("/search", state, { mentions: true }, "relevance")}>Show {passing === 1 ? "it" : "them"}</Link>.</p> : <><p>No papers mention {/\s/.test(state.q) && "every word of "}“{state.q}”{names > 0 && `, but ${plural(names, "name")} above ${names === 1 ? "matches" : "match"}`}.</p><p className="mt-1">Try fewer words, or the Latin name of a remedy. You can also start from a topic.</p><Topics /></>} />
        {others.length > 0 && <div className="mt-6"><Shelf id="closest" title={best ? "Closest to your words" : "Partial matches"} note="These have some of the words you typed, and not all of them." papers={others} terms={mark} /></div>}
      </div>
    </div>
  </>;
}
