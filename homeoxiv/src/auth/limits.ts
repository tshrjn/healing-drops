import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { answers, db, type Db } from "../db";
import { signInLimits } from "../db/schema";
import { keyed } from "./keyed";
import { neon } from "./neon";

/**
 * How many tries in how many minutes. The first of each pair is for one email address, or one address from one place, and stops
 * guessing at a password. The second is for one place, whatever address is tried. It is higher, because a clinic can share one.
 */
const LIMITS = {
  "sign-in": [10, 15], "sign-in-place": [60, 15], code: [5, 60], "code-place": [30, 60], unconfirmed: [5, 60],
  // For one place, and far above what people do: a search every second for five minutes, and six files a minute for ten.
  search: [300, 5], export: [60, 10],
} as const satisfies Record<string, readonly [number, number]>;
type Action = keyof typeof LIMITS;

/**
 * The network address of the request, from the header that Vercel sets itself and a visitor cannot. Anyone can write the first
 * address of x-forwarded-for, so it is not read. Without an address only the count for each email holds. A home often has a whole /64 of IPv6.
 */
const placeOf = (h: Headers): string | null => {
  const ip = h.get("x-real-ip")?.trim();
  return ip ? (ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip) : null;
};
const place = async () => placeOf(await headers());
/** Neither address is stored. */
const hashed = (s: string) => keyed("limits", s);

const row = (action: Action, who: string) => and(eq(signInLimits.key, hashed(who)), eq(signInLimits.action, action));
/** If the count cannot be kept, sign-in still works: the provider has limits of its own. */
const counted = async <T,>(run: (d: Db) => Promise<T>, otherwise: T): Promise<T> => { try { return await run(db!); } catch (e) { console.error("tries could not be counted", (e as { cause?: { code?: string } }).cause?.code ?? e); return otherwise; } };

/** Counts one try and says whether it is allowed. */
const take = (action: Action, who: string) => counted(async (d) => {
  const [most, minutes] = LIMITS[action], old = sql`${signInLimits.since} < now() - make_interval(mins => ${minutes}::int)`;
  const [{ n }] = await d.insert(signInLimits).values({ key: hashed(who), action })
    .onConflictDoUpdate({ target: [signInLimits.key, signInLimits.action], set: { count: sql`case when ${old} then 1 else ${signInLimits.count} + 1 end`, since: sql`case when ${old} then now() else ${signInLimits.since} end` } }).returning({ n: signInLimits.count });
  if (n === 1) await d.delete(signInLimits).where(sql`${signInLimits.since} < now() - interval '1 day'`);
  return n <= most;
}, true);
/** How many tries the current window holds. */
const used = (action: Action, who: string) => counted(async (d) => (await d.select({ n: signInLimits.count }).from(signInLimits).where(and(row(action, who), sql`${signInLimits.since} >= now() - make_interval(mins => ${LIMITS[action][1]}::int)`)))[0]?.n ?? 0, 0);
const forget = (action: Action, who: string) => counted(async (d) => { await d.delete(signInLimits).where(row(action, who)); }, undefined);
const at = (email: string, ip: string | null) => `${email.toLowerCase()} ${ip ?? ""}`;

/** One try at a password. The right one gives the tries back. */
export async function maySignIn(email: string): Promise<boolean> {
  const ip = await place();
  return (await take("sign-in", at(email, ip))) && (!ip || (await take("sign-in-place", ip)));
}
export const signedIn = async (email: string) => forget("sign-in", at(email, await place()));

/** Counts one email with a code or a link in it, and says whether it may be sent. */
export async function maySend(email: string): Promise<boolean> {
  const ip = await place();
  return (await take("code", email.toLowerCase())) && (!ip || (await take("code-place", ip)));
}
/** Whether the next one would be refused, without counting it. */
export async function mailSpent(email: string): Promise<boolean> {
  const ip = await place();
  return (await used("code", email.toLowerCase())) >= LIMITS.code[0] || (!!ip && (await used("code-place", ip)) >= LIMITS["code-place"][0]);
}
/**
 * The provider sends a code of its own whenever someone signs in to an account that is not confirmed yet, so the only way to stop
 * a flood is not to ask it. Only the right password gets this far, so nobody can use it to lock another reader out.
 */
export const unconfirmed = { note: (email: string) => take("unconfirmed", email.toLowerCase()), known: async (email: string) => (await used("unconfirmed", email.toLowerCase())) > 0, over: (email: string) => forget("unconfirmed", email.toLowerCase()) };

/** What costs the most to answer, when anybody can ask for it without an account: words to look for, in any list, and the file of a list. */
const heavy = (url: URL): "search" | "export" | null => (url.pathname === "/export" ? "export" : url.searchParams.get("q")?.trim() && !url.pathname.startsWith("/api/") ? "search" : null);
/**
 * Counts a search or a file, and says after how many seconds to come back when it is one too many. The proxy asks before the page is made, so what
 * the site has kept from a moment ago counts as well. Without the site's own secret an address could be guessed from its code, so nothing is counted.
 */
export async function tooMany(url: URL, h: Headers): Promise<number | null> {
  const what = heavy(url), ip = what && neon && placeOf(h);
  return what && ip && (await answers()) && !(await take(what, ip)) ? LIMITS[what][1] * 60 : null;
}
