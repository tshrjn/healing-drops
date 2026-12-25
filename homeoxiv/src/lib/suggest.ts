import type { Catalog } from "./catalog/types";
import { begins, words } from "./find";
import { authorHref, institutionHref, paperHref, plural } from "./format";
import { TOPICS } from "./taxonomy";

export type Suggestion = { href: string; label: string; note?: string };
export type Suggestions = { topics: Suggestion[]; people: Suggestion[]; places: Suggestion[]; papers: Suggestion[] };

export const topicsFor = (q: string) => TOPICS.filter((t) => begins(words(`${t.name} ${t.blurb}`), q)).sort((a, b) => Number(begins(words(b.name), q)) - Number(begins(words(a.name), q)));

/** A few of each kind for the search box, while the reader is still typing. */
export async function suggest(catalog: Catalog, q: string): Promise<Suggestions> {
  const [papers, people, places] = await Promise.all([catalog.list({ sort: "relevance", q, pageSize: 5 }), catalog.authors({ q, limit: 3 }), catalog.institutions({ q, limit: 3 })]);
  return {
    topics: topicsFor(q).slice(0, 2).map((t) => ({ href: `/topic/${t.id}`, label: t.name })),
    people: people.items.map((a) => ({ href: authorHref(a.id), label: a.name, note: plural(a.paperCount, "paper") })),
    places: places.items.map((i) => ({ href: institutionHref(i.id), label: i.name, note: plural(i.paperCount, "paper") })),
    papers: papers.items.map((p) => ({ href: paperHref(p.id), label: p.isRetracted ? `Retracted: ${p.title}` : p.title, note: p.publishedAt.slice(0, 4) })),
  };
}
