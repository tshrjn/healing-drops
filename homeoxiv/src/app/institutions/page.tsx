import type { Metadata } from "next";
import Link from "@/components/link";
import { PageHead, Publisher } from "@/components/page-head";
import { followState, Pager, PlaceRows } from "@/components/people";
import { catalog } from "@/lib/catalog";
import { terms } from "@/lib/find";
import { num, plural } from "@/lib/format";
import { pageHref, readPlaces, type Search } from "@/lib/params";

export const metadata: Metadata = { title: "Institutions", description: "Institutions behind published research on homeopathy, with their papers, authors and countries.", alternates: { canonical: "/institutions" } };
const SIZE = 30;

export default async function Institutions({ searchParams }: { searchParams: Promise<Search> }) {
  const state = readPlaces(await searchParams);
  const [{ items, total }, countries, { mine, signedIn }] = await Promise.all([catalog.institutions({ q: state.q, country: state.country, sort: state.sort, limit: SIZE, offset: (state.page - 1) * SIZE }), catalog.countries(), followState()]);
  return <>
    <PageHead title="Institutions"><p>Every institution named in the author addresses of a paper in this catalogue. The counts are papers here, not a ranking of quality. No institution has joined this site by being listed.</p><Publisher className="mt-1" /></PageHead>
    <form action="/institutions" className="flex flex-wrap items-end gap-3 border-b border-rule pb-4">
      <label className="min-w-56 flex-1"><span className="rail-title block">Name or initials</span><input name="q" type="search" defaultValue={state.q} maxLength={100} className="field h-10 py-1.5" /></label>
      <label className="min-w-36 max-sm:flex-1"><span className="rail-title block">Country</span><select name="country" defaultValue={state.country ?? ""} className="field h-10 py-1.5"><option value="">Any country</option>{countries.map((c) => <option key={c.name} value={c.name}>{c.name} ({num(c.n)})</option>)}</select></label>
      <label className="min-w-36 max-sm:flex-1"><span className="rail-title block">Order</span><select name="sort" defaultValue={state.sort} className="field h-10 py-1.5"><option value="papers">Most papers</option><option value="name">By name</option></select></label>
      <button className="btn btn-main max-sm:w-full">Show</button>
    </form>
    <p className="py-3 text-sm text-muted">{plural(total, "institution")}{state.country && ` in ${state.country}`}{state.q && ` matching “${state.q}”`}{(state.q || state.country) && <>. <Link className="link" href="/institutions">Show every institution</Link></>}</p>
    <PlaceRows className="grid-cols-2 gap-x-14 lg:grid" places={items} following={mine.institution} signedIn={signedIn} terms={state.q ? terms(state.q) : undefined} />
    {!items.length && <p className="py-14 text-center text-soft">{total ? <>There is no page {num(state.page)}. <Link className="link" href={pageHref("/institutions", { ...state, page: 1 })}>Go to the first page</Link>.</> : "No institution here matches. Try one word of its name, or its initials."}</p>}
    <Pager page={state.page} pages={Math.ceil(total / SIZE)} to={(page) => pageHref("/institutions", { ...state, page })} />
  </>;
}
