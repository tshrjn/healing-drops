import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { accountsOpen } from "@/auth/config";
import { Closed } from "@/components/closed";
import { LibraryTabs } from "@/components/library";
import { LibraryNotes } from "@/components/notes";
import { PageHead, Publisher } from "@/components/page-head";
import { Pager } from "@/components/people";
import { num, paperHref, signInPath } from "@/lib/format";
import { notedPapers } from "@/lib/notes";
import { pageHref, readFeed, type Search } from "@/lib/params";
import { liveDb } from "@/lib/live";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Highlights and notes", robots: { index: false } };
const SIZE = 10;

export default async function LibraryNotesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const db = await liveDb();
  if (!accountsOpen || !db) return <Closed title="Library" />;
  const me = await getViewer();
  if (!me) redirect(signInPath("/library/notes"));
  const { page } = readFeed(await searchParams, "new"), { items, total } = await notedPapers(db, me.id, page, SIZE);
  return <>
    <PageHead title="Library"><p>Passages you highlighted and notes you wrote, by paper. Only you can see this page.</p><Publisher className="mt-1" /></PageHead>
    <LibraryTabs now="/library/notes" />
    <div className="max-w-3xl">
      {items.map((p) => <article key={p.id} className="border-b border-rule py-5 last:border-0">
        <h2 className="font-display text-lg leading-snug font-semibold">{p.listed ? <Link href={paperHref(p.id)} className="hover:text-green">{p.title}</Link> : p.title}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted"><span>{p.journal}, {p.year}</span>{p.isRetracted && <strong className="rounded bg-warn px-1.5 py-0.5 text-paper">Retracted</strong>}{!p.listed && <span>This paper is no longer in the catalogue. Your notes stay here until you delete them.</span>}</p>
        <LibraryNotes notes={p.notes} linked={p.listed} />
      </article>)}
      {!items.length && <p className="py-14 text-center text-soft">{total ? <>There is no page {num(page)}. <Link className="link" href="/library/notes">Go to the first page</Link>.</> : <>Nothing here yet. Select a passage on a paper&rsquo;s page or in its PDF and choose Highlight.</>}</p>}
      <Pager page={page} pages={Math.ceil(total / SIZE)} to={(page) => pageHref("/library/notes", { page })} />
    </div>
  </>;
}
