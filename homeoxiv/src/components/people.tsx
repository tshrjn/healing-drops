import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "@/components/link";
import { db } from "@/db";
import { catalog, type PeopleQuery } from "@/lib/catalog";
import { authorHref, initials, institutionHref, num, plural } from "@/lib/format";
import type { AuthorEntry, InstitutionEntry } from "@/lib/people";
import { REMEDY_COMPANIES } from "@/lib/remedy-companies";
import { followsOf } from "@/lib/social";
import { TOPIC_BY_ID } from "@/lib/taxonomy";
import type { Term } from "@/lib/find";
import { getViewer } from "@/lib/viewer";
import { FollowButton } from "./client";
import { Marked } from "./marked";

/** First and last name. */
const letters = (name: string) => { const w = name.split(/\s+/).filter((x) => /^\p{L}/u.test(x)); return w.length > 2 ? initials(`${w[0]} ${w.at(-1)}`) : initials(name); };
export const Initials = ({ name, className = "size-10 text-sm" }: { name: string; className?: string }) => <span aria-hidden className={`grid shrink-0 place-items-center rounded-full bg-green-soft font-display font-semibold text-green ${className}`}>{letters(name)}</span>;

type Partner = { id: string; name: string; shared: number };
/** People or places that share papers with this one. */
export const Partners = ({ title, items, href }: { title: string; items: Partner[]; href: (id: string) => string }) => items.length > 0 && <section>
  <h2 className="rail-title">{title}</h2>
  <ul className="-mx-2">{items.map((p) => <li key={p.id}><Link href={href(p.id)} className="flex min-h-7.5 items-center justify-between gap-3 rounded-md px-2 text-sm text-soft hover:bg-sunk hover:text-ink pointer-coarse:min-h-11"><span>{p.name}</span><span className="shrink-0 text-muted tabular-nums">{num(p.shared)}<span className="sr-only"> papers together</span></span></Link></li>)}</ul>
</section>;

/** The list, its filters and a panel of names. On a phone the panel comes last. */
export const WithRail = ({ filters, feed, children }: { filters: React.ReactNode; feed: React.ReactNode; children: React.ReactNode }) => <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
  <div className="lg:col-start-2 lg:row-start-2 lg:pt-6">{filters}</div>
  <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">{feed}</div>
  <div className="mt-8 space-y-6 lg:col-start-2 lg:row-start-1 lg:mt-3">{children}</div>
</div>;

/** What the reader follows, for the buttons beside a list. */
export async function followState() {
  const me = await getViewer();
  return { signedIn: !!me, mine: db && me ? await followsOf(db, me.id) : { author: [], institution: [], topic: [] } };
}

/** What an order by citations counts. */
export const CITED = "Ordered by the citations of their papers on homeopathy here, as counted by Europe PMC. Retracted papers and other reports of a retracted trial are left out. Papers are cited to criticise as well as to support.";
const cited = (n: number | undefined) => n !== undefined && <>{plural(n, "citation")}, </>;

export const PlaceRows = ({ places, following, signedIn, terms, className = "" }: { places: InstitutionEntry[]; following: string[]; signedIn: boolean; terms?: Term[]; className?: string }) => <ul className={className}>{places.map((i) => <li key={i.id} className="flex items-center gap-3 border-t border-rule py-2.5">
  <div className="min-w-0 flex-1"><Link href={institutionHref(i.id)} className="name -my-1 inline-block py-1 font-semibold pointer-coarse:-mt-3 pointer-coarse:-mb-4 pointer-coarse:pt-3 pointer-coarse:pb-4"><Marked text={i.name} terms={terms} /></Link><p className="text-[0.8125rem] text-muted">{i.country && !i.name.includes(i.country) && `${i.country}, `}{cited(i.citations)}{plural(i.paperCount, "paper")}{REMEDY_COMPANIES[i.id] && <span className="chip ml-2">Remedy company</span>}</p></div>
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
  return <ul className={className}>{people.map((a) => <li key={a.id} className="flex items-center gap-3 border-t border-rule py-2.5">
    <Initials name={a.name} />
    <div className="min-w-0 flex-1">
      <Link href={authorHref(a.id)} className="name -my-1 inline-block py-1 font-semibold pointer-coarse:-mt-4 pointer-coarse:pt-4"><Marked text={a.name} terms={terms} /></Link>
      {place.has(a.institutionIds[0]) && <p className="text-sm text-soft"><Link href={institutionHref(a.institutionIds[0])} className="name inline-block max-w-full truncate py-0.5 align-bottom pointer-coarse:py-1.5">{place.get(a.institutionIds[0])}</Link></p>}
      <p className="text-[0.8125rem] text-muted">{note?.(a) ?? <>{cited(a.citations)}{plural(a.paperCount, "paper")}{a.topics.length > 0 && <span className="max-sm:hidden">, mostly on {a.topics.slice(0, 2).map((t) => TOPIC_BY_ID.get(t)?.name).filter(Boolean).join(" and ")}</span>}</>}</p>
    </div>
    <FollowButton quiet kind="author" id={a.id} name={a.name} initial={mine.author.includes(a.id)} signedIn={signedIn} />
  </li>)}</ul>;
}

/** Authors with the most recent papers whom the reader does not follow yet, from a topic they follow when there is one. */
export async function PeopleToFollow({ className = "", topic }: { className?: string; topic?: string }) {
  const { mine } = await followState();
  const about = topic ?? mine.topic[0], ask: PeopleQuery = { sort: "recent", limit: 30 };
  const { items } = await catalog.authors({ ...ask, topic: about });
  const people = items.filter((a) => a.recentCount > 0 && !mine.author.includes(a.id)).slice(0, 5);
  if (!people.length) return null;
  return <section aria-labelledby="to-follow" className={className}>
    <h2 id="to-follow" className="font-display text-xl font-semibold">People to follow</h2>
    <p className="mb-1 text-sm text-muted">Authors with the most papers here in the last two years{about && TOPIC_BY_ID.has(about) && ` who write on ${TOPIC_BY_ID.get(about)!.name.toLowerCase()}`}. It is a count, not a measure of quality.</p>
    <PersonRows people={people} note={(a) => <>{num(a.recentCount)} recent, {num(a.paperCount)} in all</>} />
    <p className="mt-2"><Link className="link text-sm" href="/people">See all people</Link></p>
  </section>;
}
