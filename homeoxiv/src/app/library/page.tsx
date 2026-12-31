import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { FollowedList } from "@/components/client";
import { LibraryTabs } from "@/components/library";
import { ListFilters } from "@/components/list-filters";
import { PageHead, Publisher } from "@/components/page-head";
import { PaperCard } from "@/components/paper-card";
import { Pager } from "@/components/people";
import { catalog, PAGE_SIZE } from "@/lib/catalog";
import { accountsOpen } from "@/auth/config";
import { Closed } from "@/components/closed";
import { terms } from "@/lib/find";
import { authorHref, institutionHref, num, plural, signInPath } from "@/lib/format";
import { pageHref, readLibrary, type Search } from "@/lib/params";
import { activityOf, followsOf, library } from "@/lib/social";
import { TOPIC_BY_ID } from "@/lib/taxonomy";
import { liveDb } from "@/lib/live";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Library", robots: { index: false } };
const SORTS = [["starred", "Newest star"], ["new", "Newest paper"], ["cited", "Most cited"], ["title", "Title"]] as const;

export default async function Library({ searchParams }: { searchParams: Promise<Search> }) {
  const db = await liveDb();
  if (!accountsOpen || !db) return <Closed title="Library" />;
  const me = await getViewer();
  if (!me) redirect(signInPath("/library"));
  const state = readLibrary(await searchParams), { page, q } = state;
  const [{ ids, total, all }, follows] = await Promise.all([library(db, me.id, page, PAGE_SIZE, state), followsOf(db, me.id)]);
  const [papers, { items: people }, { items: places }, activity] = await Promise.all([catalog.cards(ids), catalog.authors({ ids: follows.author, limit: 200 }), catalog.institutions({ ids: follows.institution, limit: 200 }), activityOf(db, me.id, ids)]);
  const following = [...follows.topic.flatMap((t) => TOPIC_BY_ID.get(t) ?? []).map((t) => ({ kind: "topic" as const, id: t.id, href: `/topic/${t.id}`, name: t.name })), ...people.map((a) => ({ kind: "author" as const, id: a.id, href: authorHref(a.id), name: a.name })), ...places.map((i) => ({ kind: "institution" as const, id: i.id, href: institutionHref(i.id), name: i.name }))];
  const marked = q ? terms(q) : undefined;
  return <>
    <PageHead title="Library"><p>Papers you starred. Only you can see this page.</p><Publisher className="mt-1" /></PageHead>
    <LibraryTabs now="/library" />
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <section aria-label="Starred papers">
        {(all > 1 || q) && <div className="pt-2"><ListFilters path="/library" label="Search your starred papers" q={q} choices={[{ name: "sort", label: "Order", value: state.sort, options: SORTS.map(([value, label]) => ({ value, label })) }]} /></div>}
        {q && total > 0 && <p className="pt-3 text-sm text-muted">{num(total)} of your {plural(all, "starred paper")}. <Link className="link" href={pageHref("/library", { page: 1, sort: state.sort })}>Show all</Link></p>}
        {papers.map((p) => <PaperCard key={p.id} paper={p} activity={activity.get(p.id)} signedIn terms={marked} />)}
        {!papers.length && <p className="py-14 text-center text-soft">{total ? <>There is no page {num(page)}. <Link className="link" href={pageHref("/library", { ...state, page: 1 })}>Go to the first page</Link>.</> : all ? <>None of your starred papers match “{q}”. <Link className="link" href={pageHref("/library", { page: 1, sort: state.sort })}>Show all {num(all)}</Link>, or <Link className="link" href={`/search?q=${encodeURIComponent(q!)}`}>search the whole catalogue</Link>.</> : <>You have not starred any papers yet. <Link className="link" href="/">Browse the newest papers</Link> and star the ones you want to keep.</>}</p>}
        <Pager page={page} pages={Math.ceil(total / PAGE_SIZE)} to={(page) => pageHref("/library", { ...state, page })} />
        {all > 0 && <p className="flex flex-wrap items-center gap-2 pt-3 text-sm text-soft"><span className="mr-1">All {plural(all, "starred paper")} for a reference manager:</span>{["bib", "ris"].map((f) => <a key={f} className="btn px-3" href={`/library/export?as=${f}`} download><Download size={14} aria-hidden />.{f}</a>)}</p>}
      </section>
      <section className="mt-8 lg:mt-0"><h2 className="rail-title">Following</h2>{following.length ? <FollowedList items={following} /> : <p className="text-sm text-soft">Nothing yet. Follow topics, authors and institutions from <Link className="link" href="/explore">Explore</Link>.</p>}{following.length > 0 && <Link className="btn mt-3" href="/?sort=following">See their papers</Link>}</section>
    </div>
  </>;
}
