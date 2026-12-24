import { and, asc, count, desc, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type { Db } from "../db";
import { chatUsage, comments, commentVotes, follows, notifications, papers, reports, stars, users } from "../db/schema";
import type { Follows } from "./catalog/types";
import { slug } from "./text";

/** A message that is safe to show to the reader as it is, with the HTTP status that fits it. */
export class UserError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export type FollowKind = keyof Follows;
export const EDIT_MINUTES = 15;
const PER_MINUTE = 5;

type Tx = Pick<Db, "update">;
// The counts are recomputed from the rows, but under READ COMMITTED a statement only sees what was committed when it began.
// Two people starring at once would each count without the other, so every change first locks the row that holds the count
// (in id order, so two transactions never wait on each other) and the recount then runs after the other one has committed.
type Lockable = Pick<Db, "select">;
const lockPapers = (tx: Lockable, ids: string[]) => tx.select({ id: papers.id }).from(papers).where(inArray(papers.id, ids)).orderBy(asc(papers.id)).for("no key update");
const lockComments = (tx: Lockable, ids: string[]) => tx.select({ id: comments.id }).from(comments).where(inArray(comments.id, ids)).orderBy(asc(comments.id)).for("no key update");
const recountStars = (tx: Tx, ids: string[]) => tx.update(papers).set({ starCount: sql`(select count(*) from stars s where s.paper_id = ${papers}.id)` }).where(inArray(papers.id, ids));
const recountComments = (tx: Tx, ids: string[]) => tx.update(papers).set({ commentCount: sql`(select count(*) from comments c where c.paper_id = ${papers}.id and c.deleted_at is null and c.hidden_at is null)` }).where(inArray(papers.id, ids));
const recountCommentVotes = (tx: Tx, ids: string[]) => tx.update(comments).set({ voteCount: sql`(select count(*) from comment_votes v where v.comment_id = ${comments}.id)` }).where(inArray(comments.id, ids));

async function paperExists(db: Pick<Db, "select">, id: string) {
  if (!(await db.select({ id: papers.id }).from(papers).where(eq(papers.id, id))).length) throw new UserError("That paper is not in the catalogue.", 404);
}

/** Finds the account, or creates it on first sign-in. Handles never contain an email address. */
export async function ensureUser(db: Db, id: string, profile: () => Promise<{ name: string | null; imageUrl: string | null }>) {
  const [found] = await db.select().from(users).where(eq(users.id, id));
  if (found) return found;
  const { name: raw, imageUrl } = await profile();
  const name = raw && !raw.includes("@") ? raw.trim().slice(0, 80) || "Reader" : "Reader";
  const base = slug(name).slice(0, 30) || "reader";
  for (let i = 0; i < 5; i++) {
    const handle = i === 0 && base !== "reader" ? base : `${base}-${Math.random().toString(36).slice(2, 7)}`;
    await db.insert(users).values({ id, handle, name, imageUrl }).onConflictDoNothing();
    const [made] = await db.select().from(users).where(eq(users.id, id));
    if (made) return made;
  }
  throw new Error("could not create a unique handle");
}

export async function setStar(db: Db, userId: string, paperId: string, on: boolean) {
  await paperExists(db, paperId);
  await db.transaction(async (tx) => {
    await lockPapers(tx, [paperId]);
    if (on) await tx.insert(stars).values({ userId, paperId }).onConflictDoNothing();
    else await tx.delete(stars).where(and(eq(stars.userId, userId), eq(stars.paperId, paperId)));
    await recountStars(tx, [paperId]);
  });
}

export async function setFollow(db: Db, userId: string, kind: FollowKind, targetId: string, on: boolean) {
  if (on) await db.insert(follows).values({ userId, kind, targetId }).onConflictDoNothing();
  else await db.delete(follows).where(and(eq(follows.userId, userId), eq(follows.kind, kind), eq(follows.targetId, targetId)));
}

export async function followsOf(db: Db, userId: string): Promise<Follows> {
  const out: Follows = { author: [], institution: [], topic: [] };
  for (const r of await db.select().from(follows).where(eq(follows.userId, userId)).orderBy(desc(follows.createdAt))) out[r.kind].push(r.targetId);
  return out;
}

export async function followerCount(db: Db, kind: FollowKind, targetId: string) {
  return (await db.select({ n: count() }).from(follows).where(and(eq(follows.kind, kind), eq(follows.targetId, targetId))))[0].n;
}

/** Which of these papers the reader has starred. */
export async function starredAmong(db: Db, userId: string, ids: string[]) {
  if (!ids.length) return new Set<string>();
  return new Set((await db.select({ id: stars.paperId }).from(stars).where(and(eq(stars.userId, userId), inArray(stars.paperId, ids)))).map((r) => r.id));
}

export async function library(db: Db, userId: string, page: number, size: number) {
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: stars.paperId }).from(stars).where(eq(stars.userId, userId)).orderBy(desc(stars.createdAt), asc(stars.paperId)).limit(size).offset((page - 1) * size),
    db.select({ n: count() }).from(stars).where(eq(stars.userId, userId)),
  ]);
  return { ids: rows.map((r) => r.id), total: n };
}

