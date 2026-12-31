import type { Catalog } from "./catalog/types";
import { begins, identifier, respell, words } from "./find";
import { authorHref, institutionHref, num, paperHref, papersOf, plural } from "./format";
import { CAVEATS, caveatsIn, studyLabel, TOPICS } from "./taxonomy";

/** `about` says what kind of study a paper is, and `alone` that it had no comparison group. */
export type Suggestion = { href: string; label: string; note?: string; about?: string; alone?: boolean; retracted?: boolean; /** Another report of the same trial was. */ trial?: boolean };
export type Suggestions = { topics: Suggestion[]; people: Suggestion[]; places: Suggestion[]; papers: Suggestion[] };

export const topicsFor = (q: string) => TOPICS.filter((t) => begins(words(`${t.name} ${t.blurb}`), q)).sort((a, b) => Number(begins(words(b.name), q)) - Number(begins(words(a.name), q)));

/**
 * Another spelling of a search, when it finds more. A misspelt word can still match a few papers, because the database compares the
 * stems of words, so a word that stands nowhere in the catalogue is enough, however many papers were found.
 */
export async function didYouMean(c: Catalog, q: string, { found, few, about }: { /** Papers and names. */ found: number; few: boolean; about: boolean }): Promise<string | null> {
  const other = identifier(q) ? null : respell(q, await c.vocabulary(), few);
  if (!other) return null;
  const all = await Promise.all([c.list({ sort: "relevance", q: other, pageSize: 1, about }), c.authors({ q: other, limit: 1 }), c.institutions({ q: other, limit: 1 })]);
  return all.reduce((n, r) => n + r.total, 0) > found ? other : null;
}

/** The topics with papers, the largest first. */
export async function topicsBySize(catalog: Catalog) {
  const { topics } = await catalog.stats();
  return TOPICS.flatMap((t) => (topics[t.id] ? [{ ...t, n: topics[t.id] }] : [])).sort((a, b) => b.n - a.n);
}
/** Before a second letter is typed there are only topics to offer. */
export const toStart = async (catalog: Catalog): Promise<Suggestions> => ({ topics: (await topicsBySize(catalog)).slice(0, 8).map((t) => ({ href: `/topic/${t.id}`, label: t.name, note: num(t.n) })), people: [], places: [], papers: [] });

/** A few of each kind for the search box, while the reader is still typing. */
export async function suggest(catalog: Catalog, q: string): Promise<Suggestions> {
  const [papers, people, places] = await Promise.all([catalog.list({ sort: "relevance", q, pageSize: 5, about: true }), catalog.authors({ q, limit: 3 }), catalog.institutions({ q, limit: 3 })]);
  return {
    topics: topicsFor(q).slice(0, 2).map((t) => ({ href: `/topic/${t.id}`, label: t.name })),
    people: people.items.map((a) => ({ href: authorHref(a.id), label: a.name, note: papersOf(a) })),
    places: places.items.map((i) => ({ href: institutionHref(i.id), label: i.name, note: plural(i.paperCount, "paper") })),
    papers: papers.items.map((p) => ({ href: paperHref(p.id), label: p.title, about: [studyLabel(p.studyType, p.alone), ...caveatsIn(p).map((c) => CAVEATS[c].label.toLowerCase()), p.publishedAt.slice(0, 4)].filter(Boolean).join(", "), alone: p.alone || undefined, retracted: p.isRetracted || undefined, trial: p.retractedTrial })),
  };
}
