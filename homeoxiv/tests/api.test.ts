import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { connect, type Db } from "../src/db";
import { loadCatalogue } from "../src/lib/load";
import { fixturePapers } from "./fixtures/papers";

const base = process.env.TEST_DATABASE_URL;
const session = vi.hoisted(() => ({ id: null as string | null }));
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ getAll: () => [...jar].map(([name, value]) => ({ name, value })), set: (n: string, v: string, o: { maxAge?: number }) => (o.maxAge === 0 ? jar.delete(n) : jar.set(n, v)) }) }));
vi.mock("../src/auth/session", async (real) => ({ ...(await real<typeof import("../src/auth/session")>()), sessionUser: async () => (session.id ? { id: session.id, emailKey: () => `key of ${session.id}`, profile: async () => ({ name: session.id === "evil" ? "<img src=x onerror=alert(1)>" : session.id, imageUrl: null }) } : null) }));

vi.mock("next/cache", () => ({ unstable_cache: (run: unknown) => run })); // only works inside Next

const send = async (post: (r: Request, c: { params: Promise<{ action: string }> }) => Promise<Response>, action: string, body: unknown, headers: Record<string, string> = {}) => {
  const r = await post(new Request(`http://x/api/social/${action}`, { method: "POST", headers: { "Content-Type": "application/json", ...(headers.Origin ? {} : { "Sec-Fetch-Site": "same-origin" }), ...headers }, body: JSON.stringify(body) }), { params: Promise.resolve({ action }) });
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
    vi.stubEnv("NEON_AUTH_BASE_URL", "http://127.0.0.1:9/auth"); // nothing listens there
    vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "x".repeat(32));
    vi.stubEnv("ADMIN_USER_IDS", "owner");
    delete (globalThis as { homeoxivDb?: unknown }).homeoxivDb;
    vi.resetModules();
    const { POST } = await import("../src/app/api/social/[action]/route");
    call = (a, b, h) => send(POST, a, a === "comment" ? { draftId: crypto.randomUUID(), ...(b as object) } : b, h);
  });
  beforeEach(() => { session.id = null; });

  it("refuses signed-out writes with 401 and writes nothing", async () => {
    for (const [a, b] of [["star", { id: "9001", on: true }], ["follow", { kind: "topic", id: "skin", on: true }], ["comment", { paperId: "9001", body: "hi" }], ["add-note", { paperId: "9001", note: "hi" }], ["erase-me", {}]] as const) expect(await call(a, b)).toMatchObject({ status: 401, signIn: true });
    expect(await rows()).toEqual({ c: 0, s: 0, f: 0 });
  });
  it("lets a suspended account do nothing but delete itself, and only a moderator suspend", async () => {
    session.id = "pest";
    expect(await call("comment", { paperId: "9001", body: "Spam" })).toMatchObject({ status: 200 });
    expect(await call("suspend", { id: "pest", on: true })).toMatchObject({ status: 403 });
    session.id = "owner";
    expect(await call("suspend", { id: "owner", on: true })).toMatchObject({ status: 403 });
    expect(await call("suspend", { id: "pest", on: true })).toMatchObject({ status: 200 });
    session.id = "pest";
    for (const [a, b] of [["star", { id: "9001", on: true }], ["star", { id: "9001", on: false }], ["follow", { kind: "topic", id: "skin", on: true }], ["comment", { paperId: "9001", body: "More" }], ["add-note", { paperId: "9001", note: "hi" }], ["rename", { name: "Someone Else" }], ["suspend", { id: "pest", on: false }]] as const) expect(await call(a, b), a).toMatchObject({ status: 403, error: expect.stringContaining("suspended") });
    expect(await rows()).toEqual({ c: 1, s: 0, f: 0 });
    expect(await call("erase-me", {})).toMatchObject({ status: 200 });
    expect((await db.execute(sql`select count(*)::int n from users where id = 'pest'`)).rows[0].n).toBe(0);
    await db.execute(sql`delete from comments`);
  });
  it("deletes the sign-in from the provider's own table, signs the browser out, and does not bring the account back", async () => {
    await db.execute(sql`create schema neon_auth`);
    await db.execute(sql`create table neon_auth."user" (id uuid primary key default gen_random_uuid(), name text, email text)`);
    for (const t of ["session", "account"]) await db.execute(sql`create table neon_auth.${sql.identifier(t)} (id serial primary key, "userId" uuid not null references neon_auth."user" (id) on delete cascade)`);
    const people = (await db.execute(sql`insert into neon_auth."user" (name, email) values ('Dora', 'd@example.com'), ('Evan', 'e@example.com') returning id`)).rows.map((r) => String(r.id));
    for (const t of ["session", "account"]) await db.execute(sql`insert into neon_auth.${sql.identifier(t)} ("userId") select id from neon_auth."user"`);
    const left = async () => (await db.execute(sql`select (select array_agg(id::text) from neon_auth."user") u, (select count(*) from neon_auth.session)::int s, (select count(*) from neon_auth.account)::int a, (select count(*) from users where id in ${people})::int mine`)).rows[0];
    const { getViewer } = await import("../src/lib/viewer");
    const signedIn = () => { jar.clear(); for (const c of ["session_token", "local.session_data", "session_challenge"]) jar.set(`__Secure-neon-auth.${c}`, "x"); jar.set("theme", "dark"); };

    session.id = people[0]; signedIn();
    expect((await call("star", { id: "9001", on: true })).status).toBe(200);
    expect(await call("erase-me", { id: people[1] })).toMatchObject({ status: 200, id: "all" }); // whoever the request names, only the session counts
    expect(await left()).toEqual({ u: [people[1]], s: 1, a: 1, mine: 0 });
    expect([...jar.keys()]).toEqual(["theme"]);
    // Another device still holds a signed copy of the session.
    expect(await getViewer()).toBeNull();
    expect((await call("star", { id: "9001", on: true })).status).toBe(401);
    expect((await left()).mine).toBe(0);

    // The table is out of reach and so is the provider: the reader's data goes, and the page is told that the sign-in is still there.
    await db.execute(sql`alter schema neon_auth rename to elsewhere`);
    session.id = people[1]; signedIn();
    expect((await call("star", { id: "9001", on: true })).status).toBe(200);
    expect(await call("erase-me", {})).toMatchObject({ status: 200, id: "data" });
    expect(jar.size).toBe(4);
    await db.execute(sql`drop schema elsewhere cascade`);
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
    // A browser that does not send Sec-Fetch-Site still names the page that asks.
    for (const Origin of ["https://evil.example", "http://x.evil.example", "null"]) expect((await call("star", { id: "9001", on: true }, { Origin })).status, Origin).toBe(403);
    const { fromThisSite } = await import("../src/lib/origin"), json = { "Content-Type": "application/json" };
    expect([fromThisSite(new Request("http://x/api", { headers: json })), fromThisSite(new Request("http://x/api", { headers: { ...json, Origin: "http://x" } })), fromThisSite(new Request("http://10.0.0.1/api", { headers: { ...json, Origin: "https://site.example", Host: "site.example" } }))]).toEqual([false, true, true]);
    expect((await call("star", { id: "9001", on: false }, { Origin: "http://x" })).status).toBe(200);
  });
  it("answers no question about a retracted paper, or about another report of a retracted trial", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "none"); // nothing is sent: both papers are refused before that
    vi.resetModules();
    const { POST } = await import("../src/app/api/papers/[id]/chat/route");
    const ask = async (id: string) => { const r = await POST(new Request(`http://x/api/papers/${id}/chat`, { method: "POST", headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin" }, body: JSON.stringify({ question: "What did it find?", history: [] }) }), { params: Promise.resolve({ id }) }); return [r.status, ((await r.json()) as { error: string }).error]; };
    session.id = "bo";
    await db.execute(sql`update papers set data = data || '{"retractedTrial": {"number": null, "report": "9005"}}'::jsonb where id = '9002'`);
    expect(await ask("9005")).toEqual([409, expect.stringMatching(/^This paper has been retracted/)]);
    expect(await ask("9002")).toEqual([409, expect.stringMatching(/^Another report of this trial has been retracted/)]);
    await db.execute(sql`update papers set data = data - 'retractedTrial' where id = '9002'`);
  });
  it("counts one star however often it is sent", async () => {
    session.id = "bo";
    await Promise.all(Array.from({ length: 6 }, () => call("star", { id: "9001", on: true })));
    expect((await rows()).s).toBe(1);
  });
  it("answers a flood of comments with 429", async () => {
    session.id = "evil";
    const flood = (n: number) => Promise.all(Array.from({ length: n }, () => call("comment", { paperId: "9002", body: "<script>alert(1)</script>" })));
    expect((await flood(4)).map((x) => x.status).sort()).toEqual([200, 200, 200, 429]); // three on the first day
    await db.execute(sql`delete from comments where user_id = 'evil'`);
    await db.execute(sql`update users set created_at = now() - interval '25 hours' where id = 'evil'`);
    expect((await flood(8)).map((x) => x.status).sort()).toEqual([200, 200, 200, 200, 200, 429, 429, 429]);
  });
  it("posts one text once, however often it is sent, and needs the id that makes this possible", async () => {
    session.id = "twice";
    const before = (await rows()).c as number, one = { paperId: "9003", body: "Once", draftId: "7d5a3f6e-2f0b-4a53-9b0e-0c8f3a1b2c3d" };
    const r = await Promise.all(Array.from({ length: 8 }, () => call("comment", one)));
    expect([new Set(r.map((x) => x.status)), new Set(r.map((x) => x.id)).size, (await rows()).c]).toEqual([new Set([200]), 1, before + 1]);
    session.id = "other"; // someone else's id is not theirs
    expect((await call("comment", one)).id).not.toBe(r[0].id);
    expect(await call("comment", { paperId: "9003", body: "Once", draftId: undefined })).toMatchObject({ status: 400 });
  });
  it("keeps a suspension when the reader deletes their data and signs up again", async () => {
    const { getViewer } = await import("../src/lib/viewer");
    await db.execute(sql`delete from suspended_emails`);
    session.id = "banned";
    await call("comment", { paperId: "9003", body: "Spam" });
    session.id = "owner"; await call("suspend", { id: "banned", on: true });
    session.id = "banned"; expect(await call("erase-me", {})).toMatchObject({ status: 200 });
    expect((await db.execute(sql`select key from suspended_emails`)).rows).toEqual([{ key: "key of banned" }]);
    expect(await getViewer()).toMatchObject({ suspended: true });
    expect(await call("comment", { paperId: "9003", body: "Back" })).toMatchObject({ status: 403 });
    session.id = "owner"; expect(await call("suspend", { id: "banned", on: false })).toMatchObject({ status: 200 });
    session.id = "banned"; expect(await call("comment", { paperId: "9003", body: "Sorry" })).toMatchObject({ status: 200 });
    expect((await db.execute(sql`select count(*)::int n from suspended_emails`)).rows[0].n).toBe(0);
    await call("erase-me", {});
    expect((await db.execute(sql`select count(*)::int n from suspended_emails`)).rows[0].n).toBe(0); // an account in good standing leaves nothing
  });
  it("follows the page an old address leads to, under the id it has now", async () => {
    await db.execute(sql`insert into page_aliases (kind, id, target_id) values ('institution', 'old-beta', 'beta-hospital')`);
    session.id = "mover";
    const mine = async () => (await db.execute(sql`select target_id from follows where user_id = 'mover'`)).rows.map((r) => r.target_id);
    expect(await call("follow", { kind: "institution", id: "old-beta", on: true })).toMatchObject({ status: 200 });
    expect(await mine()).toEqual(["beta-hospital"]);
    expect(await call("follow", { kind: "institution", id: "nowhere", on: true })).toMatchObject({ status: 404 });
    expect(await call("follow", { kind: "institution", id: "old-beta", on: false })).toMatchObject({ status: 200 });
    expect(await mine()).toEqual([]);
  });
});

it("says accounts are unavailable when nothing is configured", async () => {
  vi.stubEnv("DATABASE_URL", ""); vi.stubEnv("DEV_LOGIN", "");
  vi.resetModules();
  const { POST } = await import("../src/app/api/social/[action]/route");
  for (const a of ["star", "follow", "comment"]) expect(await send(POST, a, {})).toMatchObject({ status: 503, error: expect.stringMatching(/not open yet/) });
});
