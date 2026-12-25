import type { Metadata } from "next";
import Link from "@/components/link";
import { FollowButton } from "@/components/client";
import { PageHead } from "@/components/page-head";
import { followState, PeopleToFollow, PersonRows } from "@/components/people";
import { catalog } from "@/lib/catalog";
import { institutionHref, num, plural } from "@/lib/format";
import { TOPICS } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "Explore", description: "Browse homeopathy research by condition, field, institution and author.", alternates: { canonical: "/explore" } };

export default async function Explore() {
  const [stats, places, people, { mine, signedIn }] = await Promise.all([catalog.stats(), catalog.institutions({ limit: 20 }), catalog.authors({ limit: 15 }), followState()]);
  return <>
    <PageHead title="Explore"><p>{plural(stats.papers, "paper")} about homeopathy{stats.mentions > 0 && <> and {num(stats.mentions)} more that only {stats.mentions === 1 ? "mentions" : "mention"} it</>}, from {plural(stats.institutions, "institution")} and {plural(stats.authors, "author")}.</p></PageHead>
    {(["Condition", "Field"] as const).map((g) => <section key={g} className="mb-8"><h2 className="mb-1 font-display text-xl font-semibold">{g === "Condition" ? "Conditions" : "Fields"}</h2>
      <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{TOPICS.filter((t) => t.group === g).map((t) => <li key={t.id} className="flex items-start gap-3 border-t border-rule py-3">
        <Link href={`/topic/${t.id}`} className="group block min-w-0 flex-1"><span className="font-semibold group-hover:text-green">{t.name}</span> <span className="text-sm text-muted tabular-nums">{num(stats.topics[t.id] ?? 0)}<span className="sr-only"> papers</span></span><span className="block text-sm text-soft">{t.blurb}</span></Link>
        <FollowButton quiet kind="topic" id={t.id} name={t.name} initial={mine.topic.includes(t.id)} signedIn={signedIn} />
      </li>)}</ul>
    </section>)}
    <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-2">
      <section><h2 className="font-display text-xl font-semibold">Institutions</h2><p className="mb-1 text-sm text-muted">By number of papers here. Taken from author addresses.</p>
        <ul>{places.items.map((i) => <li key={i.id} className="flex items-center gap-3 border-t border-rule py-2.5 first:border-0">
          <div className="min-w-0 flex-1"><Link href={institutionHref(i.id)} className="-my-1 inline-block py-1 font-semibold hover:text-green hover:underline">{i.name}</Link><p className="text-[0.8125rem] text-muted">{i.country && !i.name.includes(i.country) && `${i.country}, `}{plural(i.paperCount, "paper")}</p></div>
          <FollowButton quiet kind="institution" id={i.id} name={i.name} initial={mine.institution.includes(i.id)} signedIn={signedIn} />
        </li>)}</ul>
        {!places.items.length && <p className="text-soft">None in the catalogue yet.</p>}
      </section>
      <div className="space-y-10">
        <PeopleToFollow />
        <section><h2 className="font-display text-xl font-semibold">Authors</h2><p className="mb-1 text-sm text-muted">By number of papers here. It is a count, not a ranking of quality.</p>
          <PersonRows people={people.items} />
          {people.total > 15 && <p className="mt-2"><Link className="link text-sm" href="/people">See all {num(people.total)} people</Link></p>}
        </section>
      </div>
    </div>
  </>;
}
