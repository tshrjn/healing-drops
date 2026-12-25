import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { PageHead } from "@/components/page-head";
import { PersonRows } from "@/components/people";
import { catalog } from "@/lib/catalog";
import { terms } from "@/lib/find";
import { num, plural } from "@/lib/format";
import { peopleHref, readPeople, type Search } from "@/lib/params";
import { TOPIC_BY_ID, TOPICS } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "People", description: "Authors of published research on homeopathy, with their papers and institutions.", alternates: { canonical: "/people" } };
const SIZE = 30, SORTS = [["papers", "Most papers"], ["recent", "Most papers in the last two years"], ["name", "By name"]] as const;

export default async function People({ searchParams }: { searchParams: Promise<Search> }) {
  const state = readPeople(await searchParams);
  const { items, total } = await catalog.authors({ q: state.q, topic: state.topic, sort: state.sort, limit: SIZE, offset: (state.page - 1) * SIZE });
  const pages = Math.ceil(total / SIZE), topic = state.topic && TOPIC_BY_ID.get(state.topic);
  return <>
    <PageHead title="People"><p>Everyone who wrote a paper in this catalogue. The counts are papers here, not a ranking of quality. Nobody has joined this site by being listed.</p></PageHead>
    <form action="/people" className="flex flex-wrap items-end gap-3 border-b border-rule pb-4">
      <label className="min-w-56 flex-1"><span className="rail-title block">Name</span><input name="q" type="search" defaultValue={state.q} maxLength={100} className="field h-10 py-1.5" /></label>
      <label className="min-w-44 max-sm:flex-1"><span className="rail-title block">Writes mostly on</span><select name="topic" defaultValue={state.topic ?? ""} className="field h-10 py-1.5"><option value="">Any topic</option>{TOPICS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label className="min-w-44 max-sm:flex-1"><span className="rail-title block">Order</span><select name="sort" defaultValue={state.sort} className="field h-10 py-1.5">{SORTS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select></label>
      <button className="btn btn-main max-sm:w-full">Show</button>
    </form>
    <p className="py-3 text-sm text-muted">{plural(total, "person", "people")}{topic && ` who ${total === 1 ? "writes" : "write"} mostly on ${topic.name.toLowerCase()}`}{state.q && ` named “${state.q}”`}{(state.q || topic) && <>. <Link className="link" href="/people">Show everyone</Link></>}</p>
    <div>
      <PersonRows className="grid-cols-2 gap-x-14 lg:grid" people={items} terms={state.q ? terms(state.q) : undefined} />
      {!items.length && <p className="py-14 text-center text-soft">{total ? <>There is no page {num(state.page)}. <Link className="link" href={peopleHref(state, { page: 1 })}>Go to the first page</Link>.</> : "Nobody here matches. Try a surname on its own."}</p>}
      {pages > 1 && state.page <= pages && <nav aria-label="Pages" className="flex items-center justify-between py-6">
        {state.page > 1 ? <Link className="btn" href={peopleHref(state, { page: state.page - 1 })}><ArrowLeft size={15} aria-hidden />Previous</Link> : <span className="w-24" />}
        <span className="text-sm text-muted">Page {num(state.page)} of {num(pages)}</span>
        {state.page < pages ? <Link className="btn" href={peopleHref(state, { page: state.page + 1 })}>Next<ArrowRight size={15} aria-hidden /></Link> : <span className="w-24" />}
      </nav>}
    </div>
  </>;
}
