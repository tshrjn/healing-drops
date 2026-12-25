import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { connect, type Db } from "../src/db";
import { loadCatalogue } from "../src/lib/load";
import { fixturePapers } from "./fixtures/papers";

const base = process.env.TEST_DATABASE_URL;
const session = vi.hoisted(() => ({ id: null as string | null }));
vi.mock("../src/auth/session", () => ({ sessionUser: async () => (session.id ? { id: session.id, profile: async () => ({ name: session.id === "evil" ? "<img src=x onerror=alert(1)>" : session.id, imageUrl: null }) } : null) }));

vi.mock("next/cache", () => ({ unstable_cache: (run: unknown) => run })); // only works inside Next

const send = async (post: (r: Request, c: { params: Promise<{ action: string }> }) => Promise<Response>, action: string, body: unknown, headers: Record<string, string> = {}) => {
  const r = await post(new Request(`http://x/api/social/${action}`, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }), { params: Promise.resolve({ action }) });
  return { status: r.status, ...((await r.json()) as { ok: boolean; id?: string; error?: string }) };
};

describe.skipIf(!base)("write endpoints", () => {
  let call: (action: string, body: unknown, headers?: Record<string, string>) => ReturnType<typeof send>;
  let db: Db;
  const rows = async () => (await db.execute(sql`select (select count(*) from comments)::int c, (select count(*) from stars)::int s, (select count(*) from follows)::int f`)).rows[0];

  beforeAll(async () => {
    const url = new URL(base!), name = `${url.pathname.slice(1)}_api`;
    const admin = connect(base!);
    await admin.execute(sql`drop database if exists ${sql.identifier(name)}`);
    await admin.execute(sql`create database ${sql.identifier(name)}`);
    url.pathname = `/${name}`;
    db = connect(url.toString());
    await migrate(db, { migrationsFolder: "drizzle" });
    await loadCatalogue(db, fixturePapers);
    vi.stubEnv("DATABASE_URL", url.toString());
    vi.stubEnv("DEV_LOGIN", "1");
    vi.stubEnv("ADMIN_USER_IDS", "owner");
    delete (globalThis as { homeoxivDb?: unknown }).homeoxivDb;
    vi.resetModules();
    const { POST } = await import("../src/app/api/social/[action]/route");
    call = (a, b, h) => send(POST, a, b, h);
  });
  beforeEach(() => { session.id = null; });

  it("refuses signed-out writes with 401 and writes nothing", async () => {
    for (const [a, b] of [["star", { id: "9001", on: true }], ["follow", { kind: "topic", id: "skin", on: true }], ["comment", { paperId: "9001", body: "hi" }], ["erase-me", {}]] as const) expect(await call(a, b)).toMatchObject({ status: 401, signIn: true });
    expect(await rows()).toEqual({ c: 0, s: 0, f: 0 });
  });
  it("takes the writer from the session, whatever the request says", async () => {
    session.id = "ana";
    const { id } = await call("comment", { paperId: "9001", body: "Mine", userId: "owner" });
    expect((await db.execute(sql`select user_id from comments where id = ${id}`)).rows[0].user_id).toBe("ana");
    session.id = "bo";
    expect((await call("edit-comment", { id, body: "Changed" })).status).toBe(403);
    expect((await call("delete-comment", { id })).status).toBe(403);
    expect((await call("hide-comment", { id, hidden: true })).status).toBe(403);
    expect((await db.execute(sql`select body, deleted_at, hidden_at from comments where id = ${id}`)).rows[0]).toEqual({ body: "Mine", deleted_at: null, hidden_at: null });
    session.id = "owner";
    expect((await call("hide-comment", { id, hidden: true })).status).toBe(200);
  });
  it("answers bad input with 4xx", async () => {
    session.id = "bo";
    expect((await call("comment", { paperId: "9001", body: "  " })).status).toBe(400);
    expect((await call("comment", { paperId: "9001", body: "x".repeat(5001) })).status).toBe(400);
    expect((await call("comment", { paperId: "9001", body: "x".repeat(9000) })).status).toBe(400);
    expect((await call("comment", { paperId: "nope", body: "hi" })).status).toBe(404);
    expect((await call("star", { id: "nope", on: true })).status).toBe(404);
    expect((await call("follow", { kind: "author", id: "nope", on: true })).status).toBe(404);
    expect((await call("delete-comment", { id: "' or 1=1" })).status).toBe(400);
    expect((await call("constructor", {})).status).toBe(404);
    expect((await call("star", null)).status).toBe(400);
  });
  it("keeps text that holds a null byte, without the byte", async () => {
    session.id = "bo";
    const r = await call("comment", { paperId: "9001", body: "a\u0000b" });
    expect(r.status).toBe(200);
    expect((await db.execute(sql`select body from comments where id = ${r.id}`)).rows[0].body).toBe("ab");
    expect((await call("star", { id: "9001\u0000x", on: true })).status).toBe(404);
    await db.execute(sql`delete from comments`);
    await db.execute(sql`update papers set comment_count = 0`);
  });
  it("refuses requests from other sites", async () => {
    session.id = "bo";
    expect((await call("star", { id: "9001", on: true }, { "Sec-Fetch-Site": "cross-site" })).status).toBe(403);
    expect((await call("star", { id: "9001", on: true }, { "Content-Type": "text/plain" })).status).toBe(403);
  });
  it("counts one star however often it is sent", async () => {
    session.id = "bo";
    await Promise.all(Array.from({ length: 6 }, () => call("star", { id: "9001", on: true })));
    expect((await rows()).s).toBe(1);
  });
  it("answers a flood of comments with 429", async () => {
    session.id = "evil";
    const r = await Promise.all(Array.from({ length: 8 }, () => call("comment", { paperId: "9002", body: "<script>alert(1)</script>" })));
    expect(r.map((x) => x.status).sort()).toEqual([200, 200, 200, 200, 200, 429, 429, 429]);
  });
});

it("says accounts are unavailable when nothing is configured", async () => {
  vi.stubEnv("DATABASE_URL", ""); vi.stubEnv("DEV_LOGIN", "");
  vi.resetModules();
  const { POST } = await import("../src/app/api/social/[action]/route");
  for (const a of ["star", "follow", "comment"]) expect(await send(POST, a, {})).toMatchObject({ status: 503, error: expect.stringMatching(/not open yet/) });
});
