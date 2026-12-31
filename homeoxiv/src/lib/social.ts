import { and, asc, count, desc, eq, gt, inArray, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { atomically, type Db } from "../db";
import { actionUsage, chatUsage, comments, commentVotes, follows, notifications, papers, reports, stars, suspendedEmails, users } from "../db/schema";
import { matching, settled, stands } from "./catalog/postgres";
import type { Follows } from "./catalog/types";
import { matches } from "./follows";
import { nameProblem, tidyName } from "./display-name";
import { adminIds } from "./env";
import { isQuoted, type Anchor } from "./quotes";
import { withheld } from "./store";
import { UNSAFE } from "./reports";
import { authorNames, namesake } from "./namesakes";
import { slug, straight, tidyComment } from "./text";
import type { Paper } from "./types";

/** A message that is safe to show to the reader as it is, with the HTTP status that fits it. */
export class UserError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export type FollowKind = keyof Follows;
export const EDIT_MINUTES = 15;
const PER_MINUTE = 5;
/** In the first 24 hours of an account. */
export const FIRST_DAY = 3;
/** How often one reader can do each of these in a day. Far above real use, and low enough that one account cannot flood the site. */
export const DAILY = { star: 200, follow: 200, comment: 50, edit: 100, vote: 300, note: 500, report: 20, rename: 5, /** Taking back a star, a follow or a mark, and marking notices as read. */ undo: 1000 };
const OVER: Record<keyof typeof DAILY, string> = { star: "starred", follow: "followed", comment: "commented", edit: "edited comments", vote: "marked comments as helpful", note: "saved highlights and notes", report: "reported", rename: "changed your name", undo: "taken things back or marked them as read" };

/**
 * Holds the account until the transaction ends, so that what one reader does at the same moment happens one after another, and nothing
 * lands after a suspension. It comes before any lock on a paper or a comment, in every function here, so that two of them never wait
 * for each other. Someone else's reply can still name this account meanwhile, but not while it is being erased.
 */
async function holdAccount(tx: Pick<Db, "select">, userId: string) {
  const [who] = await tx.select({ suspendedAt: users.suspendedAt, isNew: sql<boolean>`${users.createdAt} > now() - interval '24 hours'` }).from(users).where(eq(users.id, userId)).for("no key update");
  if (who?.suspendedAt) throw new UserError(SUSPENDED, 403);
  return who;
}
/** Counts one action against today's limit, in the same transaction as the action itself. */
export async function spend(tx: Pick<Db, "insert" | "select">, userId: string, action: keyof typeof DAILY) {
  await holdAccount(tx, userId);
  const [row] = await tx.insert(actionUsage).values({ userId, action, day: sql`current_date`, count: 1 })
    .onConflictDoUpdate({ target: [actionUsage.userId, actionUsage.action, actionUsage.day], set: { count: sql`${actionUsage.count} + 1` }, setWhere: sql`${actionUsage.count} < ${DAILY[action]}` }).returning({ n: actionUsage.count });
  if (!row) throw new UserError(`You have ${OVER[action]} ${DAILY[action].toLocaleString("en-GB")} times today, which is the limit. It resets at midnight UTC.`, 429);
}

type Tx = Pick<Db, "update">;
// The counts are recomputed from the rows, but under READ COMMITTED a statement only sees what was committed when it began.
// Two people starring at once would each count without the other, so every change first locks the row that holds the count
// (in id order, so two transactions never wait on each other) and the recount then runs after the other one has committed.
type Lockable = Pick<Db, "select">;
const lockPapers = (tx: Lockable, ids: string[]) => tx.select({ id: papers.id }).from(papers).where(inArray(papers.id, ids)).orderBy(asc(papers.id)).for("no key update");
const lockComments = (tx: Lockable, ids: string[]) => tx.select({ id: comments.id }).from(comments).where(inArray(comments.id, ids)).orderBy(asc(comments.id)).for("no key update");
const recountStars = (tx: Tx, ids: string[]) => tx.update(papers).set({ starCount: sql`(select count(*) from stars s join users u on u.id = s.user_id where s.paper_id = ${papers}.id and u.suspended_at is null)` }).where(inArray(papers.id, ids));
const recountComments = (tx: Tx, ids: string[]) => tx.update(papers).set({ commentCount: sql`(select count(*) from comments c where c.paper_id = ${papers}.id and c.deleted_at is null and c.hidden_at is null)` }).where(inArray(papers.id, ids));
const recountCommentVotes = (tx: Tx, ids: string[]) => tx.update(comments).set({ voteCount: sql`(select count(*) from comment_votes v join users u on u.id = v.user_id where v.comment_id = ${comments}.id and u.suspended_at is null)` }).where(inArray(comments.id, ids));

export const SUSPENDED = "A moderator has suspended this account, so it cannot star, follow or comment. You can still read everything and delete your data.";
export const NO_PAPER = "That paper is not in the catalogue.";

/** A handle nobody has. One made from "Reader" always has an ending. */
async function newHandle(name: string, take: (handle: string) => Promise<boolean>): Promise<string> {
  const base = slug(name).slice(0, 30) || "reader";
  for (let i = 0; i < 5; i++) {
    const handle = i === 0 && base !== "reader" ? base : `${base}-${Math.random().toString(36).slice(2, 7)}`;
    if (await take(handle)) return handle;
  }
  throw new Error("could not create a unique handle");
}

/**
 * Finds the account, or creates it on first sign-in. Every account starts here, however its owner signed in, so this is where
 * a name that could pass for the site or its doctor is refused. The reader is then called "Reader" and can choose another name.
 * An address that was suspended when its owner deleted their data starts suspended, so a moderator can still lift it.
 */
export async function ensureUser(db: Db, id: string, profile: () => Promise<{ name: string | null; imageUrl: string | null } | null>, emailKey?: () => string) {
  const [found] = await db.select().from(users).where(eq(users.id, id));
  if (found) return found;
  const known = await profile();
  if (!known) return null;
  const { name: raw, imageUrl } = known;
  const wanted = tidyName(raw ?? ""), name = nameProblem(wanted, adminIds.has(id)) ? "Reader" : wanted;
  return atomically(db, async (tx) => {
    const [held] = emailKey ? await tx.delete(suspendedEmails).where(eq(suspendedEmails.key, emailKey())).returning() : [];
    let made: typeof users.$inferSelect | undefined;
    await newHandle(name, async (handle) => {
      await tx.insert(users).values({ id, handle, name, imageUrl, suspendedAt: held?.since }).onConflictDoNothing();
      [made] = await tx.select().from(users).where(eq(users.id, id));
      return !!made;
    });
    return made!;
  });
}

/** Changes the name beside a reader's comments. The address of their profile stays, unless it was made up for them. Returns that address. */
export async function rename(db: Db, id: string, raw: string): Promise<string> {
  const name = tidyName(raw), problem = nameProblem(name, adminIds.has(id));
  if (problem) throw new UserError(problem);
  const [me] = await db.select().from(users).where(eq(users.id, id));
  if (!me) throw new UserError("That account is no longer there.", 404);
  if (name === me.name) return me.handle;
  await atomically(db, async (tx) => { await spend(tx, id, "rename"); await tx.update(users).set({ name }).where(eq(users.id, id)); });
  if (!/^reader-[a-z0-9]{1,5}$/.test(me.handle) || name === "Reader") return me.handle;
  return newHandle(name, async (handle) => !(await db.select({ id: users.id }).from(users).where(eq(users.handle, handle))).length && db.update(users).set({ handle }).where(eq(users.id, id)).then(() => true, () => false));
}

export async function setStar(db: Db, userId: string, paperId: string, on: boolean) {
  const [paper] = await db.select({ isRetracted: papers.isRetracted, trial: sql<boolean>`${papers.card}->>'retractedTrial' is not null` }).from(papers).where(and(eq(papers.id, paperId), eq(papers.listed, true)));
  if (!paper) throw new UserError(NO_PAPER, 404);
  if (on && paper.isRetracted) throw new UserError("This paper has been retracted, so it cannot be starred.", 409);
  if (on && paper.trial) throw new UserError("Another report of this trial was retracted, so this paper cannot be starred.", 409);
  await atomically(db, async (tx) => {
    await spend(tx, userId, on ? "star" : "undo");
    await lockPapers(tx, [paperId]);
    if (on) await tx.insert(stars).values({ userId, paperId }).onConflictDoNothing();
    else await tx.delete(stars).where(and(eq(stars.userId, userId), eq(stars.paperId, paperId)));
    await recountStars(tx, [paperId]);
  });
}

export async function setFollow(db: Db, userId: string, kind: FollowKind, targetId: string, on: boolean) {
  await atomically(db, async (tx) => {
    await spend(tx, userId, on ? "follow" : "undo");
    if (on) await tx.insert(follows).values({ userId, kind, targetId }).onConflictDoNothing();
    else await tx.delete(follows).where(and(eq(follows.userId, userId), eq(follows.kind, kind), eq(follows.targetId, targetId)));
  });
}

export async function followsOf(db: Db, userId: string): Promise<Follows> {
  const out: Follows = { author: [], institution: [], topic: [] };
  for (const r of await db.select().from(follows).where(eq(follows.userId, userId)).orderBy(desc(follows.createdAt))) out[r.kind].push(r.targetId);
  return out;
}

export async function followerCount(db: Db, kind: FollowKind, targetId: string) {
  return (await db.select({ n: count() }).from(follows).innerJoin(users, eq(users.id, follows.userId)).where(and(eq(follows.kind, kind), eq(follows.targetId, targetId), isNull(users.suspendedAt))))[0].n;
}

export type Activity = { stars: number; comments: number; /** By this reader. */ starred: boolean };
export const NO_ACTIVITY: Activity = { stars: 0, comments: 0, starred: false };
/** What readers have done with these papers. The rest of a paper is cached, and this never is. */
export async function activityOf(db: Db | null, userId: string | null | undefined, ids: string[]): Promise<Map<string, Activity>> {
  if (!db || !ids.length) return new Map();
  const [counts, mine] = await Promise.all([
    db.select({ id: papers.id, stars: papers.starCount, comments: papers.commentCount }).from(papers).where(inArray(papers.id, ids)),
    userId ? db.select({ id: stars.paperId }).from(stars).where(and(eq(stars.userId, userId), inArray(stars.paperId, ids))) : [],
  ]);
  const starred = new Set(mine.map((r) => r.id));
  return new Map(counts.map(({ id, ...n }) => [id, { ...n, starred: starred.has(id) }]));
}

const LIBRARY = {
  starred: [], new: [desc(papers.publishedAt)], title: [sql`regexp_replace(lower(${papers.data}->>'title'), '^[^[:alnum:]]+', '')`],
  // A retracted paper stays in the library of who starred it, but its citations do not lift it.
  cited: [desc(stands), desc(papers.citedBy)],
} satisfies Record<string, SQL[]>;
export type LibrarySort = keyof typeof LIBRARY;
/** A reader's starred papers, the newest star first unless asked otherwise. `total` counts those that match the search, and `all` every one. */
export async function library(db: Db, userId: string, page: number, size: number, { q, sort = "starred" }: { q?: string; sort?: LibrarySort } = {}) {
  const mine = and(eq(stars.userId, userId), eq(papers.listed, true)), on = eq(papers.id, stars.paperId), found = q?.trim() ? matching(q).any : undefined;
  const [rows, [n]] = await Promise.all([
    db.select({ id: stars.paperId }).from(stars).innerJoin(papers, on).where(and(mine, found)).orderBy(...LIBRARY[sort], desc(stars.createdAt), asc(stars.paperId)).limit(size).offset((page - 1) * size),
    db.select({ all: count(), total: found ? sql<number>`(count(*) filter (where ${found}))::int` : count() }).from(stars).innerJoin(papers, on).where(mine),
  ]);
  return { ids: rows.map((r) => r.id), ...n };
}

export type { Anchor };
export type ThreadComment = {
  id: string; /** 0 for a comment, up to MAX_DEPTH for replies. */ depth: number; /** Whose comment this answers. Null for a removed one, undefined at the top. */ replyTo?: string | null;
  body: string; anchor: Anchor | null; quote: string | null; page: number | null;
  /** False when the quoted words cannot be found on the page: they come from a PDF, or the text has changed since. */
  quoteChecked: boolean; votes: number; createdAt: string; editedAt: string | null;
  removed: "deleted" | "hidden" | null; author: { name: string; handle: string; imageUrl: string | null; /** Named in ADMIN_USER_IDS. */ staff: boolean; /** The reader goes by the name of an author here, which nobody has checked. */ namesake: boolean } | null; mine: boolean; voted: boolean;
};
export type PdfMark = { id: string; page: number; quote: string };
export type ThreadOrder = "oldest" | "newest" | "helpful";
export type Thread = { items: ThreadComment[]; count: number; page: number; pages: number; order: ThreadOrder };
export const THREAD_PAGE = 50, MAX_DEPTH = 5;

type Row = { id: string; parentId: string | null; votes: number; removed: boolean };
/**
 * Puts comments in reading order with their depth: the oldest first unless asked otherwise, each followed by its replies in time order.
 * Replies nested deeper than MAX_DEPTH sit at that depth. It never calls itself, so a chain of any length is safe.
 */
export function readingOrder(rows: Row[], by: ThreadOrder = "oldest"): { id: string; parentId: string | null; depth: number }[] {
  const byId = new Map(rows.map((r) => [r.id, r]));
  // A removed comment is kept only while something still replies to it.
  const needed = new Set<string>();
  for (const r of rows) if (!r.removed) for (let at: Row | undefined = r; at && !needed.has(at.id); at = at.parentId ? byId.get(at.parentId) : undefined) needed.add(at.id);
  const replies = new Map<string | null, Row[]>();
  for (const r of rows) if (needed.has(r.id)) { const k = r.parentId && byId.has(r.parentId) ? r.parentId : null; replies.get(k)?.push(r) ?? replies.set(k, [r]); }
  // The rows arrive oldest first, and sorting keeps that order between equals.
  const tops = replies.get(null) ?? [];
  if (by === "helpful") tops.sort((x, y) => y.votes - x.votes);
  const todo = (by === "newest" ? tops : tops.reverse()).map((r) => ({ r, depth: 0 }));
  const out: { id: string; parentId: string | null; depth: number }[] = [];
  for (let next = todo.pop(); next; next = todo.pop()) {
    out.push({ id: next.r.id, parentId: next.r.parentId, depth: Math.min(next.depth, MAX_DEPTH) });
    for (const r of (replies.get(next.r.id) ?? []).toReversed()) todo.push({ r, depth: next.depth + 1 });
  }
  return out;
}

/** One page of a discussion. `focus` picks the page that holds that comment. */
export async function thread(db: Db, paperId: string, viewerId: string | null, at: { page?: number; focus?: string; order?: ThreadOrder } = {}): Promise<Thread> {
  const by = at.order ?? "oldest";
  // As with stars, a vote by an account younger than a day is shown and does not move a comment up.
  const votesThatCount = by === "helpful" ? sql<number>`(select count(*)::int from comment_votes v join users u on u.id = v.user_id where v.comment_id = ${comments}.id and ${settled})` : comments.voteCount;
  const rows = await db.select({ id: comments.id, parentId: comments.parentId, votes: votesThatCount, removed: sql<boolean>`(${comments.deletedAt} is not null or ${comments.hiddenAt} is not null)` })
    .from(comments).where(eq(comments.paperId, paperId)).orderBy(asc(comments.createdAt), asc(comments.id));
  const order = readingOrder(rows, by), pages = Math.max(1, Math.ceil(order.length / THREAD_PAGE));
  const found = at.focus ? order.findIndex((o) => o.id === at.focus) : -1;
  const page = Math.min(pages, Math.max(1, found >= 0 ? Math.floor(found / THREAD_PAGE) + 1 : at.page ?? 1));
  const shown = order.slice((page - 1) * THREAD_PAGE, page * THREAD_PAGE), ids = shown.map((o) => o.id);
  const count = rows.filter((r) => !r.removed).length;
  if (!ids.length) return { items: [], count, page, pages, order: by };
  const parents = shown.flatMap((o) => o.parentId ?? []);
  const [full, votes, names, [paper], known] = await Promise.all([
    db.select({ c: comments, u: users }).from(comments).leftJoin(users, eq(users.id, comments.userId)).where(inArray(comments.id, ids)),
    viewerId ? db.select({ id: commentVotes.commentId }).from(commentVotes).where(and(eq(commentVotes.userId, viewerId), inArray(commentVotes.commentId, ids))) : [],
    parents.length ? db.select({ id: comments.id, name: users.name }).from(comments).innerJoin(users, eq(users.id, comments.userId)).where(and(inArray(comments.id, parents), isNull(comments.deletedAt), isNull(comments.hiddenAt))) : [],
    db.select({ data: papers.data }).from(papers).where(eq(papers.id, paperId)), authorNames(db),
  ]);
  const byId = new Map(full.map((r) => [r.c.id, r])), mine = new Set(votes.map((v) => v.id)), nameOf = new Map(names.map((n) => [n.id, n.name]));
  const items = shown.flatMap(({ id, parentId, depth }): ThreadComment[] => {
    const r = byId.get(id);
    if (!r) return [];
    const { c, u } = r, removed = c.deletedAt ? "deleted" : c.hiddenAt ? "hidden" : null;
    return [{
      id, depth, ...(parentId ? { replyTo: nameOf.get(parentId) ?? null } : {}), ...(removed ? { body: "", anchor: null, quote: null, page: null } : { body: c.body, anchor: c.anchor, quote: c.quote, page: c.page }),
      quoteChecked: !!paper && !!c.quote && !!c.anchor && c.anchor !== "pdf" && isQuoted(withheld(paper.data), c.anchor, c.quote),
      votes: c.voteCount, createdAt: c.createdAt.toISOString(), editedAt: c.editedAt?.toISOString() ?? null, removed,
      author: u && !removed ? { name: u.name, handle: u.handle, imageUrl: u.imageUrl, staff: adminIds.has(u.id), namesake: !adminIds.has(u.id) && namesake(u.name, known) } : null, mine: !!viewerId && c.userId === viewerId, voted: mine.has(id),
    }];
  });
  return { items, count, page, pages, order: by };
}

/** The papers with the newest comments. As in the lists of popular papers, an account younger than a day does not bring one here. */
export const recentDiscussions = (db: Db, limit: number) => db.select({ id: papers.id, comments: papers.commentCount, latest: sql<Date>`max(${comments.createdAt})`.mapWith(comments.createdAt) })
  .from(comments).innerJoin(papers, eq(papers.id, comments.paperId)).innerJoin(sql`users u`, sql`u.id = ${comments.userId}`)
  .where(and(isNull(comments.deletedAt), isNull(comments.hiddenAt), eq(papers.listed, true), settled)).groupBy(papers.id, papers.commentCount).orderBy(desc(sql`max(${comments.createdAt})`)).limit(limit);

/** Where readers commented in the PDF, on every page of the discussion. */
export async function pdfMarks(db: Db, paperId: string): Promise<PdfMark[]> {
  const rows = await db.select({ id: comments.id, page: comments.page, quote: comments.quote }).from(comments)
    .where(and(eq(comments.paperId, paperId), eq(comments.anchor, "pdf"), isNotNull(comments.page), isNotNull(comments.quote), isNull(comments.deletedAt), isNull(comments.hiddenAt))).orderBy(asc(comments.createdAt)).limit(500);
  return rows as PdfMark[];
}

/** A quote is shown as the paper's words, so it is kept only if it is there. The comment itself is always kept. */
export function quoteFrom(paper: Paper, input: { anchor?: Anchor | null; quote?: string | null; page?: number | null }, longest = 600) {
  const none = { anchor: null, quote: null, page: null }, quote = input.quote?.trim().slice(0, longest);
  if (!quote || !input.anchor) return none;
  if (input.anchor === "pdf") return paper.pdfUrl ? { anchor: input.anchor, quote: straight(quote), page: input.page ?? null } : none;
  return isQuoted(withheld(paper), input.anchor, quote) ? { anchor: input.anchor, quote, page: null } : none;
}

export async function addComment(db: Db, userId: string, input: { paperId: string; parentId?: string | null; body: string; anchor?: Anchor | null; quote?: string | null; page?: number | null; draftId?: string }) {
  const body = tidyComment(input.body);
  if (!body) throw new UserError("Write something first.");
  if (body.length > 5000) throw new UserError("Comments can be up to 5,000 characters.");
  const [paper] = await db.select({ data: papers.data }).from(papers).where(and(eq(papers.id, input.paperId), eq(papers.listed, true)));
  if (!paper) throw new UserError(NO_PAPER, 404);
  const about = input.parentId ? { anchor: null, quote: null, page: null } : quoteFrom(paper.data, input);
  return atomically(db, async (tx) => {
    const who = await holdAccount(tx, userId);
    // A text that was sent twice, by two presses or a second try after a lost answer, is there once.
    if (input.draftId) { const [sent] = await tx.select({ id: comments.id }).from(comments).where(and(eq(comments.userId, userId), eq(comments.draftId, input.draftId))); if (sent) return sent.id; }
    if (who?.isNew && !adminIds.has(userId) && (await tx.select({ n: count() }).from(comments).where(eq(comments.userId, userId)))[0].n >= FIRST_DAY) throw new UserError(`A new account can post ${FIRST_DAY} comments in its first 24 hours. Your text is kept here, so you can post it after that.`, 429);
    const [{ n }] = await tx.select({ n: count() }).from(comments).where(and(eq(comments.userId, userId), gt(comments.createdAt, sql`now() - interval '1 minute'`)));
    if (n >= PER_MINUTE) throw new UserError("You are commenting quickly. Wait a minute, then try again.", 429);
    await spend(tx, userId, "comment");
    // The notice at the end names the reader who is answered. Their account is held for it now, before any paper, as everywhere here: when
    // they erase it at this moment, one of the two waits. It keeps nobody from writing, so two readers can answer each other at once.
    const [asked] = input.parentId ? await tx.select({ userId: comments.userId }).from(comments).where(eq(comments.id, input.parentId)) : [];
    if (asked?.userId && asked.userId !== userId) await tx.select({ id: users.id }).from(users).where(eq(users.id, asked.userId)).for("key share");
    // Hiding or deleting a comment takes the same lock, so the check below cannot be overtaken.
    await lockPapers(tx, [input.paperId]);
    let parent: typeof comments.$inferSelect | undefined;
    if (input.parentId) {
      [parent] = await tx.select().from(comments).where(eq(comments.id, input.parentId));
      if (!parent || parent.paperId !== input.paperId || parent.deletedAt || parent.hiddenAt) throw new UserError("The comment you are replying to is no longer there.", 404);
    }
    const [made] = await tx.insert(comments).values({ paperId: input.paperId, userId, parentId: parent?.id ?? null, body, ...about, draftId: input.draftId }).returning({ id: comments.id });
    await recountComments(tx, [input.paperId]);
    if (parent?.userId && parent.userId !== userId) await tx.insert(notifications).values({ userId: parent.userId, kind: "reply", paperId: input.paperId, commentId: made.id });
    return made.id;
  });
}

export async function editComment(db: Db, userId: string, id: string, body: string) {
  const text = tidyComment(body);
  if (!text || text.length > 5000) throw new UserError("Comments need between 1 and 5,000 characters.");
  await atomically(db, async (tx) => {
    await spend(tx, userId, "edit"); // It is given back when the edit is refused.
    // A report takes the same lock, so what it kept is what the moderator will find on the page.
    const [c] = await tx.select({ id: comments.id }).from(comments).where(and(eq(comments.id, id), eq(comments.userId, userId), isNull(comments.deletedAt), isNull(comments.hiddenAt), gt(comments.createdAt, sql`now() - make_interval(mins => ${EDIT_MINUTES}::int)`))).for("no key update");
    if (!c) return refuse(tx, userId, id, `Comments can be edited for ${EDIT_MINUTES} minutes after posting.`);
    if ((await tx.select({ id: reports.commentId }).from(reports).where(eq(reports.commentId, id)).limit(1)).length) throw new UserError("This comment was reported, so it cannot be changed until a moderator has looked at it. You can still delete it.", 409);
    await tx.update(comments).set({ body: text, editedAt: new Date() }).where(eq(comments.id, id));
  });
}

/** Explains why a write matched nothing: the comment is gone, or it is someone else's. */
async function refuse(db: Pick<Db, "select">, userId: string, id: string, otherwise: string): Promise<never> {
  const [c] = await db.select({ userId: comments.userId, deletedAt: comments.deletedAt }).from(comments).where(eq(comments.id, id));
  if (!c || c.deletedAt) throw new UserError("That comment is no longer there.", 404);
  throw c.userId === userId ? new UserError(otherwise, 403) : new UserError("Only the person who wrote a comment can change it.", 403);
}

/** Removes the text for good, not just from view. A copy stays with an open report until a moderator closes it. */
export async function deleteComment(db: Db, userId: string, id: string) {
  await atomically(db, async (tx) => {
    const [target] = await tx.select({ paperId: comments.paperId }).from(comments).where(eq(comments.id, id));
    if (target) await lockPapers(tx, [target.paperId]);
    const [gone] = await tx.update(comments).set({ body: "", quote: null, deletedAt: new Date() })
      .where(and(eq(comments.id, id), isNull(comments.deletedAt), eq(comments.userId, userId))).returning({ paperId: comments.paperId });
    if (!gone) return refuse(tx, userId, id, "That comment could not be deleted.");
    await tx.delete(notifications).where(eq(notifications.commentId, id));
    await recountComments(tx, [gone.paperId]);
  });
}

/** A moderator can take a comment out of view and put it back. The writer's text is kept. */
export async function hideComment(db: Db, id: string, hidden: boolean) {
  await atomically(db, async (tx) => {
    const [target] = await tx.select({ paperId: comments.paperId }).from(comments).where(eq(comments.id, id));
    if (target) await lockPapers(tx, [target.paperId]);
    const [c] = await tx.update(comments).set({ hiddenAt: hidden ? new Date() : null }).where(and(eq(comments.id, id), isNull(comments.deletedAt))).returning({ paperId: comments.paperId });
    if (!c) throw new UserError("That comment is no longer there.", 404);
    await tx.delete(reports).where(eq(reports.commentId, id));
    await recountComments(tx, [c.paperId]);
  });
}

export async function hiddenComments(db: Db) {
  return db.select({ id: comments.id, paperId: comments.paperId, body: comments.body, author: users.name, authorId: comments.userId, suspended: sql<boolean>`${users.suspendedAt} is not null` }).from(comments).leftJoin(users, eq(users.id, comments.userId))
    .where(and(isNotNull(comments.hiddenAt), isNull(comments.deletedAt))).orderBy(desc(comments.hiddenAt)).limit(100);
}

export async function setCommentVote(db: Db, userId: string, id: string, on: boolean) {
  await atomically(db, async (tx) => {
    await spend(tx, userId, on ? "vote" : "undo");
    const [c] = await tx.select().from(comments).where(and(eq(comments.id, id), isNull(comments.deletedAt), isNull(comments.hiddenAt))).for("no key update");
    if (!c) throw new UserError("That comment is no longer there.", 404);
    if (c.userId === userId) throw new UserError("You cannot mark your own comment as helpful.", 403);
    if (on) await tx.insert(commentVotes).values({ userId, commentId: id }).onConflictDoNothing();
    else await tx.delete(commentVotes).where(and(eq(commentVotes.userId, userId), eq(commentVotes.commentId, id)));
    await recountCommentVotes(tx, [id]);
  });
}

export async function reportComment(db: Db, userId: string, id: string, reason: string) {
  await atomically(db, async (tx) => {
    await spend(tx, userId, "report");
    const [c] = await tx.select({ body: comments.body, quote: comments.quote }).from(comments).where(and(eq(comments.id, id), isNull(comments.deletedAt), isNull(comments.hiddenAt))).for("no key update");
    if (!c) throw new UserError("That comment is no longer there.", 404);
    await tx.insert(reports).values({ userId, commentId: id, reason: straight(reason).trim().slice(0, 500) || "No reason given", ...c }).onConflictDoNothing();
  });
}

/**
 * What is still waiting for a moderator, with the text as it was when it was reported. That text is here even if the writer has
 * deleted the comment since. Reports of unsafe advice come first, because a reader could act on it.
 */
export async function openReports(db: Db) {
  const kept = <T,>(col: SQL) => sql<T>`(array_agg(${col} order by ${reports.createdAt}))[1]`;
  return db.select({ commentId: comments.id, paperId: comments.paperId, body: kept<string>(sql`coalesce(${reports.body}, ${comments.body})`), quote: kept<string | null>(sql`${reports.quote}`), gone: sql<boolean>`${comments.deletedAt} is not null`, authorId: comments.userId, author: users.name, handle: users.handle, n: count(), reasons: sql<string[]>`array_agg(${reports.reason} order by ${reports.createdAt})` })
    .from(reports).innerJoin(comments, eq(comments.id, reports.commentId)).leftJoin(users, eq(users.id, comments.userId))
    .groupBy(comments.id, users.id).orderBy(desc(sql`bool_or(${reports.reason} like ${`${UNSAFE}%`})`), desc(count()), asc(sql`min(${reports.createdAt})`)).limit(100);
}

/** The papers a reader starred and the comments they marked as helpful. */
async function markedBy(tx: Lockable, id: string) {
  const starred = await tx.select({ id: stars.paperId }).from(stars).where(eq(stars.userId, id)), liked = await tx.select({ id: commentVotes.commentId }).from(commentVotes).where(eq(commentVotes.userId, id));
  return { starred: starred.map((r) => r.id), liked: liked.map((r) => r.id) };
}
type Marked = Awaited<ReturnType<typeof markedBy>>;
/** Papers first, then comments, as everywhere here. `wrote` are the reader's own comments, which change in the same step. */
async function lockMarked(tx: Lockable, { starred, liked }: Marked, wrote: { id: string; paperId: string }[] = []) {
  const on = [...new Set([...starred, ...wrote.map((c) => c.paperId)])], said = [...new Set([...liked, ...wrote.map((c) => c.id)])];
  if (on.length) await lockPapers(tx, on);
  if (said.length) await lockComments(tx, said);
}
async function recountMarked(tx: Tx, { starred, liked }: Marked) {
  if (starred.length) await recountStars(tx, starred);
  if (liked.length) await recountCommentVotes(tx, liked);
}

/** Stops an account from changing anything here, and takes its comments, stars and marks out of view. Reports about them are closed. */
export async function suspend(db: Db, id: string): Promise<void> {
  if (adminIds.has(id)) throw new UserError("Staff accounts cannot be suspended here. Take the id out of ADMIN_USER_IDS first.", 403);
  await atomically(db, async (tx) => {
    // Same order as addComment: the account first, then the papers. A comment being posted lands before this or is refused after it.
    const [who] = await tx.update(users).set({ suspendedAt: sql`coalesce(${users.suspendedAt}, now())` }).where(eq(users.id, id)).returning({ id: users.id });
    if (!who) throw new UserError("That account is no longer there.", 404);
    const wrote = await tx.select({ id: comments.id, paperId: comments.paperId }).from(comments).where(eq(comments.userId, id));
    // Its stars and marks stay in place and are no longer counted.
    const on = [...new Set(wrote.map((r) => r.paperId))], marked = await markedBy(tx, id);
    await lockMarked(tx, marked, wrote);
    await recountMarked(tx, marked);
    if (!wrote.length) return;
    await tx.update(comments).set({ hiddenAt: new Date() }).where(and(eq(comments.userId, id), isNull(comments.hiddenAt), isNull(comments.deletedAt)));
    await tx.delete(reports).where(inArray(reports.commentId, wrote.map((r) => r.id)));
    await recountComments(tx, on);
  });
}
/** Lets the account take part again, and counts its stars and marks. Its comments stay hidden until a moderator shows them one by one. */
export async function restore(db: Db, id: string): Promise<void> {
  await atomically(db, async (tx) => {
    if (!(await tx.update(users).set({ suspendedAt: null }).where(eq(users.id, id)).returning({ id: users.id })).length) throw new UserError("That account is no longer there.", 404);
    const marked = await markedBy(tx, id);
    await lockMarked(tx, marked);
    await recountMarked(tx, marked);
  });
}
export const suspendedAccounts = (db: Db) => db.select({ id: users.id, name: users.name, handle: users.handle, since: users.suspendedAt }).from(users).where(isNotNull(users.suspendedAt)).orderBy(desc(users.suspendedAt)).limit(100);

export async function dismissReports(db: Db, commentId: string) {
  await db.delete(reports).where(eq(reports.commentId, commentId));
}

export async function unreadCount(db: Db, userId: string) {
  return (await db.select({ n: count() }).from(notifications).innerJoin(papers, eq(papers.id, notifications.paperId)).leftJoin(comments, eq(comments.id, notifications.commentId))
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt), eq(papers.listed, true), inView)))[0].n;
}
/** A notice about a reply goes out of view with the reply, and comes back with it. */
const inView = or(isNull(notifications.commentId), isNull(comments.hiddenAt));

