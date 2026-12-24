import type { AuthorEntry, InstitutionEntry } from "../people";
import type { Paper, StudyType } from "../types";

export const PAGE_SIZE = 20;
export type Sort = "hot" | "new" | "cited" | "liked" | "relevance";
export type Follows = { author: string[]; institution: string[]; topic: string[] };
export type ListQuery = {
  sort: Sort; page?: number; pageSize?: number;
  q?: string; topic?: string; study?: StudyType; author?: string; institution?: string;
  /** YYYY-MM-DD, inclusive. */
  from?: string; openAccess?: boolean; follows?: Follows;
};
export type Listed = Paper & { votes: number; comments: number };
export type Stats = {
  papers: number; authors: number; institutions: number; newest: string | null;
  topics: Record<string, number>; studyTypes: Record<string, number>;
};

export interface Catalog {
  list(q: ListQuery): Promise<{ items: Listed[]; total: number }>;
  get(id: string): Promise<Listed | null>;
  many(ids: string[]): Promise<Listed[]>;
  related(p: Paper, n: number): Promise<Listed[]>;
  author(id: string): Promise<AuthorEntry | null>;
  institution(id: string): Promise<InstitutionEntry | null>;
  authors(o: { q?: string; ids?: string[]; institution?: string; limit: number }): Promise<AuthorEntry[]>;
  institutions(o: { q?: string; ids?: string[]; limit: number }): Promise<InstitutionEntry[]>;
  stats(): Promise<Stats>;
}

/** Hot = what readers do + citations, minus age. With no activity yet it leans on citations and date. */
export const HOT = { vote: 3, comment: 4, view: 0.05, cited: 0.3, ageDays: 120 };
