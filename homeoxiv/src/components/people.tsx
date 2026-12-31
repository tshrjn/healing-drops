import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "@/components/link";
import { catalog, type PeopleQuery } from "@/lib/catalog";
import { authorHref, initials, institutionHref, num, papersOf, plural } from "@/lib/format";
import { liveDb } from "@/lib/live";
import type { AuthorEntry, InstitutionEntry } from "@/lib/people";
import { personColours } from "./cover";
import { CompanyChip } from "./details";
import { followsOf } from "@/lib/social";
import { TOPIC_BY_ID } from "@/lib/taxonomy";
import type { Term } from "@/lib/find";
import { getViewer } from "@/lib/viewer";
import { FollowButton } from "./client";
import { COUNTED } from "./page-head";
import { Marked } from "./marked";
import { Rail, ToPapers } from "./more";

/** First and last name. */
const letters = (name: string) => { const w = name.split(/\s+/).filter((x) => /^\p{L}/u.test(x)); return w.length > 2 ? initials(`${w[0]} ${w.at(-1)}`) : initials(name); };
export const Initials = ({ id, name, className = "size-10 text-sm" }: { id: string; name: string; className?: string }) => <span aria-hidden style={personColours(id)} className={`tint grid shrink-0 place-items-center rounded-full font-display font-semibold ${className}`}>{letters(name)}</span>;

type Partner = { id: string; name: string; shared: number };
/** Names with a number each: a list in the column of a wide screen, and one row that scrolls sideways above the papers of a narrow one. */
export const NameList = ({ title, note, items, more }: { title: string; /** What the numbers count, where there is room to say it. */ note?: string; items: { id: string; name: string; href: string; n: number; /** Those papers. */ papers: string; of: string }[]; more?: { href: string; label: string } }) => items.length > 0 && <section className="max-lg:flex max-lg:items-center max-lg:gap-x-3">
  <h2 className="rail-title max-lg:mb-0 max-lg:shrink-0">{title}</h2>{note && <p className="-mt-1 mb-1 text-sm text-muted max-lg:hidden">{note}</p>}
  <Rail className="min-w-0 max-lg:-mr-4 max-lg:flex-1 max-lg:pr-4 lg:block lg:overflow-visible lg:[mask-image:none]">
    <ul className="max-lg:flex max-lg:gap-x-4 lg:-mx-2">{items.map((p) => <li key={p.id} className="flex text-sm text-soft max-lg:whitespace-nowrap lg:rounded-md lg:hover:bg-sunk">
      <Link href={p.href} className="flex min-h-7.5 min-w-0 items-center hover:text-ink max-lg:hover:underline lg:flex-1 lg:px-2 pointer-coarse:min-h-11 pointer-coarse:underline pointer-coarse:decoration-control pointer-coarse:underline-offset-3">{p.name}</Link>
      <Link href={p.papers} scroll={false} aria-label={`${plural(p.n, "paper")} ${p.of} ${p.name}`} title={`Show ${p.n === 1 ? "this paper" : `these ${num(p.n)} papers`}`} className="flex min-w-7.5 shrink-0 items-center justify-center text-muted lg:justify-end lg:pr-2 tabular-nums underline decoration-control underline-offset-3 hover:text-ink lg:rounded-md pointer-coarse:min-h-11 pointer-coarse:min-w-11">{num(p.n)}</Link>
    </li>)}</ul>
    {more && <Link className="link text-sm max-lg:ml-4 max-lg:shrink-0 max-lg:whitespace-nowrap pointer-coarse:inline-block pointer-coarse:py-3" href={more.href}>{more.label}</Link>}
  </Rail>
</section>;
/** People or places that share papers with this one. */
export const Partners = ({ title, items, href, papers }: { title: string; items: Partner[]; href: (id: string) => string; /** The list of what they share. */ papers: (id: string) => string }) => <NameList title={title} items={items.map((p) => ({ id: p.id, name: p.name, href: href(p.id), n: p.shared, papers: papers(p.id), of: "together with" }))} />;

/** The list, its filters, and what there is to say about the person or place: beside the list on a wide screen, and in a few short rows above it on a narrow one. */
export const WithRail = ({ filters, feed, children, last }: { filters: React.ReactNode; feed: React.ReactNode; children: React.ReactNode; /** What a narrow screen has below the list. */ last?: React.ReactNode }) => <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-10"><ToPapers />
  <div className="max-lg:mb-2 lg:col-start-2 lg:row-start-1 lg:mt-3 lg:space-y-6">{children}</div>
  <div className="relative lg:contents">
    <div className="lg:col-start-2 lg:row-start-3 lg:pt-6">{filters}</div>
    <div className="min-w-0 lg:col-start-1 lg:row-span-3 lg:row-start-1">{feed}</div>
  </div>
  {last && <div className="mt-6 lg:col-start-2 lg:row-start-2">{last}</div>}
</div>;

/** What the reader follows, for the buttons beside a list. */
export async function followState() {
  const [db, me] = await Promise.all([liveDb(), getViewer()]);
  return { signedIn: !!me, mine: db && me ? await followsOf(db, me.id) : { author: [], institution: [], topic: [] } };
}

