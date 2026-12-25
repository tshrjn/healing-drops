import { cookies } from "next/headers";
import { accountsOpen } from "./config";
import { auth } from "./neon";

export type SessionUser = { id: string; profile: () => Promise<{ name: string | null; imageUrl: string | null }> };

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
    return u?.emailVerified ? { id: u.id, profile: async () => ({ name: u.name || null, imageUrl: u.image ?? null }) } : null;
  }
  const name = (await cookies()).get("dev_user")?.value;
  return name ? { id: `dev_${name}`, profile: async () => ({ name, imageUrl: null }) } : null;
}

/** The address still to be confirmed, when someone has signed in without confirming it. */
export async function unconfirmedEmail(): Promise<string | null> {
  const u = accountsOpen && auth ? await current(false) : null;
  return u && !u.emailVerified ? u.email : null;
}

/** Deletes the sign-in itself. False when the provider does not allow it. */
export async function deleteSignIn(): Promise<boolean> {
  if (!auth) return true;
  const { error } = await auth.deleteUser({});
  if (error) console.error("could not delete a sign-in", error.status, error.code);
  return !error;
}
