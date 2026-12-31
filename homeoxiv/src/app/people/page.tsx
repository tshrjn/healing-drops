import type { Metadata } from "next";
import Link from "@/components/link";
import { ListFilters } from "@/components/list-filters";
import { PageHead, Publisher } from "@/components/page-head";
import { CITED, Pager, PersonRows } from "@/components/people";
import { catalog } from "@/lib/catalog";
import { terms } from "@/lib/find";
import { institutionHref, num, plural } from "@/lib/format";
import { pageHref, readPeople, type Search } from "@/lib/params";
import { TOPIC_BY_ID, TOPICS } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "People", description: "Authors of published research on homeopathy, with their papers and institutions.", alternates: { canonical: "/people" } };
const SIZE = 30, SORTS = [["papers", "Most papers"], ["recent", "Most papers in the last two years"], ["cited", "Most cited"], ["name", "By name"]] as const;

export default async function People({ searchParams }: { searchParams: Promise<Search> }) {
  const asked = readPeople(await searchParams), place = asked.institution ? await catalog.institution(asked.institution) : null, state = { ...asked, institution: place?.id };
  const { items, total } = await catalog.authors({ q: state.q, topic: state.topic, institution: state.institution, sort: state.sort, limit: SIZE, offset: (state.page - 1) * SIZE });
  const pages = Math.ceil(total / SIZE), topic = state.topic && TOPIC_BY_ID.get(state.topic);
  return <>
    <PageHead title="People"><p>Everyone who wrote a paper in this catalogue. The counts are papers here, not a ranking of quality. Nobody has joined this site by being listed.</p><Publisher className="mt-1" /></PageHead>
    <ListFilters path="/people" label="Name" q={state.q} keep={{ institution: state.institution }} choices={[
      { name: "topic", label: "Writes mostly on", value: state.topic ?? "", options: [{ value: "", label: "Any topic" }, ...TOPICS.map((t) => ({ value: t.id, label: t.name }))] },
      { name: "sort", label: "Order", value: state.sort, options: SORTS.map(([value, label]) => ({ value, label })) },
    ]} />
    <p className="py-3 text-sm text-muted">{plural(total, "person", "people")}{topic && ` who ${total === 1 ? "writes" : "write"} mostly on ${topic.name.toLowerCase()}`}{state.q && ` named “${state.q}”`}{place && <> {total === 1 ? "has" : "have"} given <Link className="link" href={institutionHref(place.id)}>{place.name}</Link> as an address</>}{(state.q || topic || place) && <>. <Link className="link" href="/people">Show everyone</Link></>}{state.sort === "cited" && `. ${CITED}`}</p>
    <div>
      <PersonRows className="grid-cols-2 gap-x-14 lg:grid" people={items} terms={state.q ? terms(state.q) : undefined} />
      {!items.length && <p className="py-14 text-center text-soft">{total ? <>There is no page {num(state.page)}. <Link className="link" href={pageHref("/people", { ...state, page: 1 })}>Go to the first page</Link>.</> : "Nobody here matches. Try a surname on its own."}</p>}
      <Pager page={state.page} pages={pages} to={(page) => pageHref("/people", { ...state, page })} />
    </div>
  </>;
}
