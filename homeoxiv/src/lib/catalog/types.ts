import type { AuthorEntry, InstitutionEntry } from "../people";
import type { Outcome } from "../taxonomy";
import type { Paper, StudyType } from "../types";

export const PAGE_SIZE = 20;
export type Sort = "new" | "trending" | "starred" | "cited" | "relevance";
export type Follows = { author: string[]; institution: string[]; topic: string[] };
export type ListQuery = {
  sort: Sort; page?: number; pageSize?: number;
  q?: string; topic?: string; study?: StudyType; author?: string; institution?: string;
  outcome?: Outcome;
  /** Years, inclusive. */
  from?: number; to?: number; openAccess?: boolean; follows?: Follows;
  /** Leaves out papers that only mention homeopathy. */
  about?: boolean;
};
export type Listed = Paper & { stars: number; comments: number };
export type Stats = {
  /** Papers counted here, and how many papers in the whole catalogue only mention homeopathy. */
  papers: number; mentions: number; authors: number; institutions: number; newest: string | null;
  topics: Record<string, number>; studyTypes: Record<string, number>; outcomes: Record<string, number>;
};

export interface Catalog {
  list(q: ListQuery): Promise<{ items: Listed[]; total: number }>;
  get(id: string): Promise<Listed | null>;
  many(ids: string[]): Promise<Listed[]>;
  related(p: Paper, n: number): Promise<Listed[]>;
  /** Also finds an author by an id their page used to have. */
  author(id: string): Promise<AuthorEntry | null>;
  institution(id: string): Promise<InstitutionEntry | null>;
  authors(o: { q?: string; ids?: string[]; institution?: string; limit: number }): Promise<AuthorEntry[]>;
  institutions(o: { q?: string; ids?: string[]; limit: number }): Promise<InstitutionEntry[]>;
  /** Paper, topic, study type and outcome counts cover papers about homeopathy, or every paper when `all` is set. */
  stats(all?: boolean): Promise<Stats>;
  /** Every paper's address, newest first, for the sitemap. */
  ids(): Promise<{ id: string; publishedAt: string }[]>;
}

/**
 * Trending is reader activity only: stars and comments from the last 30 days, fading with a 7-day decay. Each reader counts
 * once per paper. It says nothing about quality, and study results never affect it.
 */
export const TRENDING = { windowDays: 30, decayDays: 7 };
