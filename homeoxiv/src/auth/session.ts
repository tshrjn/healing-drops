import { sql } from "drizzle-orm";
import { cookies } from "next/headers";
import type { Db } from "../db";
import { accountsOpen } from "./config";
import { suspendedKey } from "./keyed";
import { auth } from "./neon";

export type SessionUser = { id: string; /** The address as a code, never the address itself. */ emailKey: () => string; profile: () => Promise<{ name: string | null; imageUrl: string | null }> };

/** `fresh` asks the provider, so a session ended elsewhere stops at once. Otherwise a signed copy up to five minutes old is enough. */
async function current(fresh: boolean) {
  const { data, error } = await auth!.getSession(fresh ? { query: { disableCookieCache: "true" } } : undefined);
  // An outage is not the same as being signed out. A write has to say so. A page can still be read.
  if (error && (error.status ?? 500) >= 500) { if (fresh) throw new Error(`sign-in service: ${error.message}`); console.error("sign-in service", error.message); }
  return data?.user ?? null;
}

/** The signed-in person, from the session alone. Nothing a request says about who it is from is ever used. An address nobody confirmed does not count. */
export async function sessionUser(fresh = false): Promise<SessionUser | null> {
  if (!accountsOpen) return null;
  if (auth) {
    const u = await current(fresh);
    return u?.emailVerified ? { id: u.id, emailKey: () => suspendedKey(u.email), profile: async () => ({ name: u.name || null, imageUrl: u.image ?? null }) } : null;
  }
  const name = (await cookies()).get("dev_user")?.value;
  return name ? { id: `dev_${name}`, emailKey: () => suspendedKey(`${name}@dev`), profile: async () => ({ name, imageUrl: null }) } : null;
}

/** The address still to be confirmed, when someone has signed in without confirming it. */
export async function unconfirmedEmail(): Promise<string | null> {
  const u = accountsOpen && auth ? await current(false) : null;
  return u && !u.emailVerified ? u.email : null;
}

/** Signs this browser out, whether or not the provider can be reached. */
export async function forgetSession() {
  const jar = await cookies();
  for (const { name } of jar.getAll()) if (name.startsWith("__Secure-neon-auth") || name === "dev_user") jar.set(name, "", { path: "/", maxAge: 0, secure: name !== "dev_user", httpOnly: true });
}

/**
 * Deletes the sign-in itself: the name, email address, password and sessions. The provider keeps them in this database, and its
 * own call for this is switched off on the managed service, so the row is deleted here. False when neither way worked.
 * `id` must come from a session that was checked with `fresh`.
 */
export async function deleteSignIn(db: Db, id: string): Promise<boolean> {
  if (auth) {
    const here = await db.execute(sql`delete from neon_auth."user" where id::text = ${id} returning id`).then((r) => r.rows.length > 0, (e) => { console.error("could not delete a sign-in from the database", e.code ?? e.cause?.code); return false; });
    if (!here) {
      const { error } = await auth.deleteUser({}).catch(() => ({ error: { status: 0, code: "unreachable" } }));
      if (error) { console.error("could not delete a sign-in", error.status, error.code); return false; }
    }
  }
  await forgetSession();
  return true;
}

/** True when this sign-in has been deleted. A signed copy of the session, on another device, outlives it by up to five minutes. */
export async function signInGone(db: Db, id: string): Promise<boolean> {
  if (!auth) return false;
  // Where the table cannot be read, as with the local stand-in, the session is taken at its word.
  return db.execute(sql`select 1 from neon_auth."user" where id::text = ${id}`).then((r) => !r.rows.length, () => false);
}
