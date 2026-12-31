import type { Follows, ListQuery, PeopleQuery, PlaceQuery, Sort } from "./catalog/types";
import { FILTERS, SWITCHES } from "./filters";
import { OUTCOMES, STUDY_TYPES, TOPIC_BY_ID, type Outcome } from "./taxonomy";
import type { LibrarySort, Thread, ThreadOrder } from "./social";
import type { StudyType } from "./types";

export type Search = Record<string, string | string[] | undefined>;
export type FeedState = {
  sort: Sort | "following"; topic?: string[]; study?: StudyType[]; outcome?: Outcome; institution?: string; journal?: string; company?: "yes" | "no"; /** On the page of a person or a place: who or which place shares the papers, and who wrote them there. */ with?: string; partner?: string; by?: string; from?: number; to?: number; oa: boolean; pdf: boolean; discussed: boolean; figures: boolean; full: boolean; mentions: boolean; page: number; q?: string;
};

/** The same shape that a page gets, with every value of a name that is given more than once. */
export const searchOf = (p: URLSearchParams): Search => Object.fromEntries([...new Set(p.keys())].map((k) => { const all = p.getAll(k); return [k, all.length > 1 ? all : all[0]]; }));
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const year = (v: string | undefined) => (v && /^(18|19|20)\d\d$/.test(v) ? Number(v) : undefined);

/** Several choices of one kind stand in the address as "skin,asthma". In the order of `known`, so the same choice always has the same address. */
const several = <T extends string>(v: string | string[] | undefined, known: readonly T[]): T[] | undefined => {
  const asked = new Set([v ?? []].flat().join(",").split(",")), found = known.filter((k) => asked.has(k));
  return found.length ? found : undefined;
};
const TOPIC_IDS = [...TOPIC_BY_ID.keys()], STUDY_IDS = Object.keys(STUDY_TYPES) as StudyType[];

/** Reads the address bar. Anything unknown falls back to the default. */
export function readFeed(s: Search, fallback: Sort): FeedState {
  const get = (k: string) => one(s[k]);
  const outcome = get("outcome"), company = get("company"), name = (k: string, longest = 100) => get(k)?.trim().slice(0, longest) || undefined, page = Number(get("page"));
  let from = year(get("from")), to = year(get("to"));
  if (from && to && from > to) [from, to] = [to, from];
  return {
    sort: (["new", "trending", "starred", "discussed", "cited", "following", "relevance"] as const).find((x) => x === get("sort")) ?? fallback,
    topic: several(s.topic, TOPIC_IDS), study: several(s.study, STUDY_IDS),
    outcome: outcome && Object.hasOwn(OUTCOMES, outcome) ? (outcome as Outcome) : undefined,
    institution: name("institution"), journal: name("journal", 200), company: company === "yes" || company === "no" ? company : undefined, with: name("with"), partner: name("partner"), by: name("by"),
    from, to, oa: get("oa") === "1", pdf: get("pdf") === "1", discussed: get("discussed") === "1", figures: get("figures") === "1", full: get("full") === "1", mentions: get("mentions") === "1",
    page: Number.isInteger(page) && page > 0 && page < 10_000 ? page : 1,
    q: get("q")?.trim().slice(0, 200) || undefined,
  };
}

const KEYS = ["q", ...FILTERS, "with", "partner", "by"] as const;

/** Changing a filter goes back to page 1 unless the change is the page itself. */
export function feedHref(path: string, state: FeedState, change: Partial<FeedState>, fallback: Sort): string {
  const n = { ...state, page: 1, ...change };
  const p = new URLSearchParams();
  if (n.sort !== fallback) p.set("sort", n.sort);
  for (const k of KEYS) if (n[k]) p.set(k, String(n[k]));
  for (const k of SWITCHES) if (n[k]) p.set(k, "1");
  if (n.page > 1) p.set("page", String(n.page));
  return p.size ? `${path}?${String(p).replaceAll("%2C", ",")}` : path;
}

/** Search and lists by date or citations leave out papers that only mention homeopathy, unless asked. Reader activity and one person's or place's papers show everything. */
export const narrows = (f: FeedState, scope?: Partial<ListQuery>) => (f.sort === "new" || f.sort === "cited" || f.sort === "relevance") && !scope?.author && !scope?.institution;

