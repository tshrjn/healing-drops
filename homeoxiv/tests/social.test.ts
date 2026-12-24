import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { connect } from "../src/db";
import { postgresCatalog } from "../src/lib/catalog/postgres";
import { loadCatalogue } from "../src/lib/load";
import * as s from "../src/lib/social";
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
  const user = (id: string, name: string | null = id) => s.ensureUser(db, id, async () => ({ name, imageUrl: null }));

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

  it("counts one star per person and lists it in their library", async () => {
    for (const id of ["9002", "9002", "9003"]) await s.setStar(db, "ana", id, true);
    await s.setStar(db, "bo", "9002", true);
    expect((await cat.get("9002"))!.stars).toBe(2);
    expect((await cat.list({ sort: "starred" })).items.map((p) => p.id)).toEqual(["9002", "9003"]);
    expect(await s.library(db, "ana", 1, 10)).toEqual({ ids: ["9003", "9002"], total: 2 });
    expect([...(await s.starredAmong(db, "bo", ["9002", "9003"]))]).toEqual(["9002"]);
    await s.setStar(db, "bo", "9002", false);
    expect((await cat.get("9002"))!.stars).toBe(1);
    await expect(s.setStar(db, "ana", "nope", true)).rejects.toThrow(s.UserError);
  });

  it("keeps counts exact when many people act at once", async () => {
    const crowd = Array.from({ length: 12 }, (_, i) => `crowd${i}`);
    for (const u of crowd) await user(u);
    for (let round = 0; round < 3; round++) {
      await Promise.all(crowd.map((u) => s.setStar(db, u, "9005", true)));
      expect((await cat.get("9005"))!.stars).toBe(crowd.length);
      await Promise.all(crowd.map((u) => s.setStar(db, u, "9005", false)));
      expect((await cat.get("9005"))!.stars).toBe(0);
    }
    const ids = await Promise.all(crowd.map((u) => s.addComment(db, u, { paperId: "9005", body: u })));
    expect((await cat.get("9005"))!.comments).toBe(crowd.length);
    await Promise.all(crowd.slice(1).map((u) => s.setCommentVote(db, u, ids[0], true)));
    expect((await s.thread(db, "9005", null)).find((c) => c.id === ids[0])!.votes).toBe(crowd.length - 1);
    await Promise.all(ids.map((id) => s.hideComment(db, id, true)));
    expect((await cat.get("9005"))!.comments).toBe(0);
    await Promise.all(ids.map((id) => s.hideComment(db, id, false)));
    expect((await cat.get("9005"))!.comments).toBe(crowd.length);
    await Promise.all(ids.map((id, i) => s.deleteComment(db, crowd[i], id)));
    expect((await cat.get("9005"))!.comments).toBe(0);
    for (const u of crowd) await s.eraseUser(db, u);
  });

  it("ranks trending by distinct recent readers", async () => {
    await db.execute(sql`update stars set created_at = now() - interval '40 days' where paper_id = '9003'`);
    expect((await cat.list({ sort: "trending" })).items.map((p) => p.id)).toEqual(["9002"]);
    for (const b of ["a", "b", "c"]) await s.addComment(db, "cy", { paperId: "9005", body: b }); // one reader, three times
    await s.setStar(db, "bo", "9004", true);
    await s.setStar(db, "cy", "9004", true);
    expect((await cat.list({ sort: "trending" })).items[0].id).toBe("9004");
    await db.execute(sql`delete from comments`);
    await db.execute(sql`update papers set comment_count = 0`);
  });

  it("threads replies, notifies the other person and counts", async () => {
    const top = await s.addComment(db, "ana", { paperId: "9003", body: " Hello ", anchor: "pdf", quote: "a passage", page: 2 });
    const reply = await s.addComment(db, "bo", { paperId: "9003", parentId: top, body: "Hi" });
    await s.addComment(db, "ana", { paperId: "9003", parentId: top, body: "Note to self" });
    expect((await cat.get("9003"))!.comments).toBe(3);
    expect(await s.unreadCount(db, "ana")).toBe(1);
    expect((await s.inbox(db, "ana"))[0]).toMatchObject({ kind: "reply", actor: "bo", commentId: reply });
    const t = await s.thread(db, "9003", "ana");
    expect(t[0]).toMatchObject({ body: "Hello", anchor: "pdf", quote: "a passage", page: 2, mine: true });
    expect(t[1]).toMatchObject({ parentId: top, mine: false });
    await s.markAllRead(db, "ana");
    expect(await s.unreadCount(db, "ana")).toBe(0);
    await expect(s.addComment(db, "bo", { paperId: "9002", parentId: top, body: "wrong paper" })).rejects.toThrow(s.UserError);
    await expect(s.addComment(db, "bo", { paperId: "9002", body: "   " })).rejects.toThrow(s.UserError);
  });

  it("lets only the writer edit or delete, and erases the text", async () => {
    const t = await s.thread(db, "9003", null);
    await expect(s.deleteComment(db, "bo", t[0].id)).rejects.toMatchObject({ status: 403 });
    await expect(s.editComment(db, "bo", t[0].id, "hacked")).rejects.toMatchObject({ status: 403 });
    expect((await s.thread(db, "9003", null))[0].body).toBe("Hello");
    await s.deleteComment(db, "ana", t[0].id);
    await expect(s.deleteComment(db, "ana", t[0].id)).rejects.toMatchObject({ status: 404 });
    expect((await s.thread(db, "9003", "ana"))[0]).toMatchObject({ removed: "deleted", body: "", quote: null, author: null }); // kept, because it has replies
    expect((await db.execute(sql`select body from comments where id = ${t[0].id}`)).rows[0].body).toBe("");
    expect((await cat.get("9003"))!.comments).toBe(2);
  });

  it("hides a comment everywhere, and can show it again", async () => {
    const id = await s.addComment(db, "ana", { paperId: "9002", body: "Rude words" });
    const reply = await s.addComment(db, "bo", { paperId: "9002", parentId: id, body: "Hey" });
    await s.hideComment(db, id, true);
    expect(JSON.stringify([await s.thread(db, "9002", "ana"), await s.publicProfile(db, "ana"), await s.inbox(db, "bo")])).not.toContain("Rude words");
    expect((await s.thread(db, "9002", null))[0].removed).toBe("hidden");
    expect((await cat.get("9002"))!.comments).toBe(1);
    await expect(s.editComment(db, "ana", id, "Still rude")).rejects.toThrow(s.UserError);
    expect((await s.hiddenComments(db)).map((c) => c.body)).toEqual(["Rude words"]);
    await s.hideComment(db, id, false);
    expect((await s.thread(db, "9002", null))[0]).toMatchObject({ body: "Rude words", removed: null });
    await s.deleteComment(db, "bo", reply);
    await s.deleteComment(db, "ana", id);
  });

  it("votes on, edits and reports comments", async () => {
    const id = await s.addComment(db, "cy", { paperId: "9004", body: "First" });
    await expect(s.setCommentVote(db, "cy", id, true)).rejects.toThrow(s.UserError);
    await s.setCommentVote(db, "bo", id, true);
    await s.editComment(db, "cy", id, "Second");
    expect((await s.thread(db, "9004", "bo"))[0]).toMatchObject({ body: "Second", votes: 1, voted: true });
    await s.reportComment(db, "bo", id, "spam");
    await s.reportComment(db, "bo", id, "spam again");
    expect(await s.openReports(db)).toMatchObject([{ commentId: id, n: 1, reasons: ["spam"] }]);
    await db.execute(sql`update comments set created_at = now() - interval '1 hour' where id = ${id}`);
    await expect(s.editComment(db, "cy", id, "Late")).rejects.toThrow(/15 minutes/);
  });

  it("limits comments per minute, even when sent at once", async () => {
    await user("fast");
    const r = await Promise.allSettled(Array.from({ length: 9 }, (_, i) => s.addComment(db, "fast", { paperId: "9005", body: `n${i}` })));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(5);
  });

  it("builds a following feed and notifies about new papers", async () => {
    await s.setFollow(db, "cy", "institution", "beta-hospital", true);
    await s.setFollow(db, "cy", "topic", "respiratory-allergy", true);
    const f = await s.followsOf(db, "cy");
    expect((await cat.list({ sort: "new", follows: f })).items.map((p) => p.id)).toEqual(["9003", "9004"]);
    const topicOnly = async () => (await cat.list({ sort: "new", follows: { ...f, institution: [] } })).items.map((p) => p.id);
    expect(await topicOnly()).toEqual([]); // 9002 is on the topic but only mentions homeopathy
    expect((await cat.list({ sort: "new", follows: { author: [], institution: [], topic: [] } })).total).toBe(0);
    const today = new Date().toISOString().slice(0, 10);
    expect((await loadCatalogue(db, [{ ...fixturePapers[0], publishedAt: today }])).added).toBe(1);
    expect(await topicOnly()).toEqual(["9001"]);
    expect((await s.inbox(db, "cy")).filter((n) => n.kind === "paper").map((n) => n.paperId)).toEqual(["9001"]);
  });

  it("keeps an author's page and followers when their id changes", async () => {
    const before = (await cat.get("9004"))!, old = before.authors[0];
    await s.setFollow(db, "bo", "author", old.id, true);
    const orcid = "0000-0000-0000-0009";
    await loadCatalogue(db, [{ ...before, authors: before.authors.map((a, i) => (i ? a : { ...a, orcid })) }]);
    expect((await cat.author(old.id))?.id).toBe(orcid);
    expect((await s.followsOf(db, "bo")).author).toEqual([orcid]);
  });

  it("erases an account and corrects the counts", async () => {
    await s.setCommentVote(db, "ana", (await s.thread(db, "9004", null))[0].id, true);
    await s.eraseUser(db, "ana");
    expect((await cat.get("9002"))!.stars).toBe(0);
    expect((await s.thread(db, "9004", null))[0].votes).toBe(1);
    expect((await db.execute(sql`select count(*)::int n from comments where user_id = 'ana'`)).rows[0].n).toBe(0);
    expect(await s.publicProfile(db, "ana")).toBeNull();
  });

  it("stops the paper chat at the daily limit", async () => {
    expect([await s.takeChatTurn(db, "bo", 2), await s.takeChatTurn(db, "bo", 2), await s.takeChatTurn(db, "bo", 2)]).toEqual([1, 0, null]);
  });
});
