import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { connect } from "../src/db";
import { postgresCatalog } from "../src/lib/catalog/postgres";
import { loadCatalogue } from "../src/lib/load";
import { adminIds } from "../src/lib/env";
import { forgetNames } from "../src/lib/namesakes";
import * as n from "../src/lib/notes";
import * as s from "../src/lib/social";
import { UNSAFE } from "../src/lib/reports";
import { fixturePapers } from "./fixtures/papers";

const base = process.env.TEST_DATABASE_URL;
if (base && !/test/.test(new URL(base).pathname)) throw new Error("TEST_DATABASE_URL must name a test database. It is wiped.");

describe.skipIf(!base)("community (postgres)", () => {
  // Its own database, so it can run beside the catalogue tests.
  const url = new URL(base ?? "postgres://x/x");
  const name = `${url.pathname.slice(1)}_social`;
  url.pathname = `/${name}`;
  const db = connect(url.toString());
  const cat = postgresCatalog(db);
  const counts = async (id: string) => (await s.activityOf(db, null, [id])).get(id)!;
  const starsOf = async (id: string) => (await counts(id)).stars, commentsOn = async (id: string) => (await counts(id)).comments;
  const user = (id: string, name: string | null = id) => s.ensureUser(db, id, async () => ({ name, imageUrl: null })).then((u) => u!);

  beforeAll(async () => {
    const admin = connect(base!);
    await admin.execute(sql`drop database if exists ${sql.identifier(name)}`);
    await admin.execute(sql`create database ${sql.identifier(name)}`);
    await migrate(db, { migrationsFolder: "drizzle" });
    await loadCatalogue(db, fixturePapers.slice(1));
    for (const u of ["ana", "bo", "cy"]) await user(u);
  });

  it("creates each account once, with a unique handle and no email", async () => {
    const [a, b] = await Promise.all([user("x1", "Same Name"), user("x2", "Same Name")]);
    expect(a.handle).not.toBe(b.handle);
    expect((await user("x3", "someone@example.org")).name).toBe("Reader");
    const same = await Promise.all([user("x4", "Once"), user("x4", "Once")]);
    expect(same[0].handle).toBe(same[1].handle);
  });

  it("never lets a name pass for the site or its doctor, whatever the sign-in service says", async () => {
    const fake = await user("x5", "Dr Sheet\u0430l Jain");
    expect([fake.name, /^reader-/.test(fake.handle)]).toEqual(["Reader", true]);
    expect((await user("x6", "Ana\u202e <b>")).name).toBe("Ana b");
    for (const n of ["Sheetal Jain", "Moderator", "a@b.example", " "]) await expect(s.rename(db, "x5", n), n).rejects.toThrow(s.UserError);
    const handle = await s.rename(db, "x5", "Dana  Muster");
    expect([handle, (await s.publicProfile(db, handle))!.user.name]).toEqual(["dana-muster", "Dana Muster"]);
    expect(await s.rename(db, "x5", "Dana Other")).toBe("dana-muster"); // a chosen address stays
    expect(await s.rename(db, "x6", "Dana Muster")).toBe("ana-b");
    const reader = await user("x7", "Admin");
    expect(await s.rename(db, "x7", "Dana Muster")).toMatch(/^dana-muster-/);
    expect(reader.name).toBe("Reader");
    for (const n of ["A a", "B b", "C c"]) await s.rename(db, "x5", n);
    await expect(s.rename(db, "x5", "D d")).rejects.toThrow(/5 times today/);
  });
  it("marks as staff only the accounts named in the settings", async () => {
    adminIds.add("x8");
    const own = await user("x8", "Dr Sheetal Jain");
    expect(own.name).toBe("Dr Sheetal Jain");
    await s.addComment(db, "x8", { paperId: "9003", body: "From the clinic" });
    await s.addComment(db, "x6", { paperId: "9003", body: "From a reader" });
    expect((await s.thread(db, "9003", null)).items.map((c) => [c.body, c.author!.staff])).toEqual([["From the clinic", true], ["From a reader", false]]);
    expect([(await s.publicProfile(db, own.handle))!.staff, (await s.publicProfile(db, "ana-b"))!.staff]).toEqual([true, false]);
    adminIds.delete("x8");
    for (const id of ["x6", "x8"]) await s.eraseUser(db, id);
  });
  it("counts one star per person and lists it in their library", async () => {
    for (const id of ["9002", "9002", "9003"]) await s.setStar(db, "ana", id, true);
    await s.setStar(db, "bo", "9002", true);
    expect(await starsOf("9002")).toBe(2);
    expect((await cat.list({ sort: "starred" })).total).toBe(0); // accounts made today do not count yet
    await db.execute(sql`update users set created_at = now() - interval '2 days'`);
    expect((await cat.list({ sort: "starred" })).items.map((p) => p.id)).toEqual(["9002", "9003"]);
    await db.execute(sql`update users set created_at = now()`);
    expect(await s.library(db, "ana", 1, 10)).toEqual({ ids: ["9003", "9002"], total: 2, all: 2 });
    expect(Object.fromEntries(await s.activityOf(db, "bo", ["9002", "9003"]))).toEqual({ 9002: { stars: 2, comments: 0, starred: true }, 9003: { stars: 1, comments: 0, starred: false } });
    await s.setStar(db, "bo", "9002", false);
    expect(await starsOf("9002")).toBe(1);
    await expect(s.setStar(db, "ana", "nope", true)).rejects.toThrow(s.UserError);
  });
  it("searches and sorts what a reader starred, and only that", async () => {
    await user("lib"); await db.execute(sql`insert into stars (user_id, paper_id, created_at) select 'lib', id, now() - (row_number() over (order by id)) * interval '1 minute' from papers where id in ('9002', '9003', '9004', '9005')`);
    const ids = async (o?: Parameters<typeof s.library>[4]) => (await s.library(db, "lib", 1, 10, o)).ids;
    expect(await ids()).toEqual(["9002", "9003", "9004", "9005"]);
    expect(await ids({ sort: "new" })).toEqual(["9002", "9003", "9005", "9004"]);
    expect(await ids({ sort: "cited" })).toEqual(["9004", "9002", "9003", "9005"]); // the retracted one last
    const byTitle = await ids({ sort: "title" }); // the two on eczema stand as the language of the database puts them
    expect([byTitle[0], byTitle.slice(1, 3).sort(), byTitle[3]]).toEqual(["9002", ["9003", "9004"], "9005"]);
    expect(await s.library(db, "lib", 1, 10, { q: "eczema" })).toEqual({ ids: ["9003", "9004"], total: 2, all: 4 });
    expect(await s.library(db, "lib", 2, 1, { q: "eczema", sort: "new" })).toEqual({ ids: ["9004"], total: 2, all: 4 });
    expect(await s.library(db, "lib", 1, 10, { q: "stability" })).toEqual({ ids: [], total: 0, all: 4 }); // 9006 fits, but has no star
    expect(await ids({ q: "  " })).toHaveLength(4);
    await s.eraseUser(db, "lib");
  });
  it("gives a retracted paper no new stars, keeps the ones it had, and lists it nowhere for them", async () => {
    await expect(s.setStar(db, "ana", "9005", true)).rejects.toMatchObject({ status: 409 });
    await db.execute(sql`insert into stars (user_id, paper_id) values ('ana', '9005')`);
    await db.execute(sql`update papers set star_count = 1 where id = '9005'`);
    expect((await cat.list({ sort: "starred" })).items.map((p) => p.id)).not.toContain("9005");
    expect((await s.library(db, "ana", 1, 10)).ids).toContain("9005");
    await s.setStar(db, "ana", "9005", false);
    expect(await starsOf("9005")).toBe(0);
  });
  it("gives no new stars to another report of a retracted trial, and still takes one back", async () => {
    await db.execute(sql`update papers set card = jsonb_set(card, '{retractedTrial}', '{"number":null,"report":"9005"}') where id = '9004'`);
    await expect(s.setStar(db, "ana", "9004", true)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Another report of this trial was retracted") });
    await db.execute(sql`insert into stars (user_id, paper_id) values ('ana', '9004')`);
    await db.execute(sql`update papers set star_count = 1 where id = '9004'`);
    await s.setStar(db, "ana", "9004", false);
    expect(await starsOf("9004")).toBe(0);
    await db.execute(sql`update papers set card = card - 'retractedTrial' where id = '9004'`);
  });

  it("keeps counts exact when many people act at once", async () => {
    const crowd = Array.from({ length: 12 }, (_, i) => `crowd${i}`);
    for (const u of crowd) await user(u);
    for (let round = 0; round < 3; round++) {
      await Promise.all(crowd.map((u) => s.setStar(db, u, "9006", true)));
      expect(await starsOf("9006")).toBe(crowd.length);
      await Promise.all(crowd.map((u) => s.setStar(db, u, "9006", false)));
      expect(await starsOf("9006")).toBe(0);
    }
    const ids = await Promise.all(crowd.map((u) => s.addComment(db, u, { paperId: "9005", body: u })));
    expect(await commentsOn("9005")).toBe(crowd.length);
    await Promise.all(crowd.slice(1).map((u) => s.setCommentVote(db, u, ids[0], true)));
    expect((await s.thread(db, "9005", null)).items.find((c) => c.id === ids[0])!.votes).toBe(crowd.length - 1);
    await Promise.all(ids.map((id) => s.hideComment(db, id, true)));
    expect(await commentsOn("9005")).toBe(0);
    await Promise.all(ids.map((id) => s.hideComment(db, id, false)));
    expect(await commentsOn("9005")).toBe(crowd.length);
    await Promise.all(ids.map((id, i) => s.deleteComment(db, crowd[i], id)));
    expect(await commentsOn("9005")).toBe(0);
    for (const u of crowd) await s.eraseUser(db, u);
  });

  it("ranks trending by distinct recent readers", async () => {
    expect((await cat.list({ sort: "trending" })).total).toBe(0); // every account here is minutes old
    await db.execute(sql`update users set created_at = now() - interval '2 days'`);
    await db.execute(sql`update stars set created_at = now() - interval '40 days' where paper_id = '9003'`);
    expect((await cat.list({ sort: "trending" })).items.map((p) => p.id)).toEqual(["9002"]);
    for (const b of ["a", "b", "c"]) await s.addComment(db, "cy", { paperId: "9005", body: b }); // one reader, three times
    await s.setStar(db, "bo", "9004", true);
    await s.setStar(db, "cy", "9004", true);
    expect((await cat.list({ sort: "trending" })).items[0].id).toBe("9004");
    for (const u of ["new1", "new2", "new3"]) { await user(u); await s.setStar(db, u, "9002", true); }
    expect((await cat.list({ sort: "trending" })).items[0].id).toBe("9004"); // new accounts do not count for a day
    const starred = async () => (await cat.list({ sort: "starred" })).items.map((p) => p.id);
    expect(await starsOf("9002")).toBeGreaterThan(await starsOf("9004"));
    expect((await starred())[0]).toBe("9004"); // nor for the most starred
    await s.setStar(db, "new1", "9006", true);
    expect(await starred()).not.toContain("9006");
    await db.execute(sql`update users set suspended_at = now() where id in ('bo', 'cy')`);
    expect(await starred()).not.toContain("9004"); // and a suspended one stops counting
    await db.execute(sql`update users set suspended_at = null`);
    for (const u of ["new1", "new2", "new3"]) await s.eraseUser(db, u);
    await db.execute(sql`delete from comments`);
    await db.execute(sql`update papers set comment_count = 0`);
  });

  it("orders the most discussed papers by how many readers wrote, and shows the newest discussions", async () => {
    const order = async () => (await cat.list({ sort: "discussed" })).items.map((p) => p.id), recent = async () => (await s.recentDiscussions(db, 9)).map((d) => [d.id, d.comments]);
    const say = async (who: string, paperId: string) => { const id = await s.addComment(db, who, { paperId, body: `By ${who}` }); await db.execute(sql`update comments set created_at = clock_timestamp() where id = ${id}`); return id; };
    expect([await order(), await recent()]).toEqual([[], []]);
    for (let i = 0; i < 3; i++) await say("cy", "9003");
    const gone = await say("ana", "9004"), hidden = await say("bo", "9004"), last = await say("ana", "9006"); await say("cy", "9004");
    expect(await order()).toEqual(["9004", "9003", "9006"]); // three readers come before one who wrote three times
    expect(await recent()).toEqual([["9004", 3], ["9006", 1], ["9003", 3]]);
    await user("new"); await say("new", "9002"); await say("new", "9006"); // an account of today brings nothing up
    expect([await order(), (await recent()).map(([id]) => id)]).toEqual([["9004", "9003", "9006"], ["9004", "9006", "9003"]]);
    await say("ana", "9005"); expect(await order()).not.toContain("9005"); // retracted: it keeps its discussion and is not popular
    await s.deleteComment(db, "ana", gone); await db.execute(sql`update comments set hidden_at = now() where id = ${hidden}`);
    expect((await order())[0]).toBe("9003"); // one reader each now, and more comments here
    await s.deleteComment(db, "ana", last); expect(await order()).not.toContain("9006");
    await db.execute(sql`update users set suspended_at = now() where id = 'cy'`); expect(await order()).toEqual([]);
    await db.execute(sql`update users set suspended_at = null`); await s.eraseUser(db, "new"); await db.execute(sql`delete from comments`); await db.execute(sql`update papers set comment_count = 0`);
  });
  it("stops one account from flooding the site", async () => {
    await user("busy");
    const used = (action: string, n: number) => db.execute(sql`insert into action_usage values ('busy', ${action}, current_date, ${n}) on conflict (user_id, action, day) do update set count = ${n}`);
    await used("star", s.DAILY.star - 1);
    const tries = await Promise.allSettled(["9002", "9003", "9004", "9006"].map((id) => s.setStar(db, "busy", id, true)));
    expect(tries.filter((t) => t.status === "fulfilled").length).toBe(1);
    expect((tries.find((t) => t.status === "rejected") as PromiseRejectedResult).reason).toMatchObject({ status: 429 });
    for (const id of ["9002", "9003", "9004", "9006"]) await s.setStar(db, "busy", id, false); // taking back has a limit of its own
    await used("follow", s.DAILY.follow);
    await expect(s.setFollow(db, "busy", "topic", "skin", true)).rejects.toMatchObject({ status: 429 });
    await s.setFollow(db, "busy", "topic", "skin", false);
    await used("comment", s.DAILY.comment);
    await expect(s.addComment(db, "busy", { paperId: "9004", body: "one more" })).rejects.toMatchObject({ status: 429 });
    const id = await s.addComment(db, "ana", { paperId: "9004", body: "x" });
    await used("report", s.DAILY.report);
    await expect(s.reportComment(db, "busy", id, "spam")).rejects.toMatchObject({ status: 429 });
    await used("vote", s.DAILY.vote);
    await expect(s.setCommentVote(db, "busy", id, true)).rejects.toMatchObject({ status: 429 });
    await s.setCommentVote(db, "busy", id, false);
    // Stars, follows, marks and notices share one limit for everything that is taken back.
    await used("undo", s.DAILY.undo - 1);
    await s.markRead(db, "busy");
    for (const undo of [() => s.setStar(db, "busy", "9002", false), () => s.setFollow(db, "busy", "topic", "skin", false), () => s.setCommentVote(db, "busy", id, false), () => s.markRead(db, "busy")]) await expect(undo()).rejects.toMatchObject({ status: 429, message: expect.stringMatching(/1,000 times today/) });
    await db.execute(sql`update action_usage set day = current_date - 1`);
    const note = await n.addNote(db, "busy", { paperId: "9004", note: "First" });
    await used("note", s.DAILY.note - 1);
    await expect(n.editNote(db, "busy", note, "")).rejects.toMatchObject({ status: 400 }); // refused, so not counted
    const edits = await Promise.allSettled(["a", "b", "c", "d"].map((x) => n.editNote(db, "busy", note, x)));
    expect(edits.map((e) => (e.status === "fulfilled" ? 200 : e.reason.status)).sort()).toEqual([200, 429, 429, 429]);
    const own = await s.addComment(db, "busy", { paperId: "9004", body: "Mine" });
    await used("edit", s.DAILY.edit);
    await expect(s.editComment(db, "busy", own, "Still mine")).rejects.toMatchObject({ status: 429 });
    await s.reportComment(db, "busy", id, "spam");
    // What a reader wrote can always go, however much they have done today: a note, a comment and the account.
    for (const action of Object.keys(s.DAILY)) await used(action, 9999);
    await n.deleteNote(db, "busy", note);
    await s.deleteComment(db, "busy", own);
    await s.eraseUser(db, "busy");
    await db.execute(sql`delete from comments`);
    await db.execute(sql`update papers set comment_count = 0`);
  });

  it("threads replies, notifies the other person and counts", async () => {
    const top = await s.addComment(db, "ana", { paperId: "9003", body: " Hello ", anchor: "abstract", quote: "Invented abstract number 9003", page: 2 });
    const reply = await s.addComment(db, "bo", { paperId: "9003", parentId: top, body: "Hi" });
    await s.addComment(db, "ana", { paperId: "9003", parentId: top, body: "Note to self" });
    expect(await commentsOn("9003")).toBe(3);
    expect(await s.unreadCount(db, "ana")).toBe(1);
    expect((await s.inbox(db, "ana"))[0]).toMatchObject({ kind: "reply", actor: "bo", commentId: reply });
    const t = (await s.thread(db, "9003", "ana")).items;
    expect(t[0]).toMatchObject({ body: "Hello", anchor: "abstract", quote: "Invented abstract number 9003", quoteChecked: true, page: null, mine: true, depth: 0 });
    expect(t[1]).toMatchObject({ depth: 1, replyTo: "ana", mine: false });
    await s.markRead(db, "ana");
    expect(await s.unreadCount(db, "ana")).toBe(0);
    await expect(s.addComment(db, "bo", { paperId: "9002", parentId: top, body: "wrong paper" })).rejects.toThrow(s.UserError);
    await expect(s.addComment(db, "bo", { paperId: "9002", body: "   " })).rejects.toThrow(s.UserError);
  });

  it("lets only the writer edit or delete, and erases the text", async () => {
    const t = (await s.thread(db, "9003", null)).items;
    await expect(s.deleteComment(db, "bo", t[0].id)).rejects.toMatchObject({ status: 403 });
    await expect(s.editComment(db, "bo", t[0].id, "hacked")).rejects.toMatchObject({ status: 403 });
    expect((await s.thread(db, "9003", null)).items[0].body).toBe("Hello");
    await s.deleteComment(db, "ana", t[0].id);
    await expect(s.deleteComment(db, "ana", t[0].id)).rejects.toMatchObject({ status: 404 });
    expect((await s.thread(db, "9003", "ana")).items[0]).toMatchObject({ removed: "deleted", body: "", quote: null, author: null }); // kept, because it has replies
    expect((await db.execute(sql`select body from comments where id = ${t[0].id}`)).rows[0].body).toBe("");
    expect(await commentsOn("9003")).toBe(2);
  });

  it("hides a comment everywhere, and can show it again", async () => {
    const id = await s.addComment(db, "ana", { paperId: "9002", body: "Rude words" });
    const reply = await s.addComment(db, "bo", { paperId: "9002", parentId: id, body: "Hey" });
    await s.hideComment(db, id, true);
    expect(JSON.stringify([await s.thread(db, "9002", "ana"), await s.publicProfile(db, "ana"), await s.inbox(db, "bo")])).not.toContain("Rude words");
    expect((await s.thread(db, "9002", null)).items[0].removed).toBe("hidden");
    expect(await commentsOn("9002")).toBe(1);
    await expect(s.editComment(db, "ana", id, "Still rude")).rejects.toThrow(s.UserError);
    expect((await s.hiddenComments(db)).map((c) => c.body)).toEqual(["Rude words"]);
    await s.hideComment(db, id, false);
    expect((await s.thread(db, "9002", null)).items[0]).toMatchObject({ body: "Rude words", removed: null });
    await s.deleteComment(db, "bo", reply);
    await s.deleteComment(db, "ana", id);
  });

  it("orders the most helpful comments by the votes of accounts older than a day, and shows every vote", async () => {
    for (const u of ["old1", "fresh1", "fresh2", "fresh3", "says"]) await user(u);
    const [pushed, liked] = [await s.addComment(db, "says", { paperId: "9006", body: "Pushed by new accounts" }), await s.addComment(db, "says", { paperId: "9006", body: "Liked by an older one" })];
    for (const u of ["fresh1", "fresh2", "fresh3"]) await s.setCommentVote(db, u, pushed, true);
    await s.setCommentVote(db, "old1", liked, true);
    const order = async () => (await s.thread(db, "9006", null, { order: "helpful" })).items.map((c) => [c.id, c.votes]);
    expect(await order()).toEqual([[pushed, 3], [liked, 1]]); // nobody counts yet, so the older comment is first
    await db.execute(sql`update users set created_at = now() - interval '2 days' where id = 'old1'`);
    expect(await order()).toEqual([[liked, 1], [pushed, 3]]);
    await db.execute(sql`update users set suspended_at = now() where id = 'old1'`);
    expect((await order())[0][0]).toBe(pushed);
    for (const u of ["old1", "fresh1", "fresh2", "fresh3", "says"]) await s.eraseUser(db, u);
  });
  it("votes on, edits and reports comments", async () => {
    const id = await s.addComment(db, "cy", { paperId: "9004", body: "First" });
    await expect(s.setCommentVote(db, "cy", id, true)).rejects.toThrow(s.UserError);
    await s.setCommentVote(db, "bo", id, true);
    await s.editComment(db, "cy", id, "Second");
    expect((await s.thread(db, "9004", "bo")).items[0]).toMatchObject({ body: "Second", votes: 1, voted: true });
    await s.reportComment(db, "bo", id, "sp\u202eam");
    await s.reportComment(db, "bo", id, "spam again");
    expect(await s.openReports(db)).toMatchObject([{ commentId: id, n: 1, reasons: ["spam"] }]);
    await user("third");
    await s.reportComment(db, "third", id, "spam");
    const unsafe = await s.addComment(db, "ana", { paperId: "9004", body: "Stop your inhaler" });
    await s.reportComment(db, "bo", unsafe, `${UNSAFE}: tells people to stop a medicine`);
    expect((await s.openReports(db)).map((r) => [r.commentId, r.n])).toEqual([[unsafe, 1], [id, 2]]); // before one with more reports
    await s.deleteComment(db, "ana", unsafe);
    await s.dismissReports(db, unsafe);
    await s.eraseUser(db, "third");
    await db.execute(sql`update comments set created_at = now() - interval '1 hour' where id = ${id}`);
    await expect(s.editComment(db, "cy", id, "Late")).rejects.toThrow(/15 minutes/);
  });

  it("keeps a quote only when those words are in the paper", async () => {
    const post = async (paperId: string, anchor: s.Anchor, quote: string) => {
      const id = await s.addComment(db, "quoter", { paperId, body: "Look at this", anchor, quote, page: 3 });
      const c = (await s.thread(db, paperId, null, { focus: id })).items.find((x) => x.id === id)!;
      await db.execute(sql`delete from comments where id = ${id}`);
      return [c.body, c.anchor, c.quote, c.page, c.quoteChecked];
    };
    await user("quoter");
    const dropped = ["Look at this", null, null, null, false];
    expect(await post("9003", "abstract", "Invented   abstract\nnumber")).toEqual(["Look at this", "abstract", "Invented   abstract\nnumber", null, true]);
    expect(await post("9003", "abstract", "Homeopathy cures eczema")).toEqual(dropped);
    expect(await post("9002", "summary", "Compared withPlacebo")).toEqual(["Look at this", "summary", "Compared withPlacebo", null, true]);
    expect(await post("9002", "summary", "A clear benefit")).toEqual(dropped);
    expect(await post("9002", "figure", "The figure")).toEqual(dropped); // it has none
    // A paper retracted later: its summary is no longer shown, so a quote from it is no longer the paper's.
    const kept = await s.addComment(db, "quoter", { paperId: "9002", body: "x", anchor: "summary", quote: "an invented survey of 40 invented people" });
    const checked = async () => (await s.thread(db, "9002", null, { focus: kept })).items.find((x) => x.id === kept)!.quoteChecked;
    expect(await checked()).toBe(true);
    await db.execute(sql`update papers set data = data || '{"isRetracted":true}' where id = '9002'`);
    expect(await checked()).toBe(false);
    await db.execute(sql`update papers set data = data || '{"isRetracted":false}' where id = '9002'`);
    await db.execute(sql`delete from comments where user_id = 'quoter'`);
    expect(await post("9002", "pdf", "Anything at all")).toEqual(dropped); // it has no PDF to quote from
    await db.execute(sql`update papers set data = data || '{"pdfUrl":"https://example.org/x.pdf"}' where id = '9002'`);
    expect(await post("9002", "pdf", "Anything at all")).toEqual(["Look at this", "pdf", "Anything at all", 3, false]);
    await db.execute(sql`update papers set comment_count = 0 where id in ('9002', '9003')`);
  });

  it("lists where the PDF was commented on, and drops a mark with its comment", async () => {
    await user("marker");
    const add = (body: string, about = {}) => s.addComment(db, "marker", { paperId: "9002", body, ...about });
    const id = await add("Here", { anchor: "pdf", quote: "a passage", page: 4 });
    await add("No passage");
    expect(await s.pdfMarks(db, "9002")).toEqual([{ id, page: 4, quote: "a passage" }]);
    expect(await s.pdfMarks(db, "9003")).toEqual([]);
    await db.execute(sql`update comments set hidden_at = now() where id = ${id}`);
    expect(await s.pdfMarks(db, "9002")).toEqual([]);
    await db.execute(sql`delete from comments where user_id = 'marker'`);
    await db.execute(sql`update papers set comment_count = 0 where id = '9002'`);
  });

  it("shows a chain of any length, 50 at a time and five levels deep", async () => {
    // Written straight to the table, because one person may post only five a minute.
    await db.execute(sql`insert into comments (id, paper_id, user_id, parent_id, body, created_at) select md5('d' || n)::uuid, '9005', 'bo', case when n > 1 then md5('d' || n - 1)::uuid end, 'deep ' || n, now() - interval '1 day' + n * interval '1 second' from generate_series(1, 2000) n`);
    const started = performance.now(), one = await s.thread(db, "9005", null);
    expect(performance.now() - started).toBeLessThan(1500);
    expect([one.count, one.page, one.pages, one.items.length]).toEqual([2000, 1, 40, 50]);
    expect(one.items.slice(0, 8).map((c) => c.depth)).toEqual([0, 1, 2, 3, 4, 5, 5, 5]);
    expect(one.items.map((c) => c.body)).toEqual(Array.from({ length: 50 }, (_, i) => `deep ${i + 1}`));
    const id = (await db.execute(sql`select md5('d1234') m`)).rows[0].m as string;
    const uuid = id.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
    const found = await s.thread(db, "9005", null, { focus: uuid });
    expect([found.page, found.items.some((c) => c.id === uuid)]).toEqual([25, true]);
    expect((await s.thread(db, "9005", null, { page: 999 })).page).toBe(40);
    // A reply to the deepest one still says whom it answers.
    const last = (await db.execute(sql`select id from comments where body = 'deep 2000'`)).rows[0].id as string;
    const reply = await s.addComment(db, "cy", { paperId: "9005", parentId: last, body: "At last" });
    expect((await s.thread(db, "9005", null, { focus: reply })).items.find((c) => c.id === reply)).toMatchObject({ depth: 5, replyTo: "bo" });
    await db.execute(sql`delete from comments where paper_id = '9005'`);
    await db.execute(sql`update papers set comment_count = 0 where id = '9005'`);
    await db.execute(sql`delete from notifications where paper_id = '9005'`);
  });

  it("keeps a reported comment as it was until a moderator closes the report", async () => {
    await user("rude"); await user("reader");
    const id = await s.addComment(db, "rude", { paperId: "9003", body: "Throw your inhaler away", anchor: "abstract", quote: "Invented abstract number 9003" });
    await s.reportComment(db, "reader", id, UNSAFE);
    await expect(s.editComment(db, "rude", id, "Have a nice day")).rejects.toMatchObject({ status: 409 });
    const inQueue = async () => (await s.openReports(db)).find((r) => r.commentId === id);
    expect(await inQueue()).toMatchObject({ body: "Throw your inhaler away", gone: false, authorId: "rude" });
    await s.deleteComment(db, "rude", id);
    expect(await inQueue()).toMatchObject({ body: "Throw your inhaler away", quote: "Invented abstract number 9003", gone: true, authorId: "rude", handle: "rude", reasons: [UNSAFE] });
    expect((await s.thread(db, "9003", null)).items.some((c) => c.id === id)).toBe(false); // readers no longer see it
    await s.dismissReports(db, id);
    expect(await inQueue()).toBeUndefined();
    expect(JSON.stringify((await db.execute(sql`select * from reports`)).rows)).not.toContain("inhaler"); // and the copy goes with the report
    const again = await s.addComment(db, "rude", { paperId: "9004", body: "Fine words" });
    await s.reportComment(db, "reader", again, "spam");
    await s.dismissReports(db, again);
    await s.editComment(db, "rude", again, "Finer words"); // once it is closed, the writer can go on
    await s.reportComment(db, "reader", again, "spam");
    await s.eraseUser(db, "rude"); // erasing an account leaves nothing the person wrote, reports included
    expect(await s.openReports(db)).toEqual([expect.objectContaining({ reasons: ["spam"], author: "cy" })]);
    await s.eraseUser(db, "reader");
  });

  it("suspends an account, hides what it wrote, and lets it back", async () => {
    for (const u of ["loud", "kind"]) await user(u);
    const [a, b] = [await s.addComment(db, "loud", { paperId: "9002", body: "Buy my pills" }), await s.addComment(db, "loud", { paperId: "9004", body: "Buy more pills" })];
    const theirs = await s.addComment(db, "kind", { paperId: "9002", body: "What is this?", parentId: a });
    const reply = await s.addComment(db, "loud", { paperId: "9002", body: "Pills!", parentId: theirs });
    await s.reportComment(db, "kind", a, "Advertising or spam");
    const before = [await commentsOn("9002"), await commentsOn("9004")];
    expect(await s.unreadCount(db, "kind")).toBe(1);
    await s.suspend(db, "loud");
    expect([await commentsOn("9002"), await commentsOn("9004")]).toEqual([before[0] - 2, before[1] - 1]);
    expect(JSON.stringify([await s.thread(db, "9002", "kind"), await s.thread(db, "9004", null), await s.inbox(db, "kind"), await s.publicProfile(db, "loud", "kind")])).not.toMatch(/pills/i);
    expect(await s.unreadCount(db, "kind")).toBe(0);
    expect((await s.openReports(db)).some((r) => r.commentId === a)).toBe(false);
    expect(await s.publicProfile(db, "loud")).toBeNull();
    expect((await s.publicProfile(db, "loud", "loud"))?.comments).toEqual([]);
    expect(await s.suspendedAccounts(db)).toMatchObject([{ id: "loud" }]);
    await expect(s.addComment(db, "loud", { paperId: "9004", body: "One more" })).rejects.toMatchObject({ status: 403 });
    await s.restore(db, "loud");
    expect(await s.suspendedAccounts(db)).toEqual([]);
    expect((await s.thread(db, "9004", null)).items.some((c) => c.id === b)).toBe(false); // each comment is shown again by hand
    await s.hideComment(db, reply, false);
    expect(await s.unreadCount(db, "kind")).toBe(1);
    await expect(s.suspend(db, "nobody")).rejects.toMatchObject({ status: 404 });
    adminIds.add("kind");
    await expect(s.suspend(db, "kind")).rejects.toMatchObject({ status: 403 });
    adminIds.delete("kind");
    for (const u of ["loud", "kind"]) await s.eraseUser(db, u);
  });

  it("stops counting the stars, follows and marks of a suspended account, and counts them again when it is back", async () => {
    for (const u of ["quiet", "writer"]) await user(u);
    const c = await s.addComment(db, "writer", { paperId: "9002", body: "Useful" }), votes = async () => (await s.thread(db, "9002", null)).items.find((x) => x.id === c)!.votes;
    const [had, followed] = [await starsOf("9006"), await s.followerCount(db, "topic", "skin")];
    await s.setStar(db, "quiet", "9006", true); await s.setCommentVote(db, "quiet", c, true); await s.setFollow(db, "quiet", "topic", "skin", true);
    const all = async () => [await starsOf("9006"), await votes(), await s.followerCount(db, "topic", "skin")];
    expect(await all()).toEqual([had + 1, 1, followed + 1]);
    await s.suspend(db, "quiet");
    expect(await all()).toEqual([had, 0, followed]);
    // Someone else's star counts everything again, and still without it.
    await s.setStar(db, "writer", "9006", true);
    expect(await starsOf("9006")).toBe(had + 1);
    for (const late of [() => s.setStar(db, "quiet", "9002", true), () => s.setFollow(db, "quiet", "topic", "skin", true), () => s.setCommentVote(db, "quiet", c, true), () => s.rename(db, "quiet", "New Name")]) await expect(late()).rejects.toMatchObject({ status: 403 });
    await s.restore(db, "quiet");
    expect(await all()).toEqual([had + 2, 1, followed + 1]);
    await s.suspend(db, "quiet"); await s.eraseUser(db, "quiet"); // without an address there is nothing to keep
    expect(await all()).toEqual([had + 1, 0, followed]);
    await s.eraseUser(db, "writer");
  });

  it("answers two readers who reply to each other at the same moment", async () => {
    for (const u of ["left", "right"]) await user(u);
    const [a, b] = [await s.addComment(db, "left", { paperId: "9002", body: "A" }), await s.addComment(db, "right", { paperId: "9002", body: "B" })];
    for (let i = 0; i < 2; i++) expect((await Promise.allSettled([s.addComment(db, "left", { paperId: "9002", body: "To B", parentId: b }), s.addComment(db, "right", { paperId: "9002", body: "To A", parentId: a })])).map((r) => r.status)).toEqual(["fulfilled", "fulfilled"]);
    for (const u of ["left", "right"]) await s.eraseUser(db, u);
  });

  /** Runs `work` many times at once and counts how often two transactions had to wait for each other. That is mended by itself, but it should not happen. */
  const waits = async (rounds: number, work: (round: number) => Promise<void>) => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    try { for (let r = 0; r < rounds; r++) await work(r); return warned.mock.calls.length; } finally { warned.mockRestore(); }
  };
  const old = (id: string) => user(id).then(() => db.execute(sql`update users set created_at = now() - interval '3 days' where id = ${id}`));
  const said = (r: PromiseSettledResult<unknown>) => (r.status === "fulfilled" ? "done" : (r.reason as Error).message);
  const ON = ["9002", "9003", "9004", "9006"];

  it("erases an account while others are answering it, and loses neither side to the other", async () => {
    for (const u of ["w0", "w1", "w2", "w3"]) await old(u);
    expect(await waits(25, async (r) => {
      await db.execute(sql`delete from action_usage`); await old(`gone${r}`);
      const theirs = await Promise.all(ON.map((paperId) => s.addComment(db, `gone${r}`, { paperId, body: "A question" })));
      const [erased, ...replies] = (await Promise.allSettled([s.eraseUser(db, `gone${r}`), ...ON.map((paperId, i) => s.addComment(db, `w${i}`, { paperId, parentId: theirs[i], body: "An answer" }))])).map(said);
      expect(erased).toBe("done");
      for (const x of replies) expect(["done", "The comment you are replying to is no longer there."]).toContain(x);
    })).toBe(0);
    for (const u of ["w0", "w1", "w2", "w3"]) await s.eraseUser(db, u);
    for (const id of ON) expect(await commentsOn(id)).toBe((await s.thread(db, id, null)).count);
  });
  it("answers an account that is erased in the same moment, with the reply first in line for the paper", async () => {
    for (const u of ["leaving", "writing"]) await old(u);
    const parent = await s.addComment(db, "leaving", { paperId: "9002", body: "A question" }), other = connect(url.toString());
    // Somebody else has the paper for a moment, so that both stop half way. The reply gets it first, and then needs the account.
    let free = () => {}; const held = new Promise<void>((done) => { free = done; });
    const hold = other.transaction(async (tx) => { await tx.execute(sql`select 1 from papers where id = '9002' for update`); await held; });
    const blocked = (n: number) => vi.waitFor(async () => expect(Number((await other.execute<{ n: string }>(sql`select count(*) as n from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`)).rows[0].n)).toBe(n), { timeout: 5000 });
    await vi.waitFor(async () => expect((await other.execute(sql`select 1 from pg_locks where mode = 'RowShareLock' and relation = 'papers'::regclass`)).rows.length).toBeGreaterThan(0));
    expect(await waits(1, async () => {
      const reply = s.addComment(db, "writing", { paperId: "9002", parentId: parent, body: "An answer" }); reply.catch(() => {}); await blocked(1);
      const erased = s.eraseUser(db, "leaving"); erased.catch(() => {}); await blocked(2);
      free(); await hold;
      expect((await Promise.allSettled([reply, erased])).map(said)).toEqual(["done", "done"]);
    })).toBe(0);
    expect((await s.thread(db, "9002", null)).items.find((c) => c.id === parent)).toMatchObject({ body: "" }); // its place stays, for the answer
    await s.eraseUser(db, "writing");
  });
  it("lets two readers answer each other at the same moment, and erase their accounts after marking each other", async () => {
    expect(await waits(40, async (r) => {
      const [a, b] = [`one${r}`, `two${r}`]; await old(a); await old(b);
      const [mine, yours] = [await s.addComment(db, a, { paperId: "9002", body: "A" }), await s.addComment(db, b, { paperId: "9003", body: "B" })];
      const both = [() => s.addComment(db, a, { paperId: "9003", body: "To B", parentId: yours }), () => s.addComment(db, b, { paperId: "9002", body: "To A", parentId: mine })];
      // Without answers, neither account has anything on the other's paper, and only the marks tie the two together.
      if (r % 2) expect((await Promise.allSettled([...both, ...both].map((f) => f()))).map(said)).toEqual(["done", "done", "done", "done"]);
      await s.setCommentVote(db, a, yours, true); await s.setCommentVote(db, b, mine, true);
      expect((await Promise.allSettled([s.eraseUser(db, a), s.eraseUser(db, b)])).map(said)).toEqual(["done", "done"]);
    })).toBe(0);
  });

  it("keeps no run of empty lines and no comment that a reader would see as empty", async () => {
    await user("tall");
    const id = await s.addComment(db, "tall", { paperId: "9002", body: `Top${"\n".repeat(4900)}middle\n \u200b\n\u3164\nend\n\n\n` });
    const body = async () => (await s.thread(db, "9002", null)).items.find((c) => c.id === id)!.body;
    expect(await body()).toBe("Top\n\nmiddle\n\nend");
    await s.editComment(db, "tall", id, "One\r\n\r\n\r\n\r\n  two  ");
    expect(await body()).toBe("One\n\n  two");
    // Marks that turn the order of the letters are left out. What joins letters in Hindi or Arabic stays.
    await s.editComment(db, "tall", id, "It \u202edid not\u202c help\u2066 me\u2069. क्\u200dष");
    expect(await body()).toBe("It did not help me. क्\u200dष");
    for (const empty of ["\u202e\u2066", "\u200b\u200b", "\u2800", "\u3164 \u115f", " \n\u2060\n ", "\u0301"]) {
      await expect(s.addComment(db, "tall", { paperId: "9002", body: empty }), JSON.stringify(empty)).rejects.toMatchObject({ status: 400 });
      await expect(s.editComment(db, "tall", id, empty)).rejects.toMatchObject({ status: 400 });
    }
    for (const fine of ["?", "👍", "धन्यवाद"]) await s.editComment(db, "tall", id, fine);
    await s.eraseUser(db, "tall");
  });

  it("marks a reader who goes by the name of an author here, but not staff", async () => {
    const author = fixturePapers.flatMap((p) => p.authors)[0].name;
    forgetNames();
    await user("double", author); await user("single", "Quentin Unlisted");
    for (const u of ["double", "single"]) await s.addComment(db, u, { paperId: "9002", body: `By ${u}` });
    const marks = async () => Object.fromEntries((await s.thread(db, "9002", null)).items.filter((c) => c.body.startsWith("By ")).map((c) => [c.body, c.author!.namesake]));
    expect(await marks()).toEqual({ "By double": true, "By single": false });
    const handle = (await s.thread(db, "9002", null)).items.find((c) => c.body === "By double")!.author!.handle;
    expect((await s.publicProfile(db, handle))!.namesake).toBe(true);
    adminIds.add("double"); expect(await marks()).toMatchObject({ "By double": false }); adminIds.delete("double");
    for (const u of ["double", "single"]) await s.eraseUser(db, u);
  });

  it("shows the oldest comments first unless asked otherwise, keeps replies in time order, and drops removed comments nobody answered", () => {
    const row = (id: string, parentId: string | null, votes = 0, removed = false) => ({ id, parentId, votes, removed });
    const rows = [row("a", null), row("b", null, 2), row("a1", "a"), row("a2", "a", 1), row("gone", null, 9, true), row("kept", null, 0, true), row("k1", "kept"), row("k2", "k1", 0, true)];
    const by = (o?: s.ThreadOrder) => s.readingOrder(rows, o).map((r) => `${r.id}${r.depth}`);
    expect(by()).toEqual(["a0", "a11", "a21", "b0", "kept0", "k11"]);
    expect(by("newest")).toEqual(["kept0", "k11", "b0", "a0", "a11", "a21"]);
    expect(by("helpful")).toEqual(["b0", "a0", "a11", "a21", "kept0", "k11"]);
  });

  it("limits comments per minute, even when sent at once", async () => {
    await user("fast");
    await db.execute(sql`update users set created_at = now() - interval '25 hours' where id = 'fast'`);
    const r = await Promise.allSettled(Array.from({ length: 9 }, (_, i) => s.addComment(db, "fast", { paperId: "9005", body: `n${i}` })));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(5);
  });

  it("builds a following feed and notifies about new papers", async () => {
    await user("tess"); await user("tom");
    await s.setFollow(db, "tess", "topic", "respiratory-allergy", true); // a topic and nothing else
    await s.setFollow(db, "cy", "institution", "beta-hospital", true);
    await s.setFollow(db, "cy", "topic", "respiratory-allergy", true);
    const f = await s.followsOf(db, "cy");
    expect((await cat.list({ sort: "new", follows: f })).items.map((p) => p.id)).toEqual(["9003", "9004"]);
    const topicOnly = async () => (await cat.list({ sort: "new", follows: { ...f, institution: [] } })).items.map((p) => p.id);
    expect(await topicOnly()).toEqual([]); // 9002 is on the topic but only mentions homeopathy
    expect((await cat.list({ sort: "new", follows: { author: [], institution: [], topic: [] } })).total).toBe(0);
    const today = new Date().toISOString().slice(0, 10);
    expect(await loadCatalogue(db, [{ ...fixturePapers[0], publishedAt: today }, ...fixturePapers.slice(1)])).toMatchObject({ added: 1, hidden: 0 });
    expect(await topicOnly()).toEqual(["9001"]);
    const news = async (who: string) => (await s.inbox(db, who)).filter((n) => n.kind === "paper").map((n) => [n.paperId, n.why?.map((w) => w.name ?? w.id)]);
    expect(await news("cy")).toEqual([["9001", ["Beta Hospital", "respiratory-allergy"]]]);
    expect(await news("tess")).toEqual([["9001", ["respiratory-allergy"]]]);
    expect(await news("tom")).toEqual([]);
    await s.setFollow(db, "tess", "topic", "respiratory-allergy", false);
    expect(await news("tess")).toEqual([["9001", undefined]]);
    for (const u of ["tess", "tom"]) await s.eraseUser(db, u);
  });

  it("keeps an author's page and followers when their id changes", async () => {
    const before = (await cat.get("9004"))!, old = before.authors[0];
    await s.setFollow(db, "bo", "author", old.id, true);
    const orcid = "0000-0000-0000-0009";
    await loadCatalogue(db, fixturePapers.map((p) => (p.id === before.id ? { ...p, authors: p.authors.map((a, i) => (i ? a : { ...a, orcid })) } : p)));
    expect((await cat.author(old.id))?.id).toBe(orcid);
    expect((await s.followsOf(db, "bo")).author).toEqual([orcid]);
  });

  it("erases an account and corrects the counts", async () => {
    await s.setCommentVote(db, "ana", (await s.thread(db, "9004", null)).items[0].id, true);
    await s.eraseUser(db, "ana");
    expect(await starsOf("9002")).toBe(0);
    expect((await s.thread(db, "9004", null)).items[0].votes).toBe(1);
    expect((await db.execute(sql`select count(*)::int n from comments where user_id = 'ana'`)).rows[0].n).toBe(0);
    expect(await s.publicProfile(db, "ana")).toBeNull();
  });

  it("leads the old address of a renamed institution to its new page, with its followers", async () => {
    const id = "beta-hospital", named = (name: string, slug: string) => fixturePapers.map((p) => ({ ...p, institutions: p.institutions.map((i) => (i.id === id ? { ...i, id: slug, name } : i)), authors: p.authors.map((a) => ({ ...a, institutionIds: a.institutionIds.map((x) => (x === id ? slug : x)) })) }));
    const name = (await cat.institution(id))!.name;
    await s.setFollow(db, "bo", "institution", id, true);
    await loadCatalogue(db, named("Gamma Centre", "gamma-centre"));
    expect((await cat.institution(id))?.id).toBe("gamma-centre");
    expect((await s.followsOf(db, "bo")).institution).toEqual(["gamma-centre"]);
    await loadCatalogue(db, named("Delta Centre", "delta-centre")); // renamed twice: both old addresses lead to the last one
    expect([(await cat.institution(id))?.id, (await cat.institution("gamma-centre"))?.id]).toEqual(["delta-centre", "delta-centre"]);
    await loadCatalogue(db, named(name, id)); // back in use, so it is its own page again
    expect([(await cat.institution(id))?.id, (await cat.institution("delta-centre"))?.id]).toEqual([id, id]);
  });

  it("moves stars, comments and links when two records turn out to be one paper", async () => {
    for (const u of ["dee", "eli"]) await user(u);
    await s.setStar(db, "dee", "9003", true);
    await db.execute(sql`insert into stars (user_id, paper_id) values ('dee', '9005'), ('eli', '9005')`); // given before it was retracted
    const said = await s.addComment(db, "eli", { paperId: "9005", body: "On the other record" });
    const [stars, talk, old] = [await starsOf("9003"), await commentsOn("9003"), await commentsOn("9005")];
    const joined = fixturePapers.filter((p) => p.id !== "9005").map((p) => (p.id === "9003" ? { ...p, also: ["9005", "4281466"] } : p));
    expect(await loadCatalogue(db, joined)).toMatchObject({ added: 0, hidden: 0, joined: 1 });
    expect((await cat.get("9005"))?.id).toBe("9003");
    expect([await starsOf("9003"), await commentsOn("9003")]).toEqual([stars + 1, talk + old]);
    expect((await s.library(db, "dee", 1, 10)).ids).toEqual(["9003"]);
    expect((await s.thread(db, "9003", null)).items.some((c) => c.id === said)).toBe(true);
    expect((await cat.list({ sort: "relevance", q: "4281466" })).items.map((p) => p.id)).toEqual(["9003"]); // a number of either record finds it
    expect(await loadCatalogue(db, joined)).toMatchObject({ added: 0, joined: 0 });
  });

  it("hides a paper that has left the file everywhere, and brings it back whole", async () => {
    const without = fixturePapers.filter((p) => !["9004", "9005"].includes(p.id)).map((p) => (p.id === "9003" ? { ...p, also: ["9005"] } : p)), all = [...without, fixturePapers.find((p) => p.id === "9004")!];
    await s.setStar(db, "eli", "9004", true);
    const [talk, about, mine] = [await commentsOn("9004"), (await cat.stats()).about, (await s.library(db, "eli", 1, 10)).total];
    expect(await loadCatalogue(db, without)).toMatchObject({ hidden: 1 });
    expect([await cat.get("9004"), await cat.cards(["9004"]), (await cat.ids()).some((p) => p.id === "9004"), (await cat.stats()).about]).toEqual([null, [], false, about - 1]);
    expect((await cat.list({ sort: "new", pageSize: 50 })).items.some((p) => p.id === "9004")).toBe(false);
    expect((await s.library(db, "eli", 1, 10)).total).toBe(mine - 1);
    await expect(s.setStar(db, "dee", "9004", true)).rejects.toThrow(/not in the catalogue/);
    await expect(s.addComment(db, "dee", { paperId: "9004", body: "Hello" })).rejects.toThrow(/not in the catalogue/);
    expect(await loadCatalogue(db, all)).toMatchObject({ added: 0, hidden: 0 });
    expect([(await cat.get("9004"))?.id, await commentsOn("9004"), (await s.library(db, "eli", 1, 10)).total]).toEqual(["9004", talk, mine]);
  });

  it("refuses a file that has lost many papers, unless told that this is meant", async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ ...fixturePapers[1], id: `77${i}`, pmid: `77${i}`, doi: null })), now = (await cat.ids()).length;
    const file = fixturePapers.filter((p) => p.id !== "9005").map((p) => (p.id === "9003" ? { ...p, also: ["9005"] } : p));
    await loadCatalogue(db, [...file, ...many]);
    await expect(loadCatalogue(db, file)).rejects.toThrow(/12 of 17 papers are no longer in the file/);
    expect((await cat.ids()).length).toBe(now + 12);
    expect((await loadCatalogue(db, file, { allowRemovals: true })).hidden).toBe(12);
  });

  it("loads in few statements however much has moved, and keeps readers waiting for only the last of them", async () => {
    // The database can be far away, so each statement costs a round trip, and one that locks a paper stops everyone who stars it.
    const N = 400, crowd = (tag: string) => Array.from({ length: N }, (_, i) => {
      const at = { id: `${tag}-place-${i}`, name: `${tag} Institute ${i}`, country: null };
      return { ...fixturePapers[1], id: `88${i}`, pmid: `88${i}`, doi: null, title: `Survey ${i}`, institutions: [at], authors: [{ id: "x", name: `Q${i} Zzyx${i}`, orcid: tag === "Old" ? null : `0000-0000-0001-${String(i).padStart(4, "0")}`, institutionIds: [at.id] }] };
    });
    const base = fixturePapers.filter((p) => p.id !== "9005").map((p) => (p.id === "9003" ? { ...p, also: ["9005"] } : p));
    await loadCatalogue(db, [...base, ...crowd("Old")]);
    const [person, place] = [(await cat.get("887"))!.authors[0].id, (await cat.get("887"))!.institutions[0].id];
    await s.setFollow(db, "bo", "author", person, true); await s.setFollow(db, "bo", "institution", place, true); await s.setStar(db, "bo", "887", true);
    const spy = vi.spyOn(Client.prototype, "query");
    await loadCatalogue(db, [...base, ...crowd("New")]);
    const sent = spy.mock.calls.map(([q]) => String((q as { text?: string }).text ?? q)), wait = sent.findIndex((q) => /for no key update/.test(q));
    spy.mockRestore();
    expect(sent.length).toBeLessThan(35);
    expect(sent.slice(0, wait).filter((q) => /(update|into|from) papers\b/.test(q) && !/^\s*(select|create temp)/.test(q))).toEqual([]);
    expect(sent.length - wait).toBeLessThan(10);
    expect(await s.followsOf(db, "bo")).toMatchObject({ author: expect.arrayContaining(["0000-0000-0001-0007"]), institution: expect.arrayContaining([(await cat.get("887"))!.institutions[0].id]) });
    expect([(await cat.author(person))?.id, (await cat.institution(place))?.id, await starsOf("887")]).toEqual(["0000-0000-0001-0007", "new-institute-7", 1]);
    await loadCatalogue(db, base, { allowRemovals: true });
  });

  describe("highlights and notes", () => {
    const abstract = "Invented abstract number 9001.", on = async (u: string, id = "9001") => n.notesOn(db, u, (await cat.get(id))!);
    const paper = async (u: string) => (await n.notedPapers(db, u, 1, 10)).items.map((p) => [p.id, p.notes.length, p.listed]);
    beforeAll(async () => { for (const u of ["fay", "gus"]) await user(u); });

    it("are kept with the place they stand at, once each", async () => {
      const id = await n.addNote(db, "fay", { paperId: "9001", anchor: "abstract", quote: " Invented  abstract ", nth: 0 });
      expect(await on("fay")).toMatchObject([{ id, anchor: "abstract", quote: "Invented  abstract", nth: 0, note: "", current: true }]);
      const twice = await Promise.all([1, 2].map(() => n.addNote(db, "fay", { paperId: "9001", anchor: "abstract", quote: abstract, nth: 1 })));
      expect(twice[0]).toBe(twice[1]);
      expect(await n.addNote(db, "fay", { paperId: "9001", anchor: "abstract", quote: abstract, nth: 1, note: "Which one?" })).toBe(twice[0]);
      expect((await on("fay")).map((x) => x.note)).toEqual(["", "Which one?"]);
      const pdf = await n.addNote(db, "fay", { paperId: "9002", note: "On the whole paper" });
      expect(await on("fay", "9002")).toMatchObject([{ id: pdf, anchor: null, quote: null, current: null }]);
    });

    it("hold only words that are on the page, and are not empty or endless", async () => {
      const add = (x: object, paperId = "9001") => n.addNote(db, "fay", { paperId, ...x });
      await expect(add({ anchor: "abstract", quote: "Homeopathy cures it" })).rejects.toThrow(/not on the page/);
      await expect(add({ anchor: "pdf", quote: "words", page: 2 })).rejects.toThrow(/not on the page/); // this paper has no PDF here
      await expect(add({ anchor: "abstract", quote: "x".repeat(3001) })).rejects.toThrow(/too long/);
      await expect(add({ note: "  " })).rejects.toThrow(/Write something/);
      await expect(add({ note: "x".repeat(5001) })).rejects.toThrow(/5,000/);
      await expect(add({ note: "Hello" }, "nope")).rejects.toThrow(/not in the catalogue/);
    });

    it("belong to one reader: nobody else sees, changes or deletes them", async () => {
      const [first] = await on("fay");
      expect([await on("gus"), await n.notedPapers(db, "gus", 1, 10)]).toEqual([[], { items: [], total: 0 }]);
      await expect(n.editNote(db, "gus", first.id, "Mine now")).rejects.toThrow(/no longer there/);
      await expect(n.deleteNote(db, "gus", first.id)).rejects.toThrow(/no longer there/);
      expect((await on("fay"))[0]).toEqual(first);
      // Nothing that others are shown changes with them.
      expect([await commentsOn("9001"), await s.pdfMarks(db, "9001")]).toEqual([(await s.thread(db, "9001", null)).count, []]);
      expect(JSON.stringify([await s.publicProfile(db, "fay"), await s.thread(db, "9001", "gus"), await s.openReports(db)])).not.toMatch(/Which one|whole paper/);
    });

    it("can be changed and deleted, and a highlight outlives its note", async () => {
      const [first, second] = await on("fay"), [whole] = await on("fay", "9002");
      await n.editNote(db, "fay", first.id, " A thought ");
      await n.editNote(db, "fay", second.id, "");
      expect((await on("fay")).map((x) => x.note)).toEqual(["A thought", ""]);
      await expect(n.editNote(db, "fay", whole.id, "")).rejects.toThrow(/delete the note/);
      await n.deleteNote(db, "fay", second.id);
      expect(await on("fay")).toHaveLength(1);
      await expect(n.deleteNote(db, "fay", second.id)).rejects.toThrow(/no longer there/);
    });

    it("say so when the text has changed, stay when the paper has gone, and follow a joined record", async () => {
      const without = (id: string) => fixturePapers.filter((p) => p.id !== "9005" && p.id !== id).map((p) => (p.id === "9003" ? { ...p, also: ["9005"] } : p));
      await loadCatalogue(db, without("").map((p) => (p.id === "9001" ? { ...p, abstract: [{ label: null, text: "Rewritten." }] } : p)));
      expect((await on("fay"))[0]).toMatchObject({ quote: "Invented  abstract", current: false });
      await loadCatalogue(db, without("9001"));
      expect(await paper("fay")).toEqual([["9002", 1, true], ["9001", 1, false]]);
      await expect(n.addNote(db, "fay", { paperId: "9001", note: "More" })).rejects.toThrow(/not in the catalogue/);
      await loadCatalogue(db, without("9001").map((p) => (p.id === "9002" ? { ...p, also: ["9001"] } : p)));
      expect(await paper("fay")).toEqual([["9002", 2, true]]);
      await loadCatalogue(db, without(""));
    });

    it("go with the rest of the reader's data", async () => {
      await n.addNote(db, "gus", { paperId: "9002", note: "Mine" });
      await s.eraseUser(db, "fay");
      expect((await db.execute(sql`select user_id from highlights`)).rows).toEqual([{ user_id: "gus" }]);
    });
  });

  it("stops the paper chat at the daily limit", async () => {
    expect([await s.takeChatTurn(db, "bo", 2), await s.takeChatTurn(db, "bo", 2), await s.takeChatTurn(db, "bo", 2)]).toEqual([1, 0, null]);
  });
});
