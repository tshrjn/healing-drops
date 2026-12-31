import { cardOf, type Card } from "../card";
import { begins, citation, CLOSE, excerpt, identifier, liftOf, loose, marks, parse, telling, vocabulary, weigh, words, type Asked } from "../find";
import { shortJournal } from "../format";
import { directory, idsOf, nameSearch, placeSearch, resolveAuthors } from "../people";
import { searchText } from "../search-text";
import { withheld } from "../store";
import { isCorrection, noComparison, resultOf, TOPIC_BY_ID, underRetraction } from "../taxonomy";
import type { Paper, Sources } from "../types";
import { PAGE_SIZE, POPULAR, type Catalog, type Facets, type ListQuery } from "./types";

/** The texts of a paper that a card does not show, in which a search may have found it. */
export type Unseen = { abstract: string[]; names: string[]; summary: string[]; funding: string | null; conflicts: string | null };
const unseen = (p: Paper): Unseen => ({ abstract: p.abstract.map((s) => s.text), names: p.authors.map((a) => a.name), summary: p.summary ? [p.summary.findings, p.summary.methods, ...p.summary.limitations] : [], funding: p.funding, conflicts: p.conflicts });
/** Shows why a paper was found: its abstract from the part that matched, or that part beside an AI summary that does not have the words. When only the rest of the record has them, that. */
export function explain(card: Card, own: Unseen, q: string): Card {
  const list = telling(q); // "homeopathy" in the title does not explain a paper found for a condition
  if (card.isRetracted || !list.length) return card;
  const has = (some: string[]) => some.some((s) => marks(s, list).some((m) => m.hit)), moves = card.blurb?.label === "From the abstract";
  if (!moves && has([card.title, card.blurb?.text ?? ""])) return card; // before the slow part
  const match = excerpt(own.abstract.join(" "), list);
  if (match && moves) return { ...card, blurb: { ...card.blurb!, text: match } };
  if (moves && has([card.title])) return card;
  if (match) return { ...card, match };
  // Whoever looks for a person or a place has found it there, also when the card has no room for the name. What a person declares is no answer to that.
  if (has([...own.names, ...card.places.map((i) => i.name), card.journal, ...card.topics?.map((t) => TOPIC_BY_ID.get(t)?.name ?? "") ?? []])) return card;
  for (const [matchIn, text] of [["funding", own.funding ?? ""], ["conflicts", own.conflicts ?? ""], ["summary", own.summary.join(" ")]] as const) { const match = excerpt(text, list); if (match) return { ...card, match, matchIn }; }
  return card;
}