/** What an order by citations counts. */
export const CITED = `Ordered by citations, as counted by Europe PMC. ${COUNTED}`;
const cited = (n: number | undefined) => n !== undefined && <>{plural(n, "citation")}, </>;

export const PlaceRows = ({ places, following, signedIn, terms, className = "" }: { places: InstitutionEntry[]; following: string[]; signedIn: boolean; terms?: Term[]; className?: string }) => <ul className={className}>{places.map((i) => <li key={i.id} data-row className="flex items-center gap-3 border-t border-rule py-2.5">
  <div className="min-w-0 flex-1"><Link href={institutionHref(i.id)} className="name -my-1 inline-block py-1 font-semibold pointer-coarse:-mt-3 pointer-coarse:-mb-4 pointer-coarse:pt-3 pointer-coarse:pb-4"><Marked text={i.name} terms={terms} /></Link><p className="text-note text-muted">{i.country && !i.name.includes(i.country) && `${i.country}, `}{cited(i.citations)}{plural(i.paperCount, "paper")}<CompanyChip id={i.id} /></p></div>
  <FollowButton quiet kind="institution" id={i.id} name={i.name} initial={following.includes(i.id)} signedIn={signedIn} />
</li>)}</ul>;

/** `to` makes the address of a page. */
export const Pager = ({ page, pages, to }: { page: number; pages: number; to: (page: number) => string }) => pages > 1 && page <= pages && <nav aria-label="Pages" className="flex items-center justify-between py-6">
  {page > 1 ? <Link className="btn" href={to(page - 1)}><ArrowLeft size={15} aria-hidden />Previous</Link> : <span className="w-24" />}
  <span className="text-sm text-muted">Page {num(page)} of {num(pages)}</span>
  {page < pages ? <Link className="btn" href={to(page + 1)}>Next<ArrowRight size={15} aria-hidden /></Link> : <span className="w-24" />}
</nav>;

export async function PersonRows({ people, note, terms, className = "" }: { people: AuthorEntry[]; className?: string; note?: (a: AuthorEntry) => React.ReactNode; terms?: Term[] }) {
  const [{ mine, signedIn }, places] = await Promise.all([followState(), catalog.institutions({ ids: [...new Set(people.flatMap((a) => a.institutionIds.slice(0, 1)))], limit: 200 })]);
  const place = new Map(places.items.map((i) => [i.id, i.name]));
  return <ul className={className}>{people.map((a) => <li key={a.id} data-row className="flex items-center gap-3 border-t border-rule py-2.5">
    <Initials id={a.id} name={a.name} />
    <div className="min-w-0 flex-1">
      <Link href={authorHref(a.id)} className="name -my-1 inline-block py-1 font-semibold pointer-coarse:-mt-5 pointer-coarse:pt-5"><Marked text={a.name} terms={terms} /></Link>
      {place.has(a.institutionIds[0]) && <p className="text-sm text-soft"><Link href={institutionHref(a.institutionIds[0])} className="name inline-block max-w-full truncate py-0.5 align-bottom pointer-coarse:relative pointer-coarse:-mb-4.5 pointer-coarse:pb-5">{place.get(a.institutionIds[0])}</Link></p>}
      <p className="text-note text-muted first-letter:uppercase">{note?.(a) ?? <>{cited(a.citations)}{papersOf(a)}{a.topics.length > 0 && <span className="max-sm:hidden">, mostly on {a.topics.slice(0, 2).map((t) => TOPIC_BY_ID.get(t)?.name).filter(Boolean).join(" and ")}</span>}</>}</p>
    </div>
    <FollowButton quiet kind="author" id={a.id} name={a.name} initial={mine.author.includes(a.id)} signedIn={signedIn} />
  </li>)}</ul>;
}

/** Authors with the most recent papers whom the reader does not follow yet, from a topic they follow when there is one. */
export async function PeopleToFollow({ className = "", topic, wide }: { className?: string; topic?: string; /** Nothing stands beside it, so two fit side by side. */ wide?: boolean }) {
  const { mine } = await followState();
  const about = topic ?? mine.topic[0], ask: PeopleQuery = { sort: "recent", limit: 30 };
  const { items } = await catalog.authors({ ...ask, topic: about });
  const people = items.filter((a) => a.recentCount > 0 && !mine.author.includes(a.id)).slice(0, wide ? 6 : 5);
  if (!people.length) return null;
  return <section aria-labelledby="to-follow" className={`${wide ? "" : "max-w-150"} ${className}`}>
    <h2 id="to-follow" className="font-display text-xl font-semibold">People to follow</h2>
    <p className="mb-1 text-sm text-muted">Authors with the most papers here in the last two years{about && TOPIC_BY_ID.has(about) && ` who write on ${TOPIC_BY_ID.get(about)!.name.toLowerCase()}`}. It is a count, not a measure of quality.</p>
    <PersonRows className={wide ? "grid-cols-2 gap-x-14 lg:grid" : ""} people={people} note={(a) => <>{num(a.recentCount)} recent, {num(a.paperCount)} in all</>} />
    <p className="mt-2"><Link className="link text-sm pointer-coarse:py-3" href="/people">See all people</Link></p>
  </section>;
}
