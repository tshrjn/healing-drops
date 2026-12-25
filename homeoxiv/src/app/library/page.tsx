import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { LibraryPages, LibraryTabs } from "@/components/library";
import { PageHead, Publisher } from "@/components/page-head";
import { PaperCard } from "@/components/paper-card";
import { db } from "@/db";
import { catalog, PAGE_SIZE } from "@/lib/catalog";
import { accountsOpen } from "@/auth/config";
import { Closed } from "@/components/closed";
import { authorHref, institutionHref, num, plural, signInPath } from "@/lib/format";
import { readFeed, type Search } from "@/lib/params";
import { activityOf, followsOf, library } from "@/lib/social";
import { TOPIC_BY_ID } from "@/lib/taxonomy";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Library", robots: { index: false } };

export default async function Library({ searchParams }: { searchParams: Promise<Search> }) {
  if (!accountsOpen || !db) return <Closed title="Library" />;
  const me = await getViewer();
  if (!me) redirect(signInPath("/library"));
  const { page } = readFeed(await searchParams, "new");
  const [{ ids, total }, follows] = await Promise.all([library(db, me.id, page, PAGE_SIZE), followsOf(db, me.id)]);
  const [papers, { items: people }, { items: places }, activity] = await Promise.all([catalog.cards(ids), catalog.authors({ ids: follows.author, limit: 200 }), catalog.institutions({ ids: follows.institution, limit: 200 }), activityOf(db, me.id, ids)]);
  const following = [...follows.topic.flatMap((t) => TOPIC_BY_ID.get(t) ?? []).map((t) => ({ href: `/topic/${t.id}`, name: t.name })), ...people.map((a) => ({ href: authorHref(a.id), name: a.name })), ...places.map((i) => ({ href: institutionHref(i.id), name: i.name }))];
  const pages = Math.ceil(total / PAGE_SIZE);
  return <>
    <PageHead title="Library"><p>Papers you starred, newest star first. Only you can see this page.</p><Publisher className="mt-1" /></PageHead>
    <LibraryTabs now="/library" />
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <section aria-label="Starred papers" >
        {papers.map((p) => <PaperCard key={p.id} paper={p} activity={activity.get(p.id)} signedIn />)}
        {!papers.length && <p className="py-14 text-center text-soft">{total ? <>There is no page {num(page)}. <Link className="link" href="/library">Go to the first page</Link>.</> : <>You have not starred any papers yet. <Link className="link" href="/">Browse the newest papers</Link> and star the ones you want to keep.</>}</p>}
        <LibraryPages path="/library" page={page} pages={pages} />
        {total > 0 && <p className="flex flex-wrap items-center gap-2 pt-3 text-sm text-soft"><span className="mr-1">All {plural(total, "starred paper")} for a reference manager:</span>{["bib", "ris"].map((f) => <a key={f} className="btn px-3" href={`/library/export?as=${f}`} download><Download size={14} aria-hidden />.{f}</a>)}</p>}
      </section>
      <section className="mt-8 lg:mt-0"><h2 className="rail-title">Following</h2>{following.length ? <ul className="-mx-2">{following.map((f) => <li key={f.href}><Link href={f.href} className="flex min-h-7.5 items-center rounded-md px-2 text-sm text-soft hover:bg-sunk hover:text-ink pointer-coarse:min-h-11">{f.name}</Link></li>)}</ul> : <p className="text-sm text-soft">Nothing yet. Follow topics, authors and institutions from <Link className="link" href="/explore">Explore</Link>.</p>}{following.length > 0 && <Link className="btn mt-3" href="/?sort=following">See their papers</Link>}</section>
    </div>
  </>;
}