/** `why` names what the reader follows that a new paper belongs to. It is null for a reply, or when they no longer follow any of it. */
export async function inbox(db: Db, userId: string) {
  const why = sql<{ kind: FollowKind; id: string; name: string | null }[] | null>`case when ${notifications.kind} = 'paper' then (select json_agg(json_build_object('kind', f.kind, 'id', f.target_id, 'name', coalesce(a.name, i.name)) order by f.kind, a.name, i.name, f.target_id)
    from follows f left join authors a on f.kind = 'author' and a.id = f.target_id left join institutions i on f.kind = 'institution' and i.id = f.target_id where f.user_id = ${userId} and ${matches(sql`${papers}`)}) end`;
  return db.select({ why, id: notifications.id, kind: notifications.kind, createdAt: notifications.createdAt, readAt: notifications.readAt, paperId: papers.id, title: sql<string>`${papers.data}->>'title'`, commentId: comments.id, body: comments.body, actor: users.name })
    .from(notifications).innerJoin(papers, eq(papers.id, notifications.paperId)).leftJoin(comments, eq(comments.id, notifications.commentId)).leftJoin(users, eq(users.id, comments.userId))
    .where(and(eq(notifications.userId, userId), eq(papers.listed, true), inView)).orderBy(desc(notifications.createdAt)).limit(100);
}

