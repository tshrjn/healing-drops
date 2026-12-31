import { cache } from "react";
import { accountsOpen } from "../auth/config";
import { answers, db, type Db } from "../db";

/** The database, or null when there is none or it does not answer. Asked once for each page, so that all of a page agrees. */
export const liveDb = cache(async (): Promise<Db | null> => (db && (await answers()) ? db : null));
/** True when there is a database and it does not answer. What readers wrote and counted is unknown then, which is not the same as none. */
export const isAway = cache(async (): Promise<boolean> => !!db && !(await liveDb()));
/** Whether an account can be used now. */
export const canUseAccounts = cache(async (): Promise<boolean> => accountsOpen && !!(await liveDb()));

/** Said by every request that needs an account or stores something. */
export const AWAY = "Accounts and comments cannot be reached right now, so nothing was saved. Try again in a few minutes.";
