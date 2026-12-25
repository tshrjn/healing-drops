import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { standIn } from "./stand-in";

const SITE = "https://site.test";
/** One browser: a cookie jar that Next's cookies() and headers() read and write. */
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ origin: "https://site.test", cookie: [...jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") }),
  cookies: async () => ({ getAll: () => [...jar].map(([name, value]) => ({ name, value })), get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined), delete: (n: string) => jar.delete(n), set: (n: string, v: string, o?: { maxAge?: number }) => (o?.maxAge === 0 ? jar.delete(n) : jar.set(n, v)) }),
}));
class Redirect extends Error { constructor(public to: string) { super(to); } }
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Redirect(to); } }));
vi.mock("../../src/db", () => ({ db: {} }));

const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const went = (p: Promise<unknown>) => p.then((s) => { throw new Error(`no redirect: ${JSON.stringify(s)}`); }, (e) => { if (e instanceof Redirect) return e.to; throw e; });
const PASSWORD = "correct horse battery";

describe.each([["required by the provider", true], ["not required by the provider", false]])("sign-in, with email confirmation %s", (_, confirm) => {
  let service: Awaited<ReturnType<typeof standIn>>, a: typeof import("../../src/auth/actions"), s: typeof import("../../src/auth/session"), m: typeof import("../../src/auth/middleware");
  const code = (to: string) => service.mail.findLast((x) => x.to === to && x.code)!.code!;
  const join = async (email: string, to = "/") => { await a.signUp({}, form({ name: "Ana", email, password: PASSWORD })); return went(a.confirmEmail({}, form({ email, code: code(email), to }))); };
  const wrong = (c: string) => String((Number(c) + 1) % 1_000_000).padStart(6, "0");

  beforeAll(async () => {
    service = await standIn({ site: SITE, confirm });
    vi.resetModules();
    vi.stubEnv("NEON_AUTH_BASE_URL", service.url);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE);
    vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "x".repeat(32));
    [a, s, m] = await Promise.all([import("../../src/auth/actions"), import("../../src/auth/session"), import("../../src/auth/middleware")]);
  });
  afterAll(() => service.close());
  beforeEach(() => jar.clear());

  it("does not count anyone as signed in until the address is confirmed", async () => {
    expect(await a.signUp({}, form({ name: "Ana", email: "ana@example.com", password: PASSWORD, to: "/paper/1" }))).toEqual({ step: "code", email: "ana@example.com" });
    expect(await s.sessionUser()).toBeNull();
    expect(await s.sessionUser(true)).toBeNull();
    expect(await a.signIn({}, form({ email: "ana@example.com", password: PASSWORD }))).toMatchObject({ step: "code", email: "ana@example.com" });
    expect(await s.sessionUser(true)).toBeNull();
    expect(await a.confirmEmail({}, form({ email: "ana@example.com", code: wrong(code("ana@example.com")) }))).toMatchObject({ step: "code", error: expect.stringContaining("wrong or has expired") });
    expect(await s.sessionUser(true)).toBeNull();
    expect(await went(a.confirmEmail({}, form({ email: "ana@example.com", code: code("ana@example.com"), to: "/paper/1" })))).toBe("/paper/1");
    for (const fresh of [false, true]) { const me = await s.sessionUser(fresh); expect(me?.id).toBeTruthy(); expect(await me!.profile()).toEqual({ name: "Ana", imageUrl: null }); }
  });
  it("signs out at once, and in again to the page the reader came from", async () => {
    await join("bo@example.com");
    expect(await went(a.signOut())).toBe("/");
    expect(await s.sessionUser()).toBeNull();
    expect(await a.signIn({}, form({ email: "bo@example.com", password: "not the password" }))).toMatchObject({ error: expect.stringContaining("do not match") });
    expect(await s.sessionUser()).toBeNull();
    expect(await went(a.signIn({}, form({ email: "bo@example.com", password: PASSWORD, to: "/author/a1?page=2" })))).toBe("/author/a1?page=2");
    expect(await s.sessionUser(true)).not.toBeNull();
    expect(await went(a.signIn({}, form({ email: "bo@example.com", password: PASSWORD, to: "//evil.example" })))).toBe("/");
  });
  it("refuses a write once the session has ended elsewhere, whatever the browser still holds", async () => {
    await join("cy@example.com");
    const kept = new Map(jar);
    await went(a.signOut());
    for (const [k, v] of kept) jar.set(k, v);
    expect(await s.sessionUser(true)).toBeNull();
  });
  it("ignores a session the browser made up or changed", async () => {
    await join("di@example.com");
    for (const [k, v] of [...jar]) if (k.endsWith("session_data")) jar.set(k, v.slice(0, -4) + "AAAA"); else if (k.endsWith("session_token")) jar.set(k, `x${v}`);
    expect(await s.sessionUser()).toBeNull();
    jar.clear(); jar.set("dev_user", "owner");
    expect(await s.sessionUser()).toBeNull();
  });
  it("resets a password from the emailed link, once", async () => {
    await join("ed@example.com"); await went(a.signOut());
    expect(await a.askReset({}, form({ email: "nobody@example.com" }))).toEqual({ step: "sent", email: "nobody@example.com" });
    expect(service.mail.some((x) => x.to === "nobody@example.com")).toBe(false);
    expect(await a.askReset({}, form({ email: "ed@example.com" }))).toEqual({ step: "sent", email: "ed@example.com" });
    const link = service.mail.findLast((x) => x.kind === "reset")!.url!;
    const back = new URL((await fetch(link, { redirect: "manual" })).headers.get("location")!);
    expect(back.origin + back.pathname).toBe(`${SITE}/reset-password`);
    const token = back.searchParams.get("token")!;
    expect(await a.setPassword({}, form({ token, password: "short" }))).toMatchObject({ error: expect.stringContaining("8 to 128") });
    expect(await went(a.setPassword({}, form({ token, password: "a different password" })))).toBe("/sign-in?done=reset");
    expect(await a.setPassword({}, form({ token, password: "a third password" }))).toMatchObject({ error: expect.stringContaining("expired or was already used") });
    expect(await a.signIn({}, form({ email: "ed@example.com", password: PASSWORD }))).toMatchObject({ error: expect.stringContaining("do not match") });
    expect(await went(a.signIn({}, form({ email: "ed@example.com", password: "a different password" })))).toBe("/");
  });
  it("renews the signed copy of the session for the page being rendered", async () => {
    await join("fi@example.com");
    const header = () => ({ headers: { cookie: [...jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") } });
    jar.delete("__Secure-neon-auth.local.session_data");
    const r = await m.authMiddleware(new NextRequest(`${SITE}/paper/1`, header()));
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toContain("local.session_data=");
    expect(r.headers.get("x-middleware-request-cookie")).toContain("local.session_data=");
    jar.clear();
    const out = await m.authMiddleware(new NextRequest(`${SITE}/library`));
    expect([out.status, out.headers.get("location")]).toEqual([200, null]);
  });
  it("deletes the sign-in", async () => {
    await join("gi@example.com");
    // The stand-in keeps people in memory, so this goes by way of the provider. api.test.ts has the database way.
    const db = { execute: () => Promise.reject(new Error("no such table")) } as unknown as Parameters<typeof s.deleteSignIn>[0];
    expect(await s.deleteSignIn(db, "gi")).toBe(true);
    expect(jar.size).toBe(0);
    expect(await a.signIn({}, form({ email: "gi@example.com", password: PASSWORD }))).toMatchObject({ error: expect.stringContaining("do not match") });
  });
  it("answers bad input without calling the provider", async () => {
    expect(await a.signUp({}, form({ name: "", email: "x@example.com", password: PASSWORD }))).toMatchObject({ error: expect.stringContaining("name") });
    expect(await a.signUp({}, form({ name: "me@example.com", email: "x@example.com", password: PASSWORD }))).toMatchObject({ error: expect.stringContaining("public") });
    expect(await a.signUp({}, form({ name: "Ana", email: "nope", password: PASSWORD }))).toMatchObject({ error: expect.stringContaining("email address") });
    expect(await a.signUp({}, form({ name: "Ana", email: "x@example.com", password: "short" }))).toMatchObject({ error: expect.stringContaining("8 to 128") });
  });
});

describe("sign-in that is not set up, or is down", () => {
  const load = async () => { vi.resetModules(); jar.clear(); return Promise.all([import("../../src/auth/config"), import("../../src/auth/actions"), import("../../src/auth/session"), import("../../src/auth/middleware")]); };
  it("stays closed without the variables, or with a secret that is too short", async () => {
    for (const [url, secret] of [["", ""], ["https://auth.test", ""], ["https://auth.test", "short"], ["", "x".repeat(32)]]) {
      vi.stubEnv("NEON_AUTH_BASE_URL", url); vi.stubEnv("NEON_AUTH_COOKIE_SECRET", secret);
      const [c, a, s, m] = await load();
      expect(c.accountsOpen).toBe(false);
      expect(await s.sessionUser(true)).toBeNull();
      expect(await a.signIn({}, form({ email: "ana@example.com", password: PASSWORD }))).toEqual({ error: "Accounts are not open yet." });
      expect((await m.authMiddleware(new NextRequest(`${SITE}/`))).status).toBe(200);
    }
  });
  it("tells an outage apart from being signed out", async () => {
    vi.stubEnv("NEON_AUTH_BASE_URL", "http://127.0.0.1:9/auth"); vi.stubEnv("NEON_AUTH_COOKIE_SECRET", "x".repeat(32));
    const [, a, s] = await load();
    jar.set("__Secure-neon-auth.session_token", "anything");
    expect(await s.sessionUser()).toBeNull();
    await expect(s.sessionUser(true)).rejects.toThrow("sign-in service");
    expect(await a.signIn({}, form({ email: "ana@example.com", password: PASSWORD }))).toMatchObject({ error: expect.stringContaining("not answering") });
    expect(await went(a.signOut())).toBe("/");
    expect(jar.size).toBe(0);
  });
});