/** All of them, or the one that was opened. */
export async function markRead(db: Db, userId: string, id?: string) {
  await atomically(db, async (tx) => {
    await spend(tx, userId, "undo");
    await tx.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), id ? eq(notifications.id, id) : undefined, isNull(notifications.readAt)));
  });
}

export async function publicProfile(db: Db, handle: string, viewerId?: string | null) {
  const [user] = await db.select().from(users).where(eq(users.handle, handle));
  // A suspended account has nothing to show, and its name may be the reason.
  if (!user || (user.suspendedAt && user.id !== viewerId && !adminIds.has(viewerId ?? ""))) return null;
  const list = await db.select({ id: comments.id, body: comments.body, votes: comments.voteCount, createdAt: comments.createdAt, paperId: papers.id, title: sql<string>`${papers.data}->>'title'` })
    .from(comments).innerJoin(papers, eq(papers.id, comments.paperId)).where(and(eq(comments.userId, user.id), isNull(comments.deletedAt), isNull(comments.hiddenAt), eq(papers.listed, true))).orderBy(desc(comments.createdAt)).limit(100);
  const staff = adminIds.has(user.id);
  return { user, comments: list, staff, namesake: !staff && namesake(user.name, await authorNames(db)) };
}

/**
 * Deletes the account's data here: stars, follows, highlights, notes, notifications, and the text of every comment. Most of it goes with the row in `users`.
 * Of a suspended account the code made from its email address stays, so that signing up again does not undo the suspension.
 */
