import { ArrowLeft, ArrowRight, SlidersHorizontal, X } from "lucide-react";
import Link from "@/components/link";
import { db } from "@/db";
import { catalog, PAGE_SIZE, type ListQuery, type Sort } from "@/lib/catalog";
import { accountsOpen } from "@/auth/config";
import { num, plural, signInPath } from "@/lib/format";
import { feedHref, narrows, NO_FILTERS, toQuery, type FeedState } from "@/lib/params";
import { followsOf, starredAmong } from "@/lib/social";
import { OUTCOMES, STUDY_TYPES, TOPICS, TOPIC_BY_ID, type Outcome } from "@/lib/taxonomy";
import type { StudyType } from "@/lib/types";
import { getViewer } from "@/lib/viewer";
import { PaperCard } from "./paper-card";

type Props = { path: string; state: FeedState; fallback: Sort; scope?: Partial<ListQuery>; empty?: React.ReactNode };

const TABS: { sort: FeedState["sort"]; label: string; note?: string }[] = [
  { sort: "new", label: "New" },
  { sort: "trending", label: "Trending", note: "Papers readers here starred or commented on in the last 30 days. This is reader activity, not a measure of quality or evidence." },
  { sort: "starred", label: "Most starred", note: "Papers most readers here have starred. This is reader activity, not a measure of quality or evidence." },
  { sort: "cited", label: "Most cited", note: "By citation count in Europe PMC. Papers are cited to criticise as well as to support." },
  { sort: "following", label: "Following" },
];

export async function Feed({ path, state, fallback, scope, empty }: Props) {
  const me = await getViewer();
  const follows = state.sort === "following" ? (db && me ? await followsOf(db, me.id) : { author: [], institution: [], topic: [] }) : undefined;
  const narrow = narrows(state, scope);
  const [{ items, total }, place] = await Promise.all([catalog.list({ ...toQuery(state), ...scope, follows, about: narrow && !state.mentions }), state.institution ? catalog.institution(state.institution) : null]);
  const starred = db && me ? await starredAmong(db, me.id, items.map((p) => p.id)) : new Set<string>();
  const href = (c: Partial<FeedState>) => feedHref(path, state, c, fallback);
  const pages = Math.ceil(total / PAGE_SIZE);
  const tabs = [
    ...(state.q ? [{ sort: "relevance", label: "Best match" } as (typeof TABS)[number]] : []),
    ...TABS.filter((t) => t.sort !== "following" || !(scope || state.q)),
  ];
  const years = state.from && state.to ? (state.from === state.to ? `${state.from}` : `${state.from} to ${state.to}`) : state.from ? `Since ${state.from}` : state.to ? `Up to ${state.to}` : null;
  const active = [
    state.topic && { label: TOPIC_BY_ID.get(state.topic)!.name, href: href({ topic: undefined }) }, state.study && { label: STUDY_TYPES[state.study].label, href: href({ study: undefined }) },
    state.outcome && { label: OUTCOMES[state.outcome].label, href: href({ outcome: undefined }) }, state.institution && { label: place?.name ?? "Unknown institution", href: href({ institution: undefined }) },
    years && { label: years, href: href({ from: undefined, to: undefined }) }, state.oa && { label: "Open access", href: href({ oa: false }) },
    narrow && state.mentions && { label: "With passing mentions", href: href({ mentions: false }) },
  ].filter((x) => !!x);
  const note = tabs.find((t) => t.sort === state.sort)?.note;

  return (
    <section aria-label="Papers">
      <nav aria-label="Sort papers" className="flex gap-5 overflow-x-auto border-b border-rule [scrollbar-width:none]">
        {tabs.map((t) => <Link key={t.sort} href={href({ sort: t.sort })} aria-current={state.sort === t.sort ? "page" : undefined} scroll={false} className="-mb-px border-b-2 border-transparent py-2 font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current]:border-green aria-[current]:text-ink pointer-coarse:py-3">{t.label}</Link>)}
      </nav>
      {note && <p className="pt-3 text-sm text-muted">{note}</p>}
      {active.length > 0 && <ul className="flex flex-wrap items-center gap-2 pt-3" aria-label="Active filters">
        {active.map((a) => <li key={a.label}><Link href={a.href} scroll={false} aria-label={`Remove filter: ${a.label}`} className="inline-flex items-center gap-1.5 rounded-full bg-green-soft py-1 pr-2.5 pl-3 text-sm font-semibold text-green hover:bg-sunk">{a.label}<X size={14} aria-hidden /></Link></li>)}
        <li className="text-sm text-muted">{plural(total, "paper")}</li>
      </ul>}
      {state.outcome && <p className="pt-3 text-sm text-muted">Outcome is what the authors report, read from the paper by AI. Single cases, laboratory studies, narrative reviews, commentary and retracted papers are left out, and so are papers without a summary.</p>}
      {items.map((p) => <PaperCard key={p.id} paper={p} starred={starred.has(p.id)} signedIn={!!me} />)}
      {!items.length && <div className="mx-auto max-w-prose py-14 text-center text-soft">{
        state.page > 1 && total > 0 ? <>There is no page {num(state.page)}. <Link className="link" href={href({ page: 1 })}>Go to the first page</Link>.</>
        : active.length ? <>No papers match these filters. <Link className="link" href={href(NO_FILTERS)}>Clear the filters</Link>{narrow && !state.mentions && <>, or <Link className="link" href={href({ mentions: true })}>include papers that only mention homeopathy</Link></>}.</>
        : state.sort === "following" ? (!accountsOpen ? "Accounts are not open yet, so following is unavailable." : me ? <>Nothing here yet. Follow a topic, author or institution on <Link className="link" href="/explore">Explore</Link> and their papers appear here.</> : <><Link className="link" href={signInPath("/?sort=following")}>Sign in</Link> to follow topics, authors and institutions.</>)
        : state.sort === "trending" ? "No reader has starred or commented on a paper in the last 30 days."
        : state.sort === "starred" ? "No paper has been starred yet."
        : empty ?? "No papers here yet."
      }</div>}
      {pages > 1 && state.page <= pages && <nav aria-label="Pages" className="flex items-center justify-between py-6">
        {state.page > 1 ? <Link className="btn" href={href({ page: state.page - 1 })}><ArrowLeft size={15} aria-hidden />Previous</Link> : <span className="w-24" />}
        <span className="text-sm text-muted">Page {num(state.page)} of {num(pages)}</span>
        {state.page < pages ? <Link className="btn" href={href({ page: state.page + 1 })}>Next<ArrowRight size={15} aria-hidden /></Link> : <span className="w-24" />}
      </nav>}
    </section>
  );
}

