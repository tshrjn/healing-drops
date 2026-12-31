import { and, asc, desc, eq, inArray, isNull, max, sql } from "drizzle-orm";
import { atomically, type Db } from "../db";
import { highlights, papers } from "../db/schema";
import { isQuoted, type Anchor } from "./quotes";
import { NO_PAPER, quoteFrom, spend, UserError } from "./social";
import { straight } from "./text";
import { withheld } from "./store";
import type { Paper } from "./types";

/** A reader's own highlights and notes. Every function here takes the reader's id and touches only their rows. */
export type Note = {
  id: string; paperId: string; /** Null for a note on the whole paper. */ anchor: Exclude<Anchor, "figure"> | null; quote: string | null; page: number | null; nth: number; note: string; createdAt: string;
  /** False once the text on the page has changed and no longer holds these words. Null for a PDF, whose words are not held here. */ current: boolean | null;
};
const MAX_NOTE = 5000, MAX_QUOTE = 3000;

const noteText = (raw: string | null | undefined) => {
  const note = straight(raw ?? "").trim();
  if (note.length > MAX_NOTE) throw new UserError("Notes can be up to 5,000 characters.");
  return note;
};

/** Returns the id. Highlighting the same place again gives back the highlight that is there. */
export async function addNote(db: Db, userId: string, input: { paperId: string; note?: string | null; anchor?: Note["anchor"]; quote?: string | null; page?: number | null; nth?: number | null }): Promise<string> {
  const note = noteText(input.note), wanted = input.quote?.trim() ?? "";
  if (!wanted && !note) throw new UserError("Write something first.");
  if (wanted.length > MAX_QUOTE) throw new UserError("That passage is too long to highlight in one go. Select a shorter one.");
  const [paper] = await db.select({ data: papers.data }).from(papers).where(and(eq(papers.id, input.paperId), eq(papers.listed, true)));
  if (!paper) throw new UserError(NO_PAPER, 404);
  const { quote, page, anchor } = quoteFrom(paper.data, input, MAX_QUOTE), nth = quote ? input.nth ?? 0 : 0;
  if (wanted && !quote) throw new UserError("Those words are not on the page any more. Reload it and select them again.");
  return atomically(db, async (tx) => {
    await spend(tx, userId, "note"); // It also makes two requests of one reader wait for each other.
    if (quote) {
      const same = and(eq(highlights.userId, userId), eq(highlights.paperId, input.paperId), eq(highlights.anchor, anchor as "abstract"), eq(highlights.quote, quote), eq(highlights.nth, nth), page === null ? isNull(highlights.page) : eq(highlights.page, page));
      const [there] = await tx.select({ id: highlights.id, note: highlights.note }).from(highlights).where(same).limit(1);
      if (there) {
        if (note && !there.note) await tx.update(highlights).set({ note, editedAt: new Date() }).where(eq(highlights.id, there.id));
        if (!note || !there.note) return there.id;
      }
    }
    const [made] = await tx.insert(highlights).values({ userId, paperId: input.paperId, anchor: anchor as Note["anchor"], quote, page, nth, note }).returning({ id: highlights.id });
    return made.id;
  });
}

const GONE = "That note is no longer there.";
const own = (userId: string, id: string) => and(eq(highlights.id, id), eq(highlights.userId, userId));

/** Emptying the note of a highlight leaves the highlight. */
export async function editNote(db: Db, userId: string, id: string, raw: string) {
  const note = noteText(raw);
  await atomically(db, async (tx) => {
    await spend(tx, userId, "note"); // It is given back when the edit is refused.
    const [row] = await tx.select({ quote: highlights.quote }).from(highlights).where(own(userId, id));
    if (!row) throw new UserError(GONE, 404);
    if (!note && !row.quote) throw new UserError("Write something first, or delete the note.");
    await tx.update(highlights).set({ note, editedAt: new Date() }).where(own(userId, id));
  });
}

/** Never counted or refused, like deleting a comment or the account: there is no more to delete than was written. */
export async function deleteNote(db: Db, userId: string, id: string) {
  if (!(await db.delete(highlights).where(own(userId, id)).returning({ id: highlights.id })).length) throw new UserError(GONE, 404);
}

const shown = (r: typeof highlights.$inferSelect, paper: Paper): Note => ({
  id: r.id, paperId: r.paperId, anchor: r.anchor, quote: r.quote, page: r.page, nth: r.nth, note: r.note, createdAt: r.createdAt.toISOString(),
  current: r.anchor && r.anchor !== "pdf" && r.quote ? isQuoted(withheld(paper), r.anchor, r.quote) : null,
});

/** This reader's highlights and notes on one paper, oldest first. */
export async function notesOn(db: Db, userId: string, paper: Paper): Promise<Note[]> {
  const rows = await db.select().from(highlights).where(and(eq(highlights.userId, userId), eq(highlights.paperId, paper.id))).orderBy(asc(highlights.createdAt), asc(highlights.id)).limit(500);
  return rows.map((r) => shown(r, paper));
}

export type NotedPaper = { id: string; title: string; journal: string; year: string; isRetracted: boolean; /** False when the paper has left the catalogue. The reader still gets their own words. */ listed: boolean; notes: Note[] };

/** The papers a reader has marked or written on, the latest first. */
export async function notedPapers(db: Db, userId: string, page: number, size: number): Promise<{ items: NotedPaper[]; total: number }> {
  const mine = eq(highlights.userId, userId), last = max(highlights.createdAt);
  const [order, [{ n }]] = await Promise.all([
    db.select({ id: highlights.paperId }).from(highlights).where(mine).groupBy(highlights.paperId).orderBy(desc(last), asc(highlights.paperId)).limit(size).offset((page - 1) * size),
    db.select({ n: sql<number>`count(distinct ${highlights.paperId})::int` }).from(highlights).where(mine),
  ]);
  const ids = order.map((r) => r.id);
  if (!ids.length) return { items: [], total: n };
  const [data, rows] = await Promise.all([
    db.select({ data: papers.data, listed: papers.listed }).from(papers).where(inArray(papers.id, ids)),
    db.select().from(highlights).where(and(mine, inArray(highlights.paperId, ids))).orderBy(asc(highlights.createdAt), asc(highlights.id)),
  ]);
  const of = new Map(data.map((d) => [d.data.id, d]));
  return { total: n, items: ids.flatMap((id) => {
    const d = of.get(id);
    return d ? [{ id, title: d.data.title, journal: d.data.journal, year: d.data.publishedAt.slice(0, 4), isRetracted: d.data.isRetracted, listed: d.listed, notes: rows.filter((r) => r.paperId === id).map((r) => shown(r, d.data)) }] : [];
  }) };
}