export async function eraseUser(db: Db, userId: string, emailKey?: () => string) {
  await atomically(db, async (tx) => {
    // Same order as addComment: the account first, then the papers.
    const [me] = await tx.select({ suspendedAt: users.suspendedAt }).from(users).where(eq(users.id, userId)).for("update");
    if (me?.suspendedAt && emailKey) await tx.insert(suspendedEmails).values({ key: emailKey(), since: me.suspendedAt }).onConflictDoNothing();
    const marked = await markedBy(tx, userId), mine = await tx.select({ id: comments.id, paperId: comments.paperId }).from(comments).where(eq(comments.userId, userId));
    await lockMarked(tx, marked, mine);
    const wrote = await tx.update(comments).set({ body: "", quote: null, deletedAt: sql`coalesce(${comments.deletedAt}, now())` }).where(eq(comments.userId, userId)).returning({ id: comments.id, paperId: comments.paperId });
    if (wrote.length) await tx.delete(notifications).where(inArray(notifications.commentId, wrote.map((r) => r.id)));
    if (wrote.length) await tx.delete(reports).where(inArray(reports.commentId, wrote.map((r) => r.id)));
    await tx.delete(users).where(eq(users.id, userId));
    await recountMarked(tx, marked);
    if (wrote.length) await recountComments(tx, [...new Set(wrote.map((r) => r.paperId))]);
  });
}

/** Counts one question against today's limit. Returns how many are left, or null when none are. */
export async function takeChatTurn(db: Db, userId: string, limit: number): Promise<number | null> {
  const [row] = await db.insert(chatUsage).values({ userId, day: sql`current_date`, count: 1 })
    .onConflictDoUpdate({ target: [chatUsage.userId, chatUsage.day], set: { count: sql`${chatUsage.count} + 1` }, setWhere: sql`${chatUsage.count} < ${limit}` }).returning({ n: chatUsage.count });
  return row ? limit - row.n : null;
}
