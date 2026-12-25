import { directory, nameSearch, resolveAuthors, searchable } from "../people";
import { withheld } from "../store";
import { resultOf, TOPIC_BY_ID } from "../taxonomy";
import type { Paper } from "../types";
import { PAGE_SIZE, type Catalog, type Listed, type ListQuery } from "./types";

const listed = (p: Paper): Listed => ({ ...p, stars: 0, comments: 0 });

/** Read-only catalogue from the seed file, used when there is no database. */
export function memoryCatalog(input: Paper[]): Catalog {
  const papers = resolveAuthors(input.map(withheld));
  const byId = new Map(papers.map((p) => [p.id, p]));
  const dir = directory(papers);
  const text = new Map<string, [string, number][]>();
  const fields = (p: Paper) => {
    let f = text.get(p.id);
    if (!f) text.set(p.id, f = ([
      [p.title, 8],
      [[...p.authors.map((a) => a.name), ...p.topics.map((t) => TOPIC_BY_ID.get(t)?.name ?? "")].join(" "), 4],
      [[p.journal, ...p.institutions.map((i) => i.name), p.doi ?? "", p.id].join(" "), 2],
      [[p.summary?.tldr ?? "", ...p.abstract.map((s) => s.text)].join(" "), 1],
    ] as [string, number][]).map(([s, w]) => [searchable(s), w]));
    return f;
  };
  /** 0 means no match. Every word has to appear somewhere. */
  const score = (p: Paper, words: string[]) => {
    let total = 0;
    for (const w of words) {
      const s = fields(p).reduce((n, [t, weight]) => n + (t.includes(w) ? weight : 0), 0);
      if (!s) return 0;
      total += s;
    }
    return total;
  };
  const list = async (q: ListQuery) => {
    const words = searchable(q.q ?? "").replace(/"/g, " ").split(/\s+/).filter(Boolean);
    const scores = new Map<string, number>();
    const found = papers.filter((p) => {
      if (q.topic && !p.topics.includes(q.topic)) return false;
      if (q.study && p.studyType !== q.study) return false;
      if (q.about && !p.aboutHomeopathy) return false;
      if (q.author && !p.authors.some((a) => a.id === q.author)) return false;
      if (q.institution && !p.institutions.some((i) => i.id === q.institution)) return false;
      if (q.outcome && resultOf(p) !== q.outcome) return false;
      const year = Number(p.publishedAt.slice(0, 4));
      if ((q.from && year < q.from) || (q.to && year > q.to)) return false;
      if (q.openAccess && !p.isOpenAccess) return false;
      if (q.sort === "starred" || q.sort === "trending" || q.follows) return false; // both need accounts, which need a database
      if (words.length) { const s = score(p, words); if (!s) return false; scores.set(p.id, s); }
      return true;
    });
    const newest = (a: Paper, b: Paper) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id);
    found.sort((a, b) =>
      (q.sort === "cited" ? b.citedBy - a.citedBy : q.sort === "relevance" ? (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) : 0) || newest(a, b));
    const size = q.pageSize ?? PAGE_SIZE, start = ((q.page ?? 1) - 1) * size;
    return { items: found.slice(start, start + size).map(listed), total: found.length };
  };

  return {
    list,
    get: async (id) => { const p = byId.get(id); return p ? listed(p) : null; },
    many: async (ids) => ids.flatMap((id) => { const p = byId.get(id); return p ? [listed(p)] : []; }),
    related: async (p, n) => papers
      .map((o) => ({ o, s: o.id === p.id ? 0 : o.topics.filter((t) => p.topics.includes(t)).length * 2 + o.authors.filter((a) => p.authors.some((b) => b.id === a.id)).length * 3 + (o.studyType === p.studyType ? 0.5 : 0) }))
      .filter((x) => x.s >= 2).sort((a, b) => Number(b.o.aboutHomeopathy) - Number(a.o.aboutHomeopathy) || b.s - a.s || b.o.publishedAt.localeCompare(a.o.publishedAt)).slice(0, n).map((x) => listed(x.o)),
    author: async (id) => dir.authors.get(id) ?? null,
    institution: async (id) => dir.institutions.get(id) ?? null,
    authors: async (o) => [...dir.authors.values()]
      .filter((a) => (!o.q || nameSearch(a.name).includes(searchable(o.q).trim())) && (!o.ids || o.ids.includes(a.id)) && (!o.institution || a.institutionIds.includes(o.institution)))
      .sort((a, b) => b.paperCount - a.paperCount || a.name.localeCompare(b.name)).slice(0, o.limit),
    institutions: async (o) => [...dir.institutions.values()]
      .filter((i) => (!o.q || searchable(`${i.name} ${i.country ?? ""}`).includes(searchable(o.q).trim())) && (!o.ids || o.ids.includes(i.id)))
      .sort((a, b) => b.paperCount - a.paperCount || a.name.localeCompare(b.name)).slice(0, o.limit),
    ids: async () => [...papers].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id)).map(({ id, publishedAt }) => ({ id, publishedAt })),
    stats: async (all) => {
      const seen = all ? papers : papers.filter((p) => p.aboutHomeopathy);
      const count = (keys: string[]) => keys.reduce<Record<string, number>>((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {});
      return {
        papers: seen.length, mentions: papers.filter((p) => !p.aboutHomeopathy).length, authors: dir.authors.size, institutions: dir.institutions.size,
        newest: papers.reduce<string | null>((m, p) => (!m || p.publishedAt > m ? p.publishedAt : m), null),
        topics: count(seen.flatMap((p) => p.topics)), studyTypes: count(seen.map((p) => p.studyType)), outcomes: count(seen.flatMap((p) => resultOf(p) ?? [])),
      };
    },
  };
}
