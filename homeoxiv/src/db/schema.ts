import { sql } from "drizzle-orm";
import { boolean, check, customType, date, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import type { Card } from "../lib/card";
import type { Paper, Sources } from "../lib/types";

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const at = (name: string) => timestamp(name, { withTimezone: true });

/** The whole record lives in `data`. The other columns exist to filter, sort and search. */
export const papers = pgTable("papers", {
  id: text().primaryKey(),
  data: jsonb().$type<Paper>().notNull(),
  /** The parts a list shows. Null until the first load after this column was added. */
  card: jsonb().$type<Card>(),
  /** PubMed, PMC and DOI numbers in lower case, with spaces around each. */
  ids: text().notNull().default(""),
  publishedAt: date("published_at").notNull(),
  studyType: text("study_type").notNull(),
  aboutHomeopathy: boolean("about_homeopathy").notNull().default(true),
  topics: text().array().notNull(),
  authorIds: text("author_ids").array().notNull(),
  institutionIds: text("institution_ids").array().notNull(),
  citedBy: integer("cited_by").notNull().default(0),
  isOpenAccess: boolean("is_open_access").notNull().default(false),
  isRetracted: boolean("is_retracted").notNull().default(false),
  /** From the AI summary. Null when there is no summary, or the paper made no comparison. */
  reportedResult: text("reported_result"),
  starCount: integer("star_count").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  search: tsvector().notNull(),
  addedAt: at("added_at").notNull().defaultNow(),
  /** False once a paper has left the data file. It is shown nowhere, but its stars and comments are kept in case it returns. */
  listed: boolean().notNull().default(true),
}, (t) => [
  index("papers_published_idx").on(t.publishedAt.desc()),
  index("papers_cited_idx").on(t.citedBy.desc()),
  index("papers_stars_idx").on(t.starCount.desc()),
  index("papers_topics_idx").using("gin", t.topics),
  index("papers_authors_idx").using("gin", t.authorIds),
  index("papers_institutions_idx").using("gin", t.institutionIds),
  index("papers_search_idx").using("gin", t.search),
]);

/** Rebuilt from the papers on every load. */
export const authors = pgTable("authors", {
  id: text().primaryKey(), name: text().notNull(), orcid: text(),
  institutionIds: text("institution_ids").array().notNull(), paperCount: integer("paper_count").notNull(), search: text().notNull(),
  /** Papers in the two years before the newest one in the catalogue, and the topics written about most. */
  recentCount: integer("recent_count").notNull().default(0), topics: text().array().notNull().default(sql`'{}'::text[]`),
}, (t) => [index("authors_count_idx").on(t.paperCount.desc())]);

/** Ids an author page used to have. An id changes when an ORCID is added or two records turn out to be one person. */
export const authorAliases = pgTable("author_aliases", { id: text().primaryKey(), authorId: text("author_id").notNull() }, (t) => [index("author_aliases_author_idx").on(t.authorId)]);

/** Addresses that institution and paper pages used to have: a spelling joined with another, or a second record of one paper. */
export const pageAliases = pgTable("page_aliases", { kind: text({ enum: ["institution", "paper"] }).notNull(), id: text().notNull(), targetId: text("target_id").notNull() },
  (t) => [primaryKey({ columns: [t.kind, t.id] }), index("page_aliases_target_idx").on(t.kind, t.targetId)]);

export const institutions = pgTable("institutions", {
  id: text().primaryKey(), name: text().notNull(), country: text(),
  paperCount: integer("paper_count").notNull(), search: text().notNull(),
}, (t) => [index("institutions_count_idx").on(t.paperCount.desc())]);

/** One row for each load. Pages keep what they read until this changes. `sources` says when the papers were last looked up, for /about. */
export const loads = pgTable("catalogue_loads", { id: integer().primaryKey().generatedAlwaysAsIdentity(), at: at("at").notNull().defaultNow(), sources: jsonb().$type<Sources>() });

export const users = pgTable("users", {
  id: text().primaryKey(), handle: text().notNull().unique(), name: text().notNull(), imageUrl: text("image_url"),
  createdAt: at("created_at").notNull().defaultNow(), /** Set by a moderator. The account can then change nothing but delete itself. */ suspendedAt: at("suspended_at"),
});
/**
 * Suspended readers who deleted their data. `key` is a keyed hash of the email address, and nothing else is kept. The row goes when
 * the same address signs up again, because the new account is then suspended itself and a moderator can lift that.
 */
export const suspendedEmails = pgTable("suspended_emails", { key: text().primaryKey(), /** When the account was suspended. */ since: at("since").notNull() });
const userId = (name = "user_id") => text(name).notNull().references(() => users.id, { onDelete: "cascade" });
const paperId = () => text("paper_id").notNull().references(() => papers.id, { onDelete: "cascade" });

/** A star is counted in public and lists the paper in the reader's private library. */
export const stars = pgTable("stars", { userId: userId(), paperId: paperId(), createdAt: at("created_at").notNull().defaultNow() },
  (t) => [primaryKey({ columns: [t.userId, t.paperId] }), index("stars_paper_idx").on(t.paperId)]);

export const follows = pgTable("follows", {
  userId: userId(), kind: text({ enum: ["author", "institution", "topic"] }).notNull(), targetId: text("target_id").notNull(), createdAt: at("created_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.kind, t.targetId] }), index("follows_target_idx").on(t.kind, t.targetId)]);

export const comments = pgTable("comments", {
  id: uuid().primaryKey().defaultRandom(), paperId: paperId(),
  /** Null once the writer has erased their data. Replies by others stay readable. */
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  parentId: uuid("parent_id").references((): AnyPgColumn => comments.id, { onDelete: "cascade" }),
  body: text().notNull(), /** The passage or figure the comment is about, copied when it was written. */
  anchor: text({ enum: ["abstract", "summary", "figure", "pdf"] }), quote: text(), page: smallint(),
  voteCount: integer("vote_count").notNull().default(0),
  createdAt: at("created_at").notNull().defaultNow(), editedAt: at("edited_at"), deletedAt: at("deleted_at"), /** Set by a moderator. */ hiddenAt: at("hidden_at"),
  /** Made by the browser for each text it holds, so that a text sent twice is posted once. */ draftId: uuid("draft_id"),
}, (t) => [uniqueIndex("comments_draft_idx").on(t.userId, t.draftId), index("comments_paper_idx").on(t.paperId, t.createdAt), index("comments_user_idx").on(t.userId, t.createdAt), index("comments_parent_idx").on(t.parentId), check("comments_body_len", sql`length(${t.body}) <= 5000`)]);

/**
 * A reader's own highlight, note, or both. It is sent to nobody else: no count, page or list for others is made from this table.
 * Without a quote it is a note on the whole paper.
 */
export const highlights = pgTable("highlights", {
  id: uuid().primaryKey().defaultRandom(), userId: userId(), paperId: paperId(),
  anchor: text({ enum: ["abstract", "summary", "pdf"] }), quote: text(), page: smallint(),
  /** Which of several places with the same words, counted from 0. */ nth: smallint().notNull().default(0),
  note: text().notNull().default(""), createdAt: at("created_at").notNull().defaultNow(), editedAt: at("edited_at"),
}, (t) => [index("highlights_user_idx").on(t.userId, t.paperId, t.createdAt), index("highlights_paper_idx").on(t.paperId),
  check("highlights_len", sql`length(${t.note}) <= 5000 and length(coalesce(${t.quote}, '')) <= 3000`), check("highlights_holds", sql`${t.quote} is not null or ${t.note} <> ''`)]);

export const commentVotes = pgTable("comment_votes", { userId: userId(), commentId: uuid("comment_id").notNull().references(() => comments.id, { onDelete: "cascade" }) },
  (t) => [primaryKey({ columns: [t.userId, t.commentId] }), index("comment_votes_comment_idx").on(t.commentId)]);

/** Open reports. A row goes when a moderator closes it, and the copy of the text with it. */
export const reports = pgTable("reports", {
  userId: userId(), commentId: uuid("comment_id").notNull().references(() => comments.id, { onDelete: "cascade" }), reason: text().notNull(), createdAt: at("created_at").notNull().defaultNow(),
  /** The comment and its quote as they were when it was reported, since the writer can delete them. */ body: text(), quote: text(),
}, (t) => [primaryKey({ columns: [t.userId, t.commentId] }), index("reports_comment_idx").on(t.commentId)]);

export const notifications = pgTable("notifications", {
  id: uuid().primaryKey().defaultRandom(), userId: userId(), kind: text({ enum: ["reply", "paper"] }).notNull(),
  paperId: paperId(), commentId: uuid("comment_id").references(() => comments.id, { onDelete: "cascade" }),
  createdAt: at("created_at").notNull().defaultNow(), readAt: at("read_at"),
}, (t) => [index("notifications_user_idx").on(t.userId, t.createdAt.desc()), index("notifications_comment_idx").on(t.commentId)]);

/** How often a reader did something on one day, so that nobody can flood the site. */
export const actionUsage = pgTable("action_usage", { userId: userId(), action: text().notNull(), day: date().notNull(), count: integer().notNull().default(0) },
  (t) => [primaryKey({ columns: [t.userId, t.action, t.day] })]);

/**
 * Tries to sign in and codes sent, so that nobody can guess a password or fill someone's inbox, and searches and files from one network, so that nobody can keep the site busy. `key` is a keyed hash of an email
 * or network address, never the address itself. Rows are deleted a day after they were made.
 */
export const signInLimits = pgTable("sign_in_limits", { key: text().notNull(), action: text().notNull(), since: at("since").notNull().defaultNow(), count: integer().notNull().default(1) },
  (t) => [primaryKey({ columns: [t.key, t.action] }), index("sign_in_limits_since_idx").on(t.since)]);

export const chatUsage = pgTable("chat_usage", { userId: userId(), day: date().notNull(), count: integer().notNull().default(0) },
  (t) => [primaryKey({ columns: [t.userId, t.day] })]);