export const toQuery = (f: FeedState): ListQuery => ({
  sort: f.sort === "following" ? "new" : f.sort, page: f.page, q: f.q, topic: f.topic, study: f.study, outcome: f.outcome, institution: f.institution, journal: f.journal, company: f.company, with: f.with, partner: f.partner, by: f.by, openAccess: f.oa || undefined, pdf: f.pdf || undefined, discussed: f.discussed || undefined, figures: f.figures || undefined, fullText: f.full || undefined, from: f.from, to: f.to,
});
/** Everything a list shows, from the address bar, the page it is on and who the reader follows. */
export const listQuery = (f: FeedState, scope?: Partial<ListQuery>, follows?: Follows): ListQuery => ({ ...toQuery(f), ...scope, follows, about: (narrows(f, scope) && !f.mentions) || undefined });
export const NO_FILTERS = { topic: undefined, study: undefined, outcome: undefined, institution: undefined, journal: undefined, company: undefined, with: undefined, partner: undefined, by: undefined, from: undefined, to: undefined, oa: false, pdf: false, discussed: false, figures: false, full: false, mentions: false } satisfies Partial<FeedState>;
/** The most papers in one file of references from a list. */
export const EXPORTED = 500;
/** The address of that file. `scope` is the person, place or topic whose page the list is on. */
export function exportHref(state: FeedState, as: "bib" | "ris", scope?: Partial<ListQuery>): string {
  const p = new URLSearchParams(feedHref("", { ...state, mentions: state.mentions || !narrows(state, scope) }, {}, "new").split("?")[1]);
  for (const [k, v] of Object.entries({ author: scope?.author, institution: scope?.institution, topic: scope?.topic?.join(","), any: scope?.any && "1", as })) if (v) p.set(k, v);
  return `/export?${p}`;
}
/** How many filters are on. */
export const filtersOn = (f: FeedState) => [...(f.topic ?? []), ...(f.study ?? []), f.outcome, f.institution, f.journal, f.company, f.with, f.partner, f.by, f.from ?? f.to, f.oa, f.pdf, f.discussed, f.figures, f.full].filter(Boolean).length;

export type PeopleState = { q?: string; topic?: string; /** Only who gave this address. */ institution?: string; sort: NonNullable<PeopleQuery["sort"]>; page: number };
export function readPeople(s: Search): PeopleState {
  const { q, topic, institution, page } = readFeed(s, "new"), sort = one(s.sort);
  return { q, topic: topic?.[0], institution, page, sort: sort === "recent" || sort === "cited" || sort === "name" ? sort : "papers" };
}
export type PlacesState = { q?: string; country?: string; sort: NonNullable<PlaceQuery["sort"]>; page: number };
export function readPlaces(s: Search): PlacesState {
  const { q, page } = readFeed(s, "new"), sort = one(s.sort);
  return { q, page, country: one(s.country)?.slice(0, 60) || undefined, sort: sort === "cited" || sort === "name" ? sort : "papers" };
}
export function readLibrary(s: Search): { q?: string; sort: LibrarySort; page: number } {
  const { q, page } = readFeed(s, "new"), sort = one(s.sort);
  return { q, page, sort: sort === "new" || sort === "cited" || sort === "title" ? sort : "starred" };
}
/** The address of a page of people, institutions or starred papers, with its filters. Without the order that the page has by itself. */
export function pageHref(path: string, { page, sort, ...filters }: { page: number; sort?: string } & Record<string, string | number | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v) p.set(k, String(v));
  if (sort && sort !== "papers" && sort !== "starred") p.set("sort", sort);
  if (page > 1) p.set("page", String(page));
  return p.size ? `${path}?${p}` : path;
}

/** Which part of a long discussion to show: a page, or the page that holds one comment. And in which order. */
export function threadAt(q: { thread?: string | string[]; comment?: string | string[]; order?: string | string[] } = {}) {
  const page = Number(one(q.thread)), focus = one(q.comment), order = one(q.order);
  const by: ThreadOrder = order === "newest" || order === "helpful" ? order : "oldest";
  return { order: by, page: Number.isInteger(page) && page > 0 && page < 1e6 ? page : 1, focus: focus && /^[0-9a-f-]{36}$/.test(focus) ? focus : undefined };
}
export const NO_THREAD: Thread = { items: [], count: 0, page: 1, pages: 1, order: "oldest" };