type Option = { key: string; label: string; count?: number; href: string; on: boolean };
function Options({ title, items }: { title: string; items: Option[] }) {
  if (!items.length) return null;
  return <div><h2 className="rail-title">{title}</h2><ul className="-mx-2">{items.map((i) => (
    <li key={i.key}><Link href={i.href} scroll={false} aria-current={i.on ? "true" : undefined} className="flex min-h-7.5 items-center justify-between gap-3 rounded-md px-2 text-sm text-soft hover:bg-sunk hover:text-ink aria-[current]:bg-green-soft aria-[current]:font-semibold aria-[current]:text-green pointer-coarse:min-h-11"><span>{i.label}</span>{i.count !== undefined && <span className="text-muted tabular-nums">{num(i.count)}</span>}</Link></li>
  ))}</ul></div>;
}

/** Counts are for the whole of a list, so they are left out where the feed covers only part of it. */
export async function Filters({ path, state, fallback, counts, hide = [] }: Omit<Props, "scope" | "empty"> & { counts?: boolean; hide?: ("topic" | "institution")[] }) {
  const [stats, places] = await Promise.all([catalog.stats(state.mentions || !narrows(state)), hide.includes("institution") ? [] : catalog.institutions({ limit: 40 })]);
  const href = (c: Partial<FeedState>) => feedHref(path, state, c, fallback);
  const pick = <K extends "study" | "topic" | "outcome">(k: K, value: NonNullable<FeedState[K]>, label: string, n: number): Option =>
    ({ key: value, label, count: counts ? n : undefined, on: state[k] === value, href: href({ [k]: state[k] === value ? undefined : value }) });
  const topics = (group: string) => TOPICS.filter((t) => t.group === group && stats.topics[t.id]).sort((a, b) => stats.topics[b.id] - stats.topics[a.id]).map((t) => pick("topic", t.id, t.name, stats.topics[t.id]));
  const now = new Date().getUTCFullYear();
  const keep = Object.entries({ q: state.q, sort: state.sort === fallback ? undefined : state.sort, topic: state.topic, study: state.study, outcome: state.outcome, oa: state.oa ? "1" : undefined, mentions: state.mentions ? "1" : undefined }).filter(([, v]) => v);
  const body = <div className="space-y-6">
    <Options title="Study type" items={(Object.keys(STUDY_TYPES) as StudyType[]).filter((k) => stats.studyTypes[k]).map((k) => pick("study", k, STUDY_TYPES[k].label, stats.studyTypes[k]))} />
    <form action={path}>
      {keep.map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <fieldset><legend className="rail-title">Year</legend><div className="flex items-center gap-2 text-sm">
        <input name="from" aria-label="From year" inputMode="numeric" pattern="(18|19|20)[0-9]{2}" title="A year, such as 2015" placeholder="1980" defaultValue={state.from} className="field px-2 py-1.5" /><span>to</span>
        <input name="to" aria-label="To year" inputMode="numeric" pattern="(18|19|20)[0-9]{2}" title="A year, such as 2015" placeholder={String(now)} defaultValue={state.to} className="field px-2 py-1.5" />
      </div></fieldset>
      {places.length > 0 && <label className="mt-4 block"><span className="rail-title block">Institution</span><select name="institution" defaultValue={state.institution ?? ""} className="field px-2 py-1.5 text-sm"><option value="">Any</option>{state.institution && !places.some((p) => p.id === state.institution) && <option value={state.institution}>Current choice</option>}{places.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.paperCount})</option>)}</select></label>}
      <button className="btn mt-3 w-full">Apply</button>
    </form>
    <Options title="Outcome reported by the authors" items={(Object.keys(OUTCOMES) as Outcome[]).filter((k) => stats.outcomes[k]).map((k) => pick("outcome", k, OUTCOMES[k].short, stats.outcomes[k]))} />
    <Options title="Access" items={[{ key: "oa", label: "Open access only", on: state.oa, href: href({ oa: !state.oa }) }]} />
    {narrows(state) && stats.mentions > 0 && <Options title="Relevance" items={[{ key: "mentions", label: "Include papers that only mention homeopathy", count: counts ? stats.mentions : undefined, on: state.mentions, href: href({ mentions: !state.mentions }) }]} />}
    {!hide.includes("topic") && <><Options title="Conditions" items={topics("Condition")} /><Options title="Fields" items={topics("Field")} /></>}
  </div>;
  return <>
    <details className="mt-3 rounded-xl border border-rule bg-card lg:hidden"><summary className="flex min-h-11 list-none items-center gap-2 px-4 font-semibold"><SlidersHorizontal size={16} aria-hidden />Filters</summary><div className="border-t border-rule p-4">{body}</div></details>
    <div className="hidden lg:block">{body}</div>
  </>;
}
