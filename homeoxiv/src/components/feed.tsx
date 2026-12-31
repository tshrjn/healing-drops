import { Check, Download, Rss, Search, X } from "lucide-react";
import Link from "@/components/link";
import { catalog, PAGE_SIZE, type Catalog } from "@/lib/catalog";
import { feedPath, num, plural, signInPath, signUpPath } from "@/lib/format";
import { terms } from "@/lib/find";
import { EXPORTED, exportHref, feedHref, filtersOn, listQuery, narrows, NO_FILTERS, type FeedState } from "@/lib/params";
import { facetsOf, followed, found, type ListOf } from "@/lib/lists";
import { canUseAccounts, isAway, liveDb } from "@/lib/live";
import { activityOf } from "@/lib/social";
import { OUTCOMES, STUDY_TYPES, TOPICS, TOPIC_BY_ID, type Outcome } from "@/lib/taxonomy";
import type { StudyType } from "@/lib/types";
import { getViewer } from "@/lib/viewer";
import { Menu } from "./client";
import { FilterSheet } from "./filter-sheet";
import { Rail } from "./more";
import { PaperCard } from "./paper-card";
import { Pager, PeopleToFollow } from "./people";
import { PickField } from "./pick-field";

type Props = ListOf & { empty?: React.ReactNode; /** The list, when the page has already asked for it. */ listed?: ReturnType<Catalog["list"]> };

const TABS: { sort: FeedState["sort"]; label: string; note?: string }[] = [
  { sort: "new", label: "New" },
  { sort: "trending", label: "Trending", note: "Papers readers here starred or commented on in the last 30 days. Accounts less than a day old do not count yet. Retracted papers and other reports of a retracted trial are left out. Popularity is not evidence that a study is right or a treatment works." },
  { sort: "starred", label: "Most starred", note: "Papers most readers here have starred. Accounts less than a day old do not count yet. Retracted papers and other reports of a retracted trial are left out. Popularity is not evidence that a study is right or a treatment works." },
  { sort: "discussed", label: "Most discussed", note: "By how many readers here have commented on a paper. A reader counts once for each paper, and not until their account is a day old. Retracted papers and other reports of a retracted trial are left out. A discussion is not evidence that a study is right or a treatment works." },
  { sort: "cited", label: "Most cited", note: "By citation count in Europe PMC. Retracted papers and other reports of a retracted trial are left out. Papers are cited to criticise as well as to support." },
  { sort: "following", label: "Following" },
];

/** The list with this one taken out, or put in when it was not there. */
function toggled<T>(list: T[] | undefined, one: T): T[] | undefined {
  const next = list?.includes(one) ? list.filter((x) => x !== one) : [...(list ?? []), one];
  return next.length ? next : undefined;
}

const TRIALS: StudyType[] = ["rct", "clinical-trial"];
/** A form cannot keep what is after the question mark in its address, so the rest of it goes along as hidden fields. */
const Rest = ({ href }: { href: string }) => [...new URLSearchParams(href.split("?")[1])].map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);

const FOLLOWING = "/?sort=following";
/** A list that fills by what readers do, before they have done it: what it is for, and where to go from here. */
const Waiting = ({ title, actions, children }: { title: string; actions: React.ReactNode; children: React.ReactNode }) => <div className="max-w-[60ch] pt-5 pb-7 sm:pt-7">
  <h2 className="font-display text-xl font-semibold">{title}</h2><div className="mt-1.5 text-soft">{children}</div><div className="mt-4 flex flex-wrap gap-2">{actions}</div>
</div>;