export type Anchor = "abstract" | "summary" | "figure" | "pdf";
export type ThreadComment = {
  id: string; parentId: string | null; body: string; anchor: Anchor | null; quote: string | null; page: number | null; votes: number; createdAt: string; editedAt: string | null;
  removed: "deleted" | "hidden" | null; author: { name: string; handle: string; imageUrl: string | null } | null; mine: boolean; voted: boolean;
};

export async function thread(db: Db, paperId: string, viewerId: string | null): Promise<ThreadComment[]> {
  const rows = await db.select({ c: comments, u: users }).from(comments).leftJoin(users, eq(users.id, comments.userId)).where(eq(comments.paperId, paperId)).orderBy(asc(comments.createdAt));
  const mine = viewerId && rows.length
    ? new Set((await db.select({ id: commentVotes.commentId }).from(commentVotes).where(and(eq(commentVotes.userId, viewerId), inArray(commentVotes.commentId, rows.map((r) => r.c.id))))).map((r) => r.id))
    : new Set<string>();
  const removed = (c: typeof comments.$inferSelect) => (c.deletedAt ? "deleted" : c.hiddenAt ? "hidden" : null);
  // A removed comment is kept only while something still replies to it.
  const needed = new Set<string>();
  const parent = new Map(rows.map((r) => [r.c.id, r.c.parentId]));
  for (const r of rows) if (!removed(r.c)) for (let id: string | null | undefined = r.c.id; id && !needed.has(id); id = parent.get(id)) needed.add(id);
  return rows.filter((r) => needed.has(r.c.id)).map(({ c, u }) => ({
    id: c.id, parentId: c.parentId, ...(removed(c) ? { body: "", anchor: null, quote: null, page: null } : { body: c.body, anchor: c.anchor, quote: c.quote, page: c.page }), votes: c.voteCount,
    createdAt: c.createdAt.toISOString(), editedAt: c.editedAt?.toISOString() ?? null, removed: removed(c),
    author: u && !removed(c) ? { name: u.name, handle: u.handle, imageUrl: u.imageUrl } : null,
    mine: !!viewerId && c.userId === viewerId, voted: mine.has(c.id),
  }));
}

export async function addComment(db: Db, userId: string, input: { paperId: string; parentId?: string | null; body: string; anchor?: Anchor | null; quote?: string | null; page?: number | null }) {
  const body = input.body.trim();
  if (!body) throw new UserError("Write something first.");
  if (body.length > 5000) throw new UserError("Comments can be up to 5,000 characters.");
  await paperExists(db, input.paperId);
  return db.transaction(async (tx) => {
    // Locking the writer's row makes the limit hold when several requests arrive at once.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    const [{ n }] = await tx.select({ n: count() }).from(comments).where(and(eq(comments.userId, userId), gt(comments.createdAt, sql`now() - interval '1 minute'`)));
    if (n >= PER_MINUTE) throw new UserError("You are commenting quickly. Wait a minute, then try again.", 429);
    let parent: typeof comments.$inferSelect | undefined;
    if (input.parentId) {
      [parent] = await tx.select().from(comments).where(eq(comments.id, input.parentId));
      if (!parent || parent.paperId !== input.paperId || parent.deletedAt || parent.hiddenAt) throw new UserError("The comment you are replying to is no longer there.", 404);
    }
    await lockPapers(tx, [input.paperId]);
    const [made] = await tx.insert(comments).values({ paperId: input.paperId, userId, parentId: parent?.id ?? null, body, anchor: input.anchor ?? null, quote: input.quote?.trim().slice(0, 600) || null, page: input.page ?? null }).returning({ id: comments.id });
    await recountComments(tx, [input.paperId]);
    if (parent?.userId && parent.userId !== userId) await tx.insert(notifications).values({ userId: parent.userId, kind: "reply", paperId: input.paperId, commentId: made.id });
    return made.id;
  });
}

