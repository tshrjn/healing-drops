import type { Metadata } from "next";
import Link from "@/components/link";
import { FollowButton } from "@/components/client";
import { PageHead, Publisher } from "@/components/page-head";
import { followState, PeopleToFollow, PersonRows, PlaceRows } from "@/components/people";
import { Notices } from "@/components/paper-card";
import { catalog } from "@/lib/catalog";
import { day, num, paperHref, plural } from "@/lib/format";
import { canUseAccounts, isAway, liveDb } from "@/lib/live";
import { recentDiscussions } from "@/lib/social";
import { studyLabel, TOPICS } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "Explore", description: "Browse homeopathy research by condition, field, institution and author.", alternates: { canonical: "/explore" } };

/** Which papers readers are talking about. Not what they say: a reader's words belong on the paper's own page, beside its facts. */
async function Discussions() {
  const [db, away, open] = await Promise.all([liveDb(), isAway(), canUseAccounts()]), recent = db ? await recentDiscussions(db, 5) : [], cards = await catalog.cards(recent.map((r) => r.id));
  return <section aria-labelledby="discussions"><h2 id="discussions" className="font-display text-xl font-semibold">Recent discussions</h2>
    {recent.length ? <><p className="mb-1 text-sm text-muted">Papers with the newest comments by readers.</p>
      <ul>{recent.flatMap(({ id, comments, latest }) => { const p = cards.find((c) => c.id === id); return p ? [<li key={id} data-row className="border-t border-rule py-2.5">
        <Link href={`${paperHref(id)}#discussion`} className={`block font-display leading-snug font-medium hover:text-green pointer-coarse:py-2 ${p.isRetracted ? "line-through decoration-warn decoration-1" : ""}`}>{p.title}</Link>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-note text-muted"><span>{studyLabel(p.studyType, p.alone)}, {plural(comments, "comment")}, the latest on {day(latest.toISOString())}</span><Notices paper={p} /></p>
      </li>] : []; })}</ul>
      <p className="mt-2"><Link className="link text-sm" href="/?sort=discussed">See the most discussed papers</Link></p></>
    : <p className="mt-1 max-w-[60ch] text-soft">{away ? "Comments cannot be read right now. Try again in a few minutes." : open ? "No discussions yet. Every paper has a place for one at the foot of its page, and anyone with an account can start it. It is listed here once that account is a day old." : "There are no comments yet, because accounts are not open."}</p>}
  </section>;
}

export default async function Explore() {
  const [stats, places, people, { mine, signedIn }] = await Promise.all([catalog.stats(), catalog.institutions({ limit: 15 }), catalog.authors({ limit: 15 }), followState()]);
  return <>
    <PageHead title="Explore"><p>{plural(stats.about, "paper")} about homeopathy{stats.mentions > 0 && <> and {num(stats.mentions)} more that only {stats.mentions === 1 ? "mentions" : "mention"} it</>}, from {plural(stats.institutions, "institution")} and {plural(stats.authors, "author")}.</p><Publisher className="mt-1" /></PageHead>
    {(["Condition", "Field"] as const).map((g) => <section key={g} className="mb-8"><h2 className="mb-1 font-display text-xl font-semibold">{g === "Condition" ? "Conditions" : "Fields"}</h2>
      <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{TOPICS.filter((t) => t.group === g).map((t) => <li key={t.id} data-row className="flex items-start gap-3 border-t border-rule py-3">
        <Link href={`/topic/${t.id}`} className="group block min-w-0 flex-1"><span className="font-semibold group-hover:text-green">{t.name}</span> <span className="text-sm text-muted tabular-nums">{num(stats.topics[t.id] ?? 0)}<span className="sr-only"> papers</span></span><span className="block text-sm text-soft">{t.blurb}</span></Link>
        <FollowButton quiet kind="topic" id={t.id} name={t.name} initial={mine.topic.includes(t.id)} signedIn={signedIn} />
      </li>)}</ul>
    </section>)}
    <div className="grid grid-cols-1 items-start gap-x-14 gap-y-10 lg:grid-cols-2">
      <section><h2 className="font-display text-xl font-semibold">Institutions</h2><p className="mb-1 text-sm text-muted">By number of papers here. Taken from author addresses.</p>
        <PlaceRows places={places.items} following={mine.institution} signedIn={signedIn} />
        {!places.items.length && <p className="text-soft">None in the catalogue yet.</p>}
        {places.total > places.items.length && <p className="mt-2"><Link className="link text-sm" href="/institutions">See all {num(places.total)} institutions</Link></p>}
      </section>
      <div className="space-y-10">
        <Discussions />
        <PeopleToFollow />
        <section><h2 className="font-display text-xl font-semibold">Authors</h2><p className="mb-1 text-sm text-muted">By number of papers here. It is a count, not a ranking of quality.</p>
          <PersonRows people={people.items} />
          {people.total > 15 && <p className="mt-2"><Link className="link text-sm" href="/people">See all {num(people.total)} people</Link></p>}
        </section>
      </div>
    </div>
  </>;
}
