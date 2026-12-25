import type { Metadata } from "next";
import Link from "@/components/link";
import { ListFilters } from "@/components/list-filters";
import { PageHead, Publisher } from "@/components/page-head";
import { CITED, followState, Pager, PlaceRows } from "@/components/people";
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
    <ListFilters path="/institutions" label="Name or initials" q={state.q} choices={[
      { name: "country", label: "Country", value: state.country ?? "", options: [{ value: "", label: "Any country" }, ...countries.map((c) => ({ value: c.name, label: `${c.name} (${num(c.n)})` }))] },
      { name: "sort", label: "Order", value: state.sort, options: [{ value: "papers", label: "Most papers" }, { value: "cited", label: "Most cited" }, { value: "name", label: "By name" }] },
    ]} />
    <p className="py-3 text-sm text-muted">{plural(total, "institution")}{state.country && ` in ${state.country}`}{state.q && ` matching “${state.q}”`}{(state.q || state.country) && <>. <Link className="link" href="/institutions">Show every institution</Link></>}{state.sort === "cited" && `. ${CITED}`}</p>
    <PlaceRows className="grid-cols-2 gap-x-14 lg:grid" places={items} following={mine.institution} signedIn={signedIn} terms={state.q ? terms(state.q) : undefined} />
    {!items.length && <p className="py-14 text-center text-soft">{total ? <>There is no page {num(state.page)}. <Link className="link" href={pageHref("/institutions", { ...state, page: 1 })}>Go to the first page</Link>.</> : "No institution here matches. Try one word of its name, or its initials."}</p>}
    <Pager page={state.page} pages={Math.ceil(total / SIZE)} to={(page) => pageHref("/institutions", { ...state, page })} />
  </>;
}
