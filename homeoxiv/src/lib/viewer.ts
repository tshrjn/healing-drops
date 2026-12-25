import { cache } from "react";
import { sessionUser, signInGone } from "../auth/session";
import { adminIds } from "./env";
import { liveDb } from "./live";
import { ensureUser } from "./social";

export type Viewer = { id: string; name: string; handle: string; isAdmin: boolean; /** By a moderator. They can read, and delete their data. */ suspended: boolean; /** A function, so that it cannot be sent to a browser by mistake. */ emailKey: () => string };

/** The signed-in reader, or null. Looked up once per page. A write passes `fresh`, which asks the sign-in service again. */
export const getViewer = cache(async (fresh = false): Promise<Viewer | null> => {
  const d = await liveDb();
  // Who is signed in is unknown then. A write has to say so, and a page can be read without knowing.
  if (!d) { if (fresh) throw new Error("the database does not answer"); return null; }
  const who = await sessionUser(fresh);
  if (!who) return null;
  // Without this, a second device still open after "Delete my data" would bring the account back.
  const u = await ensureUser(d, who.id, async () => ((await signInGone(d, who.id)) ? null : who.profile()), who.emailKey);
  return u && { id: u.id, name: u.name, handle: u.handle, isAdmin: adminIds.has(u.id), suspended: !!u.suspendedAt, emailKey: who.emailKey };
});