/** Read-only catalogue from the seed file, used when there is no database. */
export function memoryCatalog(input: Paper[], sources: Sources | null = null): Catalog {
  const papers = resolveAuthors(input.map(withheld));
  const byId = new Map(papers.flatMap((p) => [p.id, ...(p.also ?? [])].map((id) => [id, p]))), cards = new Map<string, Card>();
  const card = (p: Paper) => cards.get(p.id) ?? cards.set(p.id, cardOf(p)).get(p.id)!;
  const dir = directory(papers);
  const text = new Map<string, [string, number][]>();
  const fields = (p: Paper) => {
    let f = text.get(p.id);
    if (!f) text.set(p.id, f = searchText(p).map((s, i) => [words(s), [8, 4, 2, 1][i]]));
    return f;
  };
  const low = (p: Paper) => underRetraction(p) || !p.aboutHomeopathy;
  const worth = (p: Paper, a: Asked) => fields(p).reduce((n, [t, weight]) => n + ((a.whole ? `${t} `.includes(`${a.words} `) : t.includes(a.words)) ? weight : 0), 0);
  /** 0 means no match. Everything asked for has to appear somewhere, and nothing that was ruled out. */
  const fits = (p: Paper, group: Asked[]) => { const each = group.map((a) => { const n = worth(p, a); return a.not ? (n ? 0 : 0.1) : n; }); return each.every((n) => n > 0) ? each.reduce((a, b) => a + b, 0) : 0; };
  /** Below 0 comes after everything else. The paper whose number was typed is first, then those by the author and from the year that were. */
  const score = (p: Paper, groups: Asked[][], number: string | null, ref: ReturnType<typeof citation>) => {
    if (number && found(p, number)) return 1e7;
    const n = Math.max(...groups.map((g) => fits(p, g))), own = !!ref && p.publishedAt.startsWith(`${ref.year}-`) && ref.names.every((w) => p.authors.some((a) => `${nameSearch(a.name)} `.includes(` ${w} `)));
    return n || own ? rated(p, n || 1) + (own && !low(p) ? 1e6 : 0) : 0;
  };
  const rated = (p: Paper, n: number) => n * liftOf(card(p)) - (low(p) ? 1e6 : 0);
  const found = (p: Paper, number: string) => idsOf(p).includes(/^(pmc)?\d+$/.test(number) ? ` ${number}` : number);

  /** The papers that pass every filter but one. */
  const pick = (q: ListQuery, but?: keyof ListQuery) => {
    if (q.sort === "starred" || q.sort === "discussed" || q.sort === "trending" || q.follows || q.discussed) return []; // these need accounts, which need a database
    const on = (k: keyof ListQuery) => k !== but && q[k], number = identifier(q.q ?? "");
    return papers.filter((p) => {
      if (on("topic") && q.topic!.length && !p.topics.some((t) => q.topic!.includes(t))) return false;
      if (on("study") && q.study!.length && !q.study!.includes(p.studyType)) return false;
      if (on("about") && !p.aboutHomeopathy && !(number && found(p, number))) return false;
      if (underRetraction(p) && (q.sound || POPULAR.includes(q.sort))) return false;
      if (q.sound && noComparison(p)) return false;
      if (on("author") && !p.authors.some((a) => a.id === q.author)) return false;
      if (on("institution") && !p.institutions.some((i) => i.id === q.institution)) return false;
      if (on("journal") && shortJournal(p.journal) !== q.journal) return false;
      if (on("company") && !!card(p).company !== (q.company === "yes")) return false;
      if (on("with") && !p.authors.some((a) => a.id === q.with)) return false;
      if (on("partner") && !p.institutions.some((i) => i.id === q.partner)) return false;
      if (on("by") && !p.authors.some((a) => a.id === q.by && (!q.institution || a.institutionIds.includes(q.institution)))) return false;
      if (on("outcome") && resultOf(p) !== q.outcome) return false;
      const year = Number(p.publishedAt.slice(0, 4));
      if ((q.from && year < q.from) || (q.to && year > q.to)) return false;
      return !(on("openAccess") && !p.isOpenAccess) && !(on("pdf") && !p.pdfUrl) && !(on("figures") && !card(p).pictured) && !(on("fullText") && !card(p).fullText);
    });
  };
  /** How close each paper comes to the words, and which of a list come close enough to the best of that same list. */
  const closeness = (q: ListQuery) => {
    const has = (p: Paper, w: string) => fields(p).some(([t]) => t.includes(` ${w}`));
    const each = loose(q.q!), weights = weigh(each, each.map((w) => papers.filter((p) => has(p, w)).length), papers.length);
    const sum = (p: Paper) => (each.some((w, i) => weights[i].tells && has(p, w)) ? each.reduce((n, w, i) => n + (has(p, w) ? weights[i].weight : 0), 0) : 0);
    // Words in the title count a little more than the same words further down.
    const place = (p: Paper) => each.reduce((n, w, i) => n + (weights[i].tells ? fields(p).reduce((m, [t, weight]) => m + (t.includes(` ${w}`) ? weight : 0), 0) : 0), 0) / (15 * each.length);
    const sums = new Map<Paper, number>(), of = (p: Paper) => sums.get(p) ?? sums.set(p, sum(p)).get(p)!;
    return (list: Paper[]): [Paper, number][] => { const best = Math.max(0, ...list.map(of)); return list.filter((p) => of(p) > 0 && of(p) >= best * CLOSE).map((p) => [p, rated(p, of(p) + place(p))]); };
  };
  const matching = (list: Paper[], q: ListQuery): [Paper, number][] => {
    if (q.q && q.any) return closeness(q)(list);
    const groups = parse(q.q ?? ""), number = identifier(q.q ?? ""), ref = citation(q.q ?? "");
    return groups[0].length ? list.map((p): [Paper, number] => [p, score(p, groups, number, ref)]).filter(([, s]) => s) : list.map((p) => [p, 0]);
  };
  const tally = (keys: string[]) => { const n: Record<string, number> = {}; for (const k of keys) n[k] = (n[k] ?? 0) + 1; return n; };
  const names = (id: string) => dir.institutions.get(id)?.name ?? id;
  const page = <T,>(all: T[], o: { limit: number; offset?: number }) => ({ items: all.slice(o.offset ?? 0, (o.offset ?? 0) + o.limit), total: all.length });
  /** Orders by citations, and says how many each entry has. */
  const cited = <T extends { id: string }>(all: T[], of: (p: Paper) => { id: string }[]) => {
    const n = new Map<string, number>();
    for (const p of papers) if (p.aboutHomeopathy && !underRetraction(p)) for (const x of of(p)) n.set(x.id, (n.get(x.id) ?? 0) + p.citedBy);
    return all.map((x) => ({ ...x, citations: n.get(x.id) ?? 0 })).sort((a, b) => b.citations - a.citations);
  };
  const newest = (a: Paper, b: Paper) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id);

  const ordered = (q: ListQuery) => matching(pick(q), q).sort(([a, x], [b, y]) => (q.sort === "cited" ? b.citedBy - a.citedBy : q.sort === "relevance" ? y - x : 0) || newest(a, b));
  const full = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);

  return {
    references: async (of) => { const { page: at = 1, pageSize: size = PAGE_SIZE } = Array.isArray(of) ? {} : of; return Array.isArray(of) ? full(of) : ordered(of).slice((at - 1) * size, at * size).map(([p]) => p); },
    list: async (q) => {
      const all = ordered(q);
      const size = q.pageSize ?? PAGE_SIZE, start = ((q.page ?? 1) - 1) * size;
      return { items: all.slice(start, start + size).map(([p]) => (q.q ? explain(card(p), unseen(p), q.q) : card(p))), total: all.length, last: q.sort === "relevance" ? all.filter(([, s]) => s < 0).length : 0 };
    },
    facets: async (q): Promise<Facets> => {
      const close = q.q && q.any ? closeness(q) : null;
      /** How many papers of each key the list has that choosing it leads to. The closest papers are judged within that list, which also has the choices made already. */
      const of = (but: keyof ListQuery, keys: (p: Paper) => string[], chosen: string[] = []): Record<string, number> => {
        const list = pick(q, but);
        if (!close) return tally(matching(list, q).flatMap(([p]) => keys(p)));
        const has = new Map<string, Paper[]>(), too = list.filter((p) => keys(p).some((k) => chosen.includes(k)));
        for (const p of list) for (const k of keys(p)) has.set(k, [...(has.get(k) ?? []), p]);
        return Object.fromEntries([...has].map(([k, own]): [string, number] => [k, close([...new Set([...own, ...too])]).filter(([p]) => own.includes(p)).length]).filter(([, n]) => n));
      };
      const on = (but: keyof ListQuery, test: (p: Paper) => boolean) => of(but, (p) => (test(p) ? ["1"] : []))["1"] ?? 0;
      const places = of("institution", (p) => p.institutions.map((i) => i.id)), made = of("company", (p) => [card(p).company ? "yes" : "no"]);
      const most = (n: Record<string, number>, name: (id: string) => string) => Object.entries(n).map(([id, k]) => ({ id, name: name(id), n: k })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 40);
      return {
        study: of("study", (p) => [p.studyType], q.study), outcome: of("outcome", (p) => [resultOf(p) ?? []].flat()), topic: of("topic", (p) => p.topics, q.topic),
        institution: most(places, names), journal: most(of("journal", (p) => [shortJournal(p.journal)]), (id) => id), company: { yes: made.yes ?? 0, no: made.no ?? 0 },
        openAccess: on("openAccess", (p) => p.isOpenAccess), pdf: on("pdf", (p) => !!p.pdfUrl), figures: on("figures", (p) => !!card(p).pictured), fullText: on("fullText", (p) => !!card(p).fullText),
        // This choice adds the mentions to the papers about homeopathy.
        mentions: of("about", (p) => [p.aboutHomeopathy ? "0" : "1"], ["0", "1"])["1"] ?? 0,
      };
    },
    discussed: async () => 0,
    get: async (id) => byId.get(id) ?? null,
    cards: async (ids) => ids.flatMap((id) => { const p = byId.get(id); return p ? [card(p)] : []; }),
    full: async (ids) => full(ids),
    related: async (p, n) => papers
      .map((o) => ({ o, s: o.id === p.id || underRetraction(o) ? 0 : o.topics.filter((t) => p.topics.includes(t)).length * 2 + (underRetraction(p) ? 0 : o.authors.filter((a) => p.authors.some((b) => b.id === a.id)).length * 3) + (o.studyType === p.studyType ? 0.5 : 0) }))
      .filter((x) => x.s >= 2).sort((a, b) => Number(b.o.aboutHomeopathy) - Number(a.o.aboutHomeopathy) || b.s - a.s || b.o.publishedAt.localeCompare(a.o.publishedAt)).slice(0, n).map((x) => card(x.o)),
    author: async (id) => dir.authors.get(id) ?? null,
    institution: async (id) => dir.institutions.get(id) ?? null,
    authors: async (o) => {
      const all = [...dir.authors.values()]
        .filter((a) => (!o.q?.trim() || begins(nameSearch(a.name), o.q)) && (!o.ids || o.ids.includes(a.id)) && (!o.institution || a.institutionIds.includes(o.institution)) && (!o.topic || a.topics.includes(o.topic)))
        .sort((a, b) => (o.sort === "name" ? 0 : (o.sort === "recent" ? b.recentCount - a.recentCount : 0) || b.paperCount - a.paperCount) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
      return page(o.sort === "cited" ? cited(all, (p) => p.authors) : all, o);
    },
    institutions: async (o) => {
      const all = [...dir.institutions.values()]
        .filter((i) => (!o.q?.trim() || begins(placeSearch(i), o.q)) && (!o.ids || o.ids.includes(i.id)) && (!o.country || i.country === o.country))
        .sort((a, b) => (o.sort === "name" ? 0 : b.paperCount - a.paperCount) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
      return page(o.sort === "cited" ? cited(all, (p) => p.institutions) : all, o);
    },
    authorsAt: async (id, limit) => {
      const n = tally(papers.flatMap((p) => p.authors.filter((a) => a.institutionIds.includes(id)).map((a) => a.id)));
      return Object.entries(n).map(([x, k]) => ({ id: x, name: dir.authors.get(x)!.name, n: k })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).slice(0, limit);
    },
    journals: async () => Object.entries(tally(papers.map((p) => shortJournal(p.journal)))).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)),
    countries: async () => Object.entries(tally([...dir.institutions.values()].flatMap((i) => i.country ?? []))).map(([name, n]) => ({ name, n })).sort((a, b) => a.name.localeCompare(b.name)),
    years: async (q) => { const any = { ...q, from: undefined, to: undefined }; return tally(matching(pick(any), any).map(([p]) => p.publishedAt.slice(0, 4))); },
    counts: async (kind, id) => {
      const mine = papers.filter((p) => (kind === "author" ? p.authors : p.institutions).some((x) => x.id === id));
      return { retracted: mine.filter((p) => p.isRetracted).length, trials: mine.filter((p) => !p.isRetracted && p.retractedTrial).length, notices: mine.filter((p) => isCorrection(p.title)).length, citations: mine.reduce((n, p) => n + (p.aboutHomeopathy && !underRetraction(p) ? p.citedBy : 0), 0), study: tally(mine.map((p) => p.studyType)) };
    },
    partners: async (kind, id, limit) => {
      const of = (p: Paper) => (kind === "author" ? p.authors : p.institutions).map((x) => x.id);
      const shared = tally(papers.filter((p) => of(p).includes(id)).flatMap((p) => of(p).filter((x) => x !== id)));
      const from = kind === "author" ? dir.authors : dir.institutions;
      return Object.entries(shared).map(([x, n]) => ({ id: x, name: from.get(x)!.name, shared: n })).sort((a, b) => b.shared - a.shared || a.name.localeCompare(b.name)).slice(0, limit);
    },
    ready: async () => {},
    ids: async () => [...papers].sort(newest).map(({ id, publishedAt }) => ({ id, publishedAt })),
    vocabulary: async () => vocabulary([...papers.map((p) => p.title), ...[...dir.authors.values()].map((a) => a.name), ...[...dir.institutions.values()].map((i) => i.name)], papers.map((p) => p.abstract.map((s) => s.text).join(" "))),
    stats: async () => {
      const about = papers.filter((p) => p.aboutHomeopathy);
      return {
        about: about.length, mentions: papers.length - about.length, authors: dir.authors.size, institutions: dir.institutions.size,
        newest: papers.reduce<string | null>((m, p) => (!m || p.publishedAt > m ? p.publishedAt : m), null), topics: tally(about.flatMap((p) => p.topics)),
        unchecked: papers.filter((p) => p.summary && !p.summary.check).length, sources,
      };
    },
  };
}
