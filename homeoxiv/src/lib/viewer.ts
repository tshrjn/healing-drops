import { cache } from "react";
import { sessionUser } from "../auth/session";
import { db } from "../db";
import { adminIds } from "./env";
import { ensureUser } from "./social";

export type Viewer = { id: string; name: string; handle: string; isAdmin: boolean };

/** The signed-in reader, or null. Looked up once per page. A write passes `fresh`, which asks the sign-in service again. */
export const getViewer = cache(async (fresh = false): Promise<Viewer | null> => {
  const who = await sessionUser(fresh);
  if (!db || !who) return null;
  const u = await ensureUser(db, who.id, who.profile);
  return { id: u.id, name: u.name, handle: u.handle, isAdmin: adminIds.has(u.id) };
});