export async function editComment(db: Db, userId: string, id: string, body: string) {
  const text = body.trim();
  if (!text || text.length > 5000) throw new UserError("Comments need between 1 and 5,000 characters.");
  const done = await db.update(comments).set({ body: text, editedAt: new Date() })
    .where(and(eq(comments.id, id), eq(comments.userId, userId), isNull(comments.deletedAt), isNull(comments.hiddenAt), gt(comments.createdAt, sql`now() - make_interval(mins => ${EDIT_MINUTES}::int)`))).returning({ id: comments.id });
  if (!done.length) await refuse(db, userId, id, `Comments can be edited for ${EDIT_MINUTES} minutes after posting.`);
}

/** Explains why a write matched nothing: the comment is gone, or it is someone else's. */
async function refuse(db: Pick<Db, "select">, userId: string, id: string, otherwise: string): Promise<never> {
  const [c] = await db.select({ userId: comments.userId, deletedAt: comments.deletedAt }).from(comments).where(eq(comments.id, id));
  if (!c || c.deletedAt) throw new UserError("That comment is no longer there.", 404);
  throw c.userId === userId ? new UserError(otherwise, 403) : new UserError("Only the person who wrote a comment can change it.", 403);
}

/** Removes the text for good, not just from view. */
export async function deleteComment(db: Db, userId: string, id: string) {
  await db.transaction(async (tx) => {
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
  await db.transaction(async (tx) => {
    const [target] = await tx.select({ paperId: comments.paperId }).from(comments).where(eq(comments.id, id));
    if (target) await lockPapers(tx, [target.paperId]);
    const [c] = await tx.update(comments).set({ hiddenAt: hidden ? new Date() : null }).where(and(eq(comments.id, id), isNull(comments.deletedAt))).returning({ paperId: comments.paperId });
    if (!c) throw new UserError("That comment is no longer there.", 404);
    await tx.delete(reports).where(eq(reports.commentId, id));
    await recountComments(tx, [c.paperId]);
  });
}

export async function hiddenComments(db: Db) {
  return db.select({ id: comments.id, paperId: comments.paperId, body: comments.body, author: users.name }).from(comments).leftJoin(users, eq(users.id, comments.userId))
    .where(and(isNotNull(comments.hiddenAt), isNull(comments.deletedAt))).orderBy(desc(comments.hiddenAt)).limit(100);
}

export async function setCommentVote(db: Db, userId: string, id: string, on: boolean) {
  await db.transaction(async (tx) => {
    const [c] = await tx.select().from(comments).where(and(eq(comments.id, id), isNull(comments.deletedAt), isNull(comments.hiddenAt))).for("no key update");
    if (!c) throw new UserError("That comment is no longer there.", 404);
    if (c.userId === userId) throw new UserError("You cannot mark your own comment as helpful.", 403);
    if (on) await tx.insert(commentVotes).values({ userId, commentId: id }).onConflictDoNothing();
    else await tx.delete(commentVotes).where(and(eq(commentVotes.userId, userId), eq(commentVotes.commentId, id)));
    await recountCommentVotes(tx, [id]);
  });
}

export async function reportComment(db: Db, userId: string, id: string, reason: string) {
  const [c] = await db.select({ id: comments.id }).from(comments).where(and(eq(comments.id, id), isNull(comments.deletedAt), isNull(comments.hiddenAt)));
  if (!c) throw new UserError("That comment is no longer there.", 404);
  await db.insert(reports).values({ userId, commentId: id, reason: reason.trim().slice(0, 500) || "No reason given" }).onConflictDoNothing();
}

export async function openReports(db: Db) {
  return db.select({ commentId: comments.id, paperId: comments.paperId, body: comments.body, author: users.name, n: count(), reasons: sql<string[]>`array_agg(${reports.reason})` })
    .from(reports).innerJoin(comments, eq(comments.id, reports.commentId)).leftJoin(users, eq(users.id, comments.userId))
    .where(and(isNull(comments.deletedAt), isNull(comments.hiddenAt))).groupBy(comments.id, users.name).orderBy(desc(count())).limit(100);
}

export async function dismissReports(db: Db, commentId: string) {
  await db.delete(reports).where(eq(reports.commentId, commentId));
}

export async function unreadCount(db: Db, userId: string) {
  return (await db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt))))[0].n;
}

