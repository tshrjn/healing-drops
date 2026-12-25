import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { connect, type Db } from "../../src/db";
import { standIn } from "./stand-in";

const SITE = "https://site.test", PASSWORD = "correct horse battery", base = process.env.TEST_DATABASE_URL;
const { jar, from } = vi.hoisted(() => ({ jar: new Map<string, string>(), from: { ip: "192.0.2.1", said: "" } }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ origin: "https://site.test", ...(from.ip && { "x-real-ip": from.ip }), "x-forwarded-for": from.said, cookie: [...jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") }),
  cookies: async () => ({ getAll: () => [...jar].map(([name, value]) => ({ name, value })), get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined), delete: (n: string) => jar.delete(n), set: (n: string, v: string, o?: { maxAge?: number }) => (o?.maxAge === 0 ? jar.delete(n) : jar.set(n, v)) }),
}));
class Redirect extends Error { constructor(public to: string) { super(to); } }
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Redirect(to); } }));

const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const went = (p: Promise<unknown>) => p.then((s) => { throw new Error(`no redirect: ${JSON.stringify(s)}`); }, (e) => { if (e instanceof Redirect) return e.to; throw e; });

describe.skipIf(!base)("how often one person can try", () => {
  let service: Awaited<ReturnType<typeof standIn>>, a: typeof import("../../src/auth/actions"), db: Db;
  const mailTo = (email: string) => service.mail.filter((m) => m.to === email), code = (email: string) => mailTo(email).findLast((m) => m.code)!.code!;
  const join = async (email: string) => { await a.signUp({}, form({ name: "Ana", email, password: PASSWORD })); expect(await went(a.confirmEmail({}, form({ email, code: code(email) })))).toBe("/"); jar.clear(); };
  const signIn = (email: string, password = PASSWORD) => a.signIn({}, form({ email, password }));

  beforeAll(async () => {
    const url = new URL(base!), name = `${url.pathname.slice(1)}_limits`, admin = connect(base!);
    await admin.execute(sql`drop database if exists ${sql.identifier(name)}`);
    await admin.execute(sql`create database ${sql.identifier(name)}`);
    url.pathname = `/${name}`;
    await migrate(connect(url.toString()), { migrationsFolder: "drizzle" });
    service = await standIn({ site: SITE });
    vi.stubEnv("DATABASE_URL", url.toString()); vi.stubEnv("NEON_AUTH_BASE_URL", service.url); vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE); vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "x".repeat(32));
    delete (globalThis as { homeoxivDb?: unknown }).homeoxivDb;
    vi.resetModules();
    a = await import("../../src/auth/actions");
    db = (await import("../../src/db")).db!;
  });
  afterAll(() => service?.close());
  beforeEach(async () => { jar.clear(); from.ip = "192.0.2.1"; await db.execute(sql`delete from sign_in_limits`); });

  it("sends one code when someone signs in before confirming, not two", async () => {
    await a.signUp({}, form({ name: "Ana", email: "one@example.com", password: PASSWORD }));
    expect(mailTo("one@example.com")).toHaveLength(1);
    expect(await signIn("one@example.com")).toMatchObject({ step: "code", note: expect.stringContaining("we sent you a code") });
    expect(mailTo("one@example.com")).toHaveLength(2);
    expect(await went(a.confirmEmail({}, form({ email: "one@example.com", code: code("one@example.com") })))).toBe("/");
  });
  it("sends five codes an hour to one address, however they are asked for, and lets the last one be used", async () => {
    const email = "five@example.com", again = () => a.confirmEmail({}, form({ email, again: "1" }));
    await a.signUp({}, form({ name: "Ana", email, password: PASSWORD }));
    await signIn(email); await again(); await signIn(email);
    expect(await again()).toMatchObject({ note: "We sent a new code." });
    expect(mailTo(email)).toHaveLength(5);
    from.ip = "192.0.2.77"; // another place makes no difference
    expect(await again()).toMatchObject({ step: "code", error: expect.stringContaining("in an hour") });
    expect(await signIn(email)).toMatchObject({ step: "code", error: expect.stringContaining("in an hour") });
    expect(await a.askReset({}, form({ email }))).toMatchObject({ error: expect.stringContaining("in an hour") });
    expect(mailTo(email)).toHaveLength(5);
    expect(await went(a.confirmEmail({}, form({ email, code: code(email) })))).toBe("/");
    jar.clear();
    expect(await went(signIn(email))).toBe("/"); // a confirmed account needs no code
  });
  it("allows ten wrong passwords in 15 minutes from one place, and does not lock the owner out", async () => {
    await join("ten@example.com");
    for (let i = 0; i < 10; i++) expect(await signIn("ten@example.com", `wrong ${i}`)).toMatchObject({ error: expect.stringContaining("do not match") });
    expect(await signIn("ten@example.com")).toMatchObject({ error: expect.stringContaining("Too many tries") }); // even with the right one
    from.ip = "192.0.2.2";
    expect(await went(signIn("ten@example.com"))).toBe("/");
    from.ip = "192.0.2.1"; jar.clear();
    await db.execute(sql`update sign_in_limits set since = now() - interval '16 minutes'`);
    expect(await went(signIn("ten@example.com"))).toBe("/");
  });
  it("gives the tries back after the right password, and stops one place from trying many addresses", async () => {
    await join("back@example.com");
    for (let round = 0; round < 2; round++) { for (let i = 0; i < 9; i++) await signIn("back@example.com", "wrong one"); expect(await went(signIn("back@example.com"))).toBe("/"); jar.clear(); }
    await db.execute(sql`delete from sign_in_limits`);
    for (let i = 0; i < 60; i++) expect(await signIn(`x${i}@example.com`, "wrong one")).toMatchObject({ error: expect.stringContaining("do not match") });
    expect(await signIn("back@example.com")).toMatchObject({ error: expect.stringContaining("Too many tries") });
  }, 20_000);
  it("takes the place from the platform alone, not from what a visitor claims", async () => {
    await join("claims@example.com");
    for (const real of ["192.0.2.1", ""]) {
      from.ip = real; await db.execute(sql`delete from sign_in_limits`);
      for (let i = 0; i < 10; i++) { from.said = `198.51.100.${i}, 192.0.2.1`; await signIn("claims@example.com", "wrong one"); }
      from.said = "203.0.113.9"; // an eleventh made-up address does not start the count again
      expect(await signIn("claims@example.com")).toMatchObject({ error: expect.stringContaining("Too many tries") });
    }
    from.said = "";
  });
  it("keeps no address, and forgets every count after a day", async () => {
    await signIn("secret@example.com", "wrong one");
    const kept = JSON.stringify((await db.execute(sql`select * from sign_in_limits`)).rows);
    expect(kept).toMatch(/sign-in/); expect(kept).not.toMatch(/secret|example|192\.0/);
    await db.execute(sql`update sign_in_limits set since = now() - interval '25 hours'`);
    await signIn("other@example.com", "wrong one");
    expect((await db.execute(sql`select count(*)::int n from sign_in_limits where since < now() - interval '1 day'`)).rows[0].n).toBe(0);
  });
  it("allows 300 searches in five minutes and 60 files in ten from one place, and counts nothing else", async () => {
    const { tooMany } = await import("../../src/auth/limits"), ask = (path: string, ip = "192.0.2.9") => tooMany(new URL(path, SITE), new Headers(ip ? { "x-real-ip": ip } : {}));
    for (let i = 0; i < 3; i++) for (const path of ["/", "/paper/9001", "/search", "/search?q=%20", "/api/suggest?q=arnica", "/topic/skin?study=rct"]) expect(await ask(path)).toBeNull();
    expect((await db.execute(sql`select 1 from sign_in_limits`)).rows).toEqual([]);
    for (const path of ["/search?q=arnica", "/topic/skin?q=arnica"]) expect(await ask(path)).toBeNull();
    await db.execute(sql`update sign_in_limits set count = 299`);
    expect([await ask("/search?q=arnica"), await ask("/search?q=other"), await ask("/export?as=bib&q=arnica"), await ask("/search?q=arnica", "192.0.2.10"), await ask("/search?q=arnica", "")]).toEqual([null, 300, null, null, null]);
    for (let i = 0; i < 59; i++) expect(await ask("/export?as=bib")).toBeNull();
    expect(await ask("/export?as=ris")).toBe(600);
    expect(JSON.stringify((await db.execute(sql`select * from sign_in_limits`)).rows)).not.toMatch(/arnica|192\.0/);
    // The page says so in words, and when to come back.
    const { default: proxy } = await import("../../src/proxy"), { NextRequest } = await import("next/server"), page = await proxy(new NextRequest(`${SITE}/search?q=again`, { headers: { "x-real-ip": "192.0.2.9" } }));
    expect([page.status, page.headers.get("retry-after"), await page.text()]).toEqual([429, "300", expect.stringContaining("Too many searches from your network")]);
  });
  it("knows a suspended address again however it is written, and keeps only a code of it", async () => {
    const { suspendedKey, keyed } = await import("../../src/auth/keyed");
    expect(new Set(["Ana.Example@gmail.com", " anaexample+two@GMAIL.com", "ana.example@googlemail.com"].map(suspendedKey)).size).toBe(1);
    expect(suspendedKey("ana+x@example.com")).toBe(suspendedKey("ana@example.com"));
    expect(suspendedKey("ana.b@example.com")).not.toBe(suspendedKey("anab@example.com")); // only Gmail ignores dots
    expect(suspendedKey("ana@example.com")).toMatch(/^[\w-]{43}$/);
    expect(keyed("limits", "ana@example.com")).not.toBe(suspendedKey("ana@example.com"));
  });
});
