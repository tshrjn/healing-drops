import type { Card } from "../card";
import type { Reference } from "../cite";
import type { AuthorEntry, InstitutionEntry } from "../people";
import type { Outcome } from "../taxonomy";
import type { Paper, Sources, StudyType } from "../types";

export type { Card };
export const PAGE_SIZE = 20;
export type Sort = "new" | "trending" | "starred" | "discussed" | "cited" | "relevance";
export type Follows = { author: string[]; institution: string[]; topic: string[] };
export type ListQuery = {
  sort: Sort; page?: number; pageSize?: number;
  q?: string; /** Also papers without every word, when they come close to the one with the rarest words of the search. */ any?: boolean; /** Any of these topics, */ topic?: string[]; /** and any of these kinds of study. */ study?: StudyType[]; author?: string; institution?: string;
  outcome?: Outcome; /** By the name we show, see `shortJournal`. */ journal?: string;
  /** Whether the record names a company that makes or sells the remedies. "no" is every other paper, also one that declares nothing. */ company?: "yes" | "no";
  /** Papers that this author also wrote, */ with?: string; /** that name this institution too, */ partner?: string; /** or that this author wrote from `institution`. */ by?: string;
  /** Years, inclusive. */
  from?: number; to?: number; openAccess?: boolean; /** Can be read here. */ pdf?: boolean; /** Has a comment. */ discussed?: boolean; /** Has a figure that we may show. */ figures?: boolean; /** Has a summary made from the full paper, not only from its abstract. */ fullText?: boolean; follows?: Follows;
  /** Leaves out papers that only mention homeopathy, unless the search is for the paper's own number. */
  about?: boolean;
  /** Only studies to put forward on our own account: not under a retraction, and with somebody to compare the treated people with. */
  sound?: boolean;
};
/** For each filter, how many papers of the current list each choice would show. The filter's own setting is left out, so the other choices keep their counts. */
export type Facets = { study: Record<string, number>; outcome: Record<string, number>; topic: Record<string, number>; institution: { id: string; name: string; n: number }[]; journal: { id: string; name: string; n: number }[]; /** How many papers name a remedy company, and how many do not. */ company: { yes: number; no: number }; openAccess: number; pdf: number; figures: number; fullText: number; mentions: number };
export type Stats = {
  /** Papers about homeopathy, and papers that only mention it. The catalogue holds both, so add them for a total. */
  about: number; mentions: number; authors: number; institutions: number; newest: string | null;
  /** Papers about homeopathy under each topic. */
  topics: Record<string, number>;
  /** Summaries that no second model has checked yet. */
  unchecked: number;
  /** Null when the last load did not say. */
  sources: Sources | null;
};
export type PeopleQuery = { q?: string; ids?: string[]; institution?: string; topic?: string; /** Most papers (the default), most papers in the last two years, most citations, or by name. */ sort?: "papers" | "recent" | "cited" | "name"; limit: number; offset?: number };
export type PlaceQuery = { q?: string; ids?: string[]; country?: string; /** Most papers (the default), most citations, or by name. */ sort?: "papers" | "cited" | "name"; limit: number; offset?: number };

export interface Catalog {
  /** `last` is how many papers under a retraction and passing mentions come after everything else, which only the best match order does. What a study found never matters. */
  list(q: ListQuery): Promise<{ items: Card[]; total: number; last: number }>;
  facets(q: ListQuery): Promise<Facets>;
  /** How many papers of the list have a comment. Apart from the other counts, because it changes at any moment. */
  discussed(q: ListQuery): Promise<number>;
  /** Also finds a paper by the id of another record of it. */
  get(id: string): Promise<Paper | null>;
  /** In the order asked for. Unknown ids are left out. */
  cards(ids: string[]): Promise<Card[]>;
  /** The same, with everything we hold of each. */
  full(ids: string[]): Promise<Paper[]>;
  /** Only what a reference needs, of these papers or of the first `pageSize` of a list, in that order. */
  references(of: string[] | ListQuery): Promise<Reference[]>;
  /** Never a retracted paper, or another report of the same trial. */
  related(p: Paper, n: number): Promise<Card[]>;
  /** Also finds an author by an id their page used to have. */
  author(id: string): Promise<AuthorEntry | null>;
  /** Also finds an institution by an id its page used to have. */
  institution(id: string): Promise<InstitutionEntry | null>;
  /** Ordered by citations, each entry says how many: those of papers on homeopathy here that no retraction touches. */
  authors(o: PeopleQuery): Promise<{ items: AuthorEntry[]; total: number }>;
  institutions(o: PlaceQuery): Promise<{ items: InstitutionEntry[]; total: number }>;
  /** Who gave this address on the most papers, with how many. Their other papers are not counted. */
  authorsAt(institution: string, limit: number): Promise<{ id: string; name: string; n: number }[]>;
  /** Every journal here, by the name we show, those with the most papers first. */
  journals(): Promise<{ name: string; n: number }[]>;
  /** Every country with an institution here, by name, and how many institutions it has. */
  countries(): Promise<{ name: string; n: number }[]>;
  /** How many papers of the list each year has, whatever years are chosen. Years without one are left out. */
  years(q: ListQuery): Promise<Record<string, number>>;
  /** Of the papers of this person or place: how many are retracted, how many report a trial of which another report was retracted, how many are corrections or notices, how many there are of each kind of study, and the citations of those on homeopathy that no retraction touches. */
  counts(kind: "author" | "institution", id: string): Promise<{ retracted: number; trials: number; notices: number; citations: number; study: Record<string, number> }>;
  /** Who, or which institutions, share the most papers with this one. */
  partners(kind: "author" | "institution", id: string, limit: number): Promise<{ id: string; name: string; shared: number }[]>;
  stats(): Promise<Stats>;
  /** Every word of titles, names and abstracts with its count, for "Did you mean". See `vocabulary` in find.ts. */
  vocabulary(): Promise<[string, number][]>;
  /** Every paper's address, newest first, for the sitemap. */
  ids(): Promise<{ id: string; publishedAt: string }[]>;
  /** Fails when the catalogue cannot be read. */
  ready(): Promise<void>;
}

/**
 * Trending is reader activity only: stars and comments from the last 30 days, fading with a 7-day decay. Each reader counts
 * once per paper, and not until their account is a day old. It says nothing about quality, and study results never affect it.
 * A retracted paper, or another report of a trial that a retraction was about, is in none of the lists ordered by what readers
 * or other papers did with it.
 */
export const POPULAR: Sort[] = ["trending", "starred", "discussed", "cited"];
export const TRENDING = { windowDays: 30, decayDays: 7, accountHours: 24 };