/** Papers under a heading of their own, below or in place of a list. */
export async function Shelf({ id, title, note, papers, more, terms: mark }: { id: string; title: string; note?: string; papers: Awaited<ReturnType<Catalog["list"]>>["items"]; more?: { href: string; label: string }; terms?: ReturnType<typeof terms> }) {
  const [db, me] = await Promise.all([liveDb(), getViewer()]), activity = await activityOf(db, me?.id, papers.map((p) => p.id));
  return papers.length > 0 && <section aria-labelledby={id}><div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-rule pb-2"><h2 id={id} className="font-display text-xl font-semibold">{title}</h2>{more && <Link className="link text-sm" href={more.href}>{more.label}</Link>}{note && <p className="w-full text-sm text-muted">{note}</p>}</div>
    {papers.map((p) => <PaperCard key={p.id} paper={p} activity={activity.get(p.id)} signedIn={!!me} terms={mark} />)}
  </section>;
}

export async function Feed({ path, state, fallback, scope, empty, listed }: Props) {
  const [db, me, away, open] = await Promise.all([liveDb(), getViewer(), isAway(), canUseAccounts()]);
  const narrow = narrows(state, scope);
  const [{ items, total, last }, place, by, other, partner] = await Promise.all([listed ?? found(state, scope), scope?.institution || state.institution ? catalog.institution((scope?.institution ?? state.institution)!) : null, state.by ? catalog.author(state.by) : null, state.with ? catalog.author(state.with) : null, state.partner ? catalog.institution(state.partner) : null]);
  const activity = await activityOf(db, me?.id, items.map((p) => p.id)), marked = state.q ? terms(state.q) : undefined;
  const href = (c: Partial<FeedState>) => feedHref(path, state, c, fallback);
  const pages = Math.ceil(total / PAGE_SIZE);
  const follows = await followed(state), following = !!follows && follows.author.length + follows.institution.length + follows.topic.length > 0;
  // Where readers have done nothing yet, there is still something to read.
  const quiet = !total && !narrows(state, {}) && !filtersOn(state) && state.sort !== "following";
  const [trials, ever] = quiet ? await Promise.all([catalog.list({ sort: "new", study: TRIALS, about: true, sound: true, pageSize: 5, ...scope }), state.sort === "trending" ? catalog.list({ sort: "starred", pageSize: 1, ...scope }).then((r) => r.total) : 0]) : [null, 0];
  const tabs = [
    ...(state.q ? [{ sort: "relevance", label: "Best match" } as (typeof TABS)[number]] : []),
    ...TABS.filter((t) => t.sort !== "following" || !(scope || state.q)),
  ];
  const years = state.from && state.to ? (state.from === state.to ? `${state.from}` : `${state.from} to ${state.to}`) : state.from ? `Since ${state.from}` : state.to ? `Up to ${state.to}` : null;
  // A search page has its box at the top. On the page of a person, place or topic the words look only through its own papers.
  const inside = !!(scope?.author || scope?.institution || scope?.topic), words = inside && state.q ? { label: `“${state.q}”`, href: href({ q: undefined, sort: fallback }) } : null;
  const active = [
    words,
    ...(state.study ?? []).map((s) => ({ label: STUDY_TYPES[s].label, href: href({ study: toggled(state.study, s) }) })), ...(state.topic ?? []).map((t) => ({ label: TOPIC_BY_ID.get(t)!.name, href: href({ topic: toggled(state.topic, t) }) })),
    state.with && { label: `With ${other?.name ?? "an unknown author"}`, href: href({ with: undefined }) }, state.partner && { label: `With ${partner?.name ?? "an unknown institution"}`, href: href({ partner: undefined }) }, state.by && { label: `By ${by?.name ?? "an unknown author"}`, href: href({ by: undefined }) },
    state.outcome && { label: OUTCOMES[state.outcome].label, href: href({ outcome: undefined }) }, state.institution && { label: place?.name ?? "Unknown institution", href: href({ institution: undefined }) }, state.journal && { label: state.journal, href: href({ journal: undefined }) }, state.company && { label: COMPANY[state.company], href: href({ company: undefined }) },
    years && { label: years, href: href({ from: undefined, to: undefined }) }, state.oa && { label: "Open access", href: href({ oa: false }) }, state.pdf && { label: "Has PDF", href: href({ pdf: false }) }, state.discussed && { label: "Has discussion", href: href({ discussed: false }) }, state.figures && { label: "Has figures", href: href({ figures: false }) }, state.full && { label: "Summary from the full paper", href: href({ full: false }) },
    narrow && state.mentions && { label: "With passing mentions", href: href({ mentions: false }) },
  ].filter((x) => !!x);
  const tab = tabs.find((t) => t.sort === state.sort) ?? tabs[0], from = (state.page - 1) * PAGE_SIZE;

  // The feed always has the newest papers of this page, whatever the filters, so it is offered only beside that list.
  const rss = path !== "/search" && state.sort === "new" && !active.length && <a href={feedPath(path)} type="application/rss+xml" className="name font-medium whitespace-nowrap pointer-coarse:py-3"><Rss size={14} aria-hidden className="mr-1 inline align-[-0.125rem]" />RSS<span className="sr-only"> feed of new papers</span></a>;

  const browse = <Link className="btn" href={href({ ...NO_FILTERS, sort: "new" })}>Browse the newest papers</Link>;
  // Stars, follows and comments are in the database only. Without it they are unknown, which is not the same as none.
  const needs = state.discussed || state.sort === "discussed" ? "discussed" : ["starred", "trending", "following"].includes(state.sort) ? state.sort : null;
  const waits = away && needs ? { title: { discussed: "Discussions cannot be read right now", starred: "Stars cannot be counted right now", trending: "Stars and comments cannot be counted right now", following: "Whom you follow cannot be looked up right now" }[needs as "starred"], text: <p>The part of the site that holds accounts and comments is not answering. Try again in a few minutes. The papers themselves can still be read and searched.</p>, actions: <Link className="btn" href={href({ discussed: undefined, ...(state.discussed && state.sort !== "discussed" ? {} : { sort: "new" as const }) })}>{state.discussed && state.sort !== "discussed" ? "Show papers without this filter" : "Browse the newest papers"}</Link> }
    : total || active.length ? null
    : state.sort === "following" ? (!open ? { title: "Following is not open yet", text: <p>It will list the new papers of the authors, institutions and topics you follow. Accounts are not open yet, so nobody can follow for now.</p>, actions: browse }
      : me ? { title: "New papers from whom you follow", text: <p>{following ? "Nothing here is by the authors or institutions, or on the topics, that you follow." : "You do not follow anyone yet. Follow an author, an institution or a topic with the button on its page, and their papers are listed here, the newest first."}</p>, actions: <><Link className="btn btn-main" href="/explore">Find topics and people</Link>{browse}</> }
      : { title: "New papers from whom you follow", text: <p>Follow authors, institutions and topics, and this page lists their papers, the newest first. A note under the bell tells you when a new one is added. You need an account for that, so that the list is yours on every device.</p>, actions: <><Link className="btn btn-main" href={signInPath(FOLLOWING)}>Sign in</Link><Link className="btn" href={signUpPath(FOLLOWING)}>Create an account</Link></> })
    : state.sort === "trending" ? { title: "Nothing is trending right now", text: <p>No reader has starred or commented on a paper {scope ? "here " : ""}in the last 30 days. Papers appear here when readers do.</p>, actions: <>{ever > 0 && <Link className="btn" href={href({ sort: "starred" })}>See the most starred of all time</Link>}{browse}</> }
    : state.sort === "discussed" ? { title: "No discussions yet", text: <p>{open ? <>No paper {scope ? "here " : ""}has a comment yet by an account more than a day old. Every paper has a discussion at the foot of its page, and anyone with an account can start it.</> : "Every paper has a place for a discussion at the foot of its page. Accounts are not open yet, so nobody can comment for now."}</p>, actions: browse }
    : state.sort === "starred" ? { title: "No stars yet", text: <p>No paper {scope ? "here " : ""}has been starred yet by an account more than a day old. A star keeps a paper in your library, and counts here.</p>, actions: browse }
    : null;

  // A list has these at its top as well, where there is room, and a phone has them only below it.
  const quick = total > 0 && state.sort !== "following" && <span className="whitespace-nowrap">{total > EXPORTED ? `First ${num(EXPORTED)} as` : "Save as"}{(["bib", "ris"] as const).map((as) => <a key={as} className="name ml-1.5 font-medium pointer-coarse:py-3" href={exportHref(state, as, scope)} rel="nofollow" download title={`${total > EXPORTED ? `The first ${num(EXPORTED)} papers of this list` : "This list"} for a reference manager`}>.{as}</a>)}</span>;
  const files = (total > 0 && state.sort !== "following") && <nav aria-label="These papers for a reference manager" className="flex flex-wrap items-center gap-2 border-t border-rule py-4 text-sm text-soft"><span className="mr-1">{total > EXPORTED ? `The first ${num(EXPORTED)} papers of this list` : total > 1 ? `All ${num(total)} papers of this list` : "This paper"} for a reference manager:</span>{(["bib", "ris"] as const).map((as) => <a key={as} className="btn px-3" href={exportHref(state, as, scope)} rel="nofollow" download><Download size={14} aria-hidden />.{as}</a>)}</nav>;

  return (
    <section aria-label="Papers">
      {inside && (total > 10 || active.length > 0) && <form action={path} role="search" aria-label="Search these papers" className="relative mt-3 max-w-xl sm:mb-1">
        <Rest href={href({ q: undefined, sort: "relevance" })} />
        <input key={state.q} name="q" type="search" defaultValue={state.q} maxLength={200} required aria-label="Search these papers" placeholder="Search these papers" autoComplete="off" className="field h-10 py-1.5 pr-11 pointer-coarse:h-11" />
        <button className="absolute right-0 bottom-0 grid h-10 w-10 place-items-center rounded-lg text-muted hover:text-ink pointer-coarse:h-11 pointer-coarse:w-11" aria-label="Search"><Search size={17} aria-hidden /></button>
      </form>}
      <div className="hidden sm:block xl:flex xl:items-center xl:justify-between xl:gap-5 xl:border-b xl:border-rule"><nav aria-label="Sort papers" className="flex flex-wrap gap-x-5 border-rule max-xl:border-b">
        {tabs.map((t) => <Link key={t.sort} href={href({ sort: t.sort })} aria-current={state.sort === t.sort ? "page" : undefined} scroll={false} className="-mb-px border-b-2 border-transparent py-2 font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current]:border-green aria-[current]:text-ink pointer-coarse:py-3">{t.label}</Link>)}
      </nav>{total > 0 && <p className="shrink-0 text-sm text-muted tabular-nums max-xl:pt-2.5">{state.page > 1 && items.length ? <>{num(from + 1)} to {num(from + items.length)} of {num(total)}<span className="sr-only"> papers</span></> : plural(total, "paper")}{quick && <><span aria-hidden className="mx-2 text-rule-strong">/</span>{quick}</>}{rss && <><span aria-hidden className="mx-2 text-rule-strong">/</span>{rss}</>}</p>}</div>
      {/* All the choices do not fit across a phone, so there they open from one button, on the row that starts with Filters. */}
      <div className="absolute top-0 right-0 flex h-11 items-center gap-3 sm:hidden">
        {total > 0 && <span className="text-sm text-muted tabular-nums max-[22.5rem]:hidden">{plural(total, "paper")}</span>}
        <Menu label={<><span className="font-normal text-muted">Sort</span> {tab.label}</>}><nav aria-label="Sort papers">{tabs.map((t) => <Link key={t.sort} href={href({ sort: t.sort })} aria-current={state.sort === t.sort ? "page" : undefined} scroll={false} className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-sunk aria-[current]:bg-green-soft aria-[current]:font-semibold aria-[current]:text-green">{t.label}</Link>)}</nav></Menu>
      </div>
      {tab.note && <p className="pt-3 text-sm text-muted">{tab.note}</p>}
      {active.length > 0 && <ul className="flex flex-wrap items-center gap-2 pt-3" aria-label="Active filters">
        {active.map((a) => <li key={a.label}><Link href={a.href} scroll={false} aria-label={`Remove filter: ${a.label}`} className="inline-flex items-center gap-1.5 rounded-lg bg-green-soft py-1 pr-2.5 pl-3 text-sm font-semibold text-green hover:bg-sunk">{a.label}<X size={14} aria-hidden /></Link></li>)}
        {active.length > 1 && <li><Link href={href({ ...NO_FILTERS, ...(words && { q: undefined, sort: fallback }) })} scroll={false} className="link px-1 text-sm pointer-coarse:py-3">Clear all</Link></li>}
      </ul>}
      {last > 0 && last < total && <p className="pt-3 text-sm text-muted">{narrow && !state.mentions ? "Retracted papers and other reports of their trials" : "Retracted papers, other reports of their trials, and papers that only mention homeopathy"} are listed last.</p>}
      {state.outcome && <p className="pt-3 text-sm text-muted">This is what the authors reported, read from the paper by AI. <strong className="font-semibold text-ink">It does not say whether the treatment works.</strong> Only randomised trials and systematic reviews with a comparison group and a checked summary are listed. Other kinds of study, papers under a retraction and labels that the check questioned are left out.</p>}
      <div id="papers" tabIndex={-1} className="outline-none">{items.map((p) => <PaperCard key={p.id} paper={p} activity={activity.get(p.id)} signedIn={!!me} terms={marked} at={place} />)}</div>
      {waits ? <Waiting title={waits.title} actions={waits.actions}>{waits.text}</Waiting> : !items.length && <div className="mx-auto max-w-prose py-14 text-center text-soft">{
        state.page > 1 && total > 0 ? <>There is no page {num(state.page)}. <Link className="link" href={href({ page: 1 })}>Go to the first page</Link>.</>
        : active.length ? <>No papers match{words ? " here" : " these filters"}. <Link className="link" href={href({ ...NO_FILTERS, ...(words && { q: undefined, sort: fallback }) })}>{words ? "Show every paper here" : "Clear the filters"}</Link>{narrow && !state.mentions && <>, or <Link className="link" href={href({ mentions: true })}>include papers that only mention homeopathy</Link></>}.</>
        : empty ?? "No papers here yet."
      }</div>}
      {trials && <Shelf id="newest-trials" title="The newest controlled trials" papers={trials.items} more={{ href: href({ sort: "new", study: TRIALS }), label: "All trials" }} />}
      {state.sort === "following" && open && !scope && <PeopleToFollow className="mt-8" wide={!items.length} />}
      <Pager page={state.page} pages={pages} to={(page) => href({ page })} />
      {files}
      {rss && <p className="pb-4 text-sm sm:hidden">{rss}</p>}
    </section>
  );
}

/** On a phone the topics stand in the sheet of filters, where a new reader does not look for them. This row leads to the pages of the conditions, those with the most papers first. */
export async function Conditions() {
  const { topics } = await catalog.stats(), n = (id: string) => topics[id] ?? 0;
  return <nav aria-label="Conditions" className="-mx-4 sm:hidden"><Rail className="px-4"><ul className="flex gap-x-2">{TOPICS.filter((t) => t.group === "Condition" && n(t.id)).sort((a, b) => n(b.id) - n(a.id)).map((t) => <li key={t.id}><Link href={`/topic/${t.id}`} className="flex h-11 items-center"><span className="rounded-lg border border-rule-strong px-2.5 py-1 text-note font-semibold whitespace-nowrap text-soft">{t.name}</span></Link></li>)}</ul></Rail></nav>;
}

/** What a choice says once it is made. Many papers declare nothing, so "none" is only what the record does not say. */
const COMPANY = { yes: "Remedy company named", no: "No remedy company named" };

type Option = { key: string; label: string; count?: number; href: string; on: boolean };
/** A box beside each choice says that several can be on at once. `chips` sets them side by side where the filters are in a sheet, because there are many. */
function Options({ title, note, items, several, chips }: { title: string; note?: string; items: Option[]; several?: boolean; chips?: boolean }) {
  if (!items.length) return null;
  return <div className={chips ? "max-lg:order-2" : "max-lg:order-3 max-lg:first:order-1"}><h2 className="rail-title">{title}</h2>{note && <p className="-mt-1 mb-1.5 text-sm text-muted">{note}</p>}<ul className={chips ? "-mx-2 max-lg:mx-0 max-lg:flex max-lg:flex-wrap max-lg:gap-2" : "-mx-2"}>{items.map((i) => (
    <li key={i.key}><Link href={i.href} scroll={false} aria-current={i.on ? "true" : undefined} className={`${chips ? "max-lg:border max-lg:border-rule " : ""}flex min-h-7.5 items-center justify-between gap-3 rounded-md px-2 text-sm text-soft hover:bg-sunk hover:text-ink aria-[current]:bg-green-soft aria-[current]:font-semibold aria-[current]:text-green pointer-coarse:min-h-11`}><span className="flex items-center gap-2">{several && <span aria-hidden className={`grid size-4 shrink-0 place-items-center rounded-sm border ${i.on ? "border-green bg-green text-on-green" : "border-control"}`}>{i.on && <Check size={12} strokeWidth={3} />}</span>}{i.label}</span>{i.count !== undefined && <span className="text-muted tabular-nums">{num(i.count)}</span>}</Link></li>
  ))}</ul></div>;
}

/** Each count is what the list beside it would hold with that choice, and the other filters as they are. */
export async function Filters({ path, state, fallback, scope, listed }: Omit<Props, "empty">) {
  const query = listQuery(state, scope, await followed(state));
  const [facets, { total }, discussed, place, away] = await Promise.all([facetsOf(state, scope), listed ?? found(state, scope), (await canUseAccounts()) ? catalog.discussed(query) : 0, state.institution && !scope?.institution ? catalog.institution(state.institution) : null, isAway()]);
  const href = (c: Partial<FeedState>) => feedHref(path, state, c, fallback), narrow = narrows(state, scope);
  const pick = <K extends "study" | "topic">(k: K, value: NonNullable<FeedState[K]>[number], label: string, n = 0): Option[] => {
    const chosen = state[k] as string[] | undefined, on = !!chosen?.includes(value);
    return n || on ? [{ key: value, label, count: n, on, href: href({ [k]: toggled(chosen, value) }) }] : [];
  };
  const only = (k: "oa" | "pdf" | "discussed" | "figures" | "full", label: string, n: number | undefined): Option[] => (n || state[k] ? [{ key: k, label, count: n, on: state[k], href: href({ [k]: !state[k] }) }] : []);
  const topics = (group: string) => TOPICS.filter((t) => t.group === group).sort((a, b) => (facets.topic[b.id] ?? 0) - (facets.topic[a.id] ?? 0)).flatMap((t) => pick("topic", t.id, t.name, facets.topic[t.id]));
  const now = new Date().getUTCFullYear();
  const set = filtersOn(state) + (narrow && state.mentions ? 1 : 0);
  if (!set && !Object.keys(facets.study).length) {
    // Nothing to choose from. On a phone the row stays, because the sort button stands in it.
    return <div className="h-11 lg:hidden" />;
  }
  const body = <div className="flex flex-col gap-6">
    <Options several title="Study type" items={(Object.keys(STUDY_TYPES) as StudyType[]).flatMap((k) => pick("study", k, STUDY_TYPES[k].label, facets.study[k]))} />
    <form action={path} className="max-lg:order-3">
      <Rest href={href({ from: undefined, to: undefined })} />
      <fieldset><legend className="rail-title">Year</legend><div className="flex items-center gap-2 text-sm">
        <input name="from" aria-label="From year" inputMode="numeric" pattern="(18|19|20)[0-9]{2}" title="A year, such as 2015" placeholder="1980" defaultValue={state.from} className="field px-2 py-1.5" /><span>to</span>
        <input name="to" aria-label="To year" inputMode="numeric" pattern="(18|19|20)[0-9]{2}" title="A year, such as 2015" placeholder={String(now)} defaultValue={state.to} className="field px-2 py-1.5" /><button className="btn shrink-0 px-3">Apply</button>
      </div>
      <p className="mt-1 -mx-1 flex text-note">{[1, 5, 10].map((n) => <Link key={n} href={href({ from: now - n, to: undefined })} scroll={false} aria-current={state.from === now - n && !state.to ? "true" : undefined} className="flex-1 rounded-md px-1 py-1 font-medium whitespace-nowrap text-soft hover:bg-sunk hover:text-ink aria-[current]:bg-green-soft aria-[current]:font-semibold aria-[current]:text-green pointer-coarse:py-3">Since {now - n}</Link>)}</p></fieldset>
    </form>
    {!scope?.institution && (facets.institution.length > 0 || state.institution) && <div className="max-lg:order-3"><PickField kind="institution" here={facets.institution} chosen={state.institution && (place?.name ?? "Unknown institution")} to={href({ institution: "PLACE" })} clear={href({ institution: undefined })} /></div>}
    {(facets.journal.length > 1 || state.journal) && <div className="max-lg:order-3"><PickField kind="journal" here={facets.journal} chosen={state.journal} to={href({ journal: "PLACE" })} clear={href({ journal: undefined })} /></div>}
    <Options title="Outcome reported by the authors" note="Randomised trials and systematic reviews only. Not whether the treatment works." items={(Object.keys(OUTCOMES) as Outcome[]).flatMap((k) => (facets.outcome[k] || state.outcome === k ? [{ key: k, label: OUTCOMES[k].short, count: facets.outcome[k] ?? 0, on: state.outcome === k, href: href({ outcome: state.outcome === k ? undefined : k }) }] : []))} />
    <Options several title="Show only" items={[...only("oa", "Open access", facets.openAccess), ...only("pdf", "Has PDF", facets.pdf), ...only("figures", "Has figures", facets.figures), ...only("full", "Summary from the full paper", facets.fullText), ...only("discussed", "Has discussion", away ? undefined : discussed)]} />
    {(facets.company.yes > 0 || state.company) && <Options title="Remedy company" note="Named as a funder, a source of the medicine or an author's address, or in what an author declares. Many papers declare nothing." items={(["yes", "no"] as const).map((k) => ({ key: k, label: k === "yes" ? "Named" : "None named", count: facets.company[k], on: state.company === k, href: href({ company: state.company === k ? undefined : k }) }))} />}
    {narrow && (facets.mentions > 0 || state.mentions) && <Options several title="Relevance" items={[{ key: "mentions", label: "Include papers that only mention homeopathy", count: facets.mentions, on: state.mentions, href: href({ mentions: !state.mentions }) }]} />}
    {!scope?.topic && <><Options several chips title="Conditions" items={topics("Condition")} /><Options several chips title="Fields" items={topics("Field")} /></>}
  </div>;
  // Beside a long list the filters stay in view, and scroll by themselves.
  return <div className="max-lg:h-11 lg:sticky lg:top-14 lg:-mx-3 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:px-3 lg:[scrollbar-width:thin]"><FilterSheet on={set} total={total} clear={href({ ...NO_FILTERS })}>{body}</FilterSheet></div>;
}