export async function inbox(db: Db, userId: string) {
  return db.select({ id: notifications.id, kind: notifications.kind, createdAt: notifications.createdAt, readAt: notifications.readAt, paperId: papers.id, title: sql<string>`${papers.data}->>'title'`, commentId: comments.id, body: sql<string | null>`case when ${comments.hiddenAt} is null then ${comments.body} end`, actor: users.name })
    .from(notifications).innerJoin(papers, eq(papers.id, notifications.paperId)).leftJoin(comments, eq(comments.id, notifications.commentId)).leftJoin(users, eq(users.id, comments.userId))
    .where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(100);
}

export async function markAllRead(db: Db, userId: string) {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

export async function publicProfile(db: Db, handle: string) {
  const [user] = await db.select().from(users).where(eq(users.handle, handle));
  if (!user) return null;
  const list = await db.select({ id: comments.id, body: comments.body, votes: comments.voteCount, createdAt: comments.createdAt, paperId: papers.id, title: sql<string>`${papers.data}->>'title'` })
    .from(comments).innerJoin(papers, eq(papers.id, comments.paperId)).where(and(eq(comments.userId, user.id), isNull(comments.deletedAt), isNull(comments.hiddenAt))).orderBy(desc(comments.createdAt)).limit(100);
  return { user, comments: list };
}

/** Deletes the account's data here: stars, follows, notifications, and the text of every comment. */
export async function eraseUser(db: Db, userId: string) {
  await db.transaction(async (tx) => {
    // Same order as addComment: the account first, then the papers.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    const starred = (await tx.select({ id: stars.paperId }).from(stars).where(eq(stars.userId, userId))).map((r) => r.id);
    const liked = (await tx.select({ id: commentVotes.commentId }).from(commentVotes).where(eq(commentVotes.userId, userId))).map((r) => r.id);
    const mine = await tx.select({ paperId: comments.paperId }).from(comments).where(eq(comments.userId, userId));
    await lockPapers(tx, [...new Set([...starred, ...mine.map((r) => r.paperId)])]);
    if (liked.length) await lockComments(tx, liked);
    const wrote = await tx.update(comments).set({ body: "", quote: null, deletedAt: sql`coalesce(${comments.deletedAt}, now())` }).where(eq(comments.userId, userId)).returning({ id: comments.id, paperId: comments.paperId });
    if (wrote.length) await tx.delete(notifications).where(inArray(notifications.commentId, wrote.map((r) => r.id)));
    await tx.delete(users).where(eq(users.id, userId));
    if (starred.length) await recountStars(tx, starred);
    if (liked.length) await recountCommentVotes(tx, liked);
    if (wrote.length) await recountComments(tx, [...new Set(wrote.map((r) => r.paperId))]);
  });
}

/** Counts one question against today's limit. Returns how many are left, or null when none are. */
export async function takeChatTurn(db: Db, userId: string, limit: number): Promise<number | null> {
  const [row] = await db.insert(chatUsage).values({ userId, day: sql`current_date`, count: 1 })
    .onConflictDoUpdate({ target: [chatUsage.userId, chatUsage.day], set: { count: sql`${chatUsage.count} + 1` }, setWhere: sql`${chatUsage.count} < ${limit}` }).returning({ n: chatUsage.count });
  return row ? limit - row.n : null;
}
