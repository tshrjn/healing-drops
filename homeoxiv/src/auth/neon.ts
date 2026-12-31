import { createNeonAuth } from "@neon/auth/next/server";

/*
 * All sign-in code lives in this folder. To change provider, replace these files and nothing else:
 *   neon.ts        the provider's client and its settings
 *   config.ts      whether sign-in is available
 *   session.ts     who is signed in, read on the server
 *   middleware.ts  what runs before each request
 *   limits.ts      how often one person can try a password or ask for a code
 *   keyed.ts       turns an address into a code that says nothing without the site's secret
 *   actions.ts     sign in, sign up, confirm an email address, reset a password, sign out
 *   ui.tsx         the forms and the account button
 */
const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim().replace(/\/+$/, ""), cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET ?? "";
/** The secret signs this site's own copy of the session. The provider's library refuses one under 32 characters. */
export const neon = baseUrl && cookieSecret.length >= 32 ? { baseUrl, cookieSecret } : null;
if (baseUrl && !neon) console.warn("NEON_AUTH_COOKIE_SECRET is missing or shorter than 32 characters, so sign-in is switched off.");

export const auth = neon && createNeonAuth({ baseUrl: neon.baseUrl, cookies: { secret: neon.cookieSecret } });
/** Off until the site has Google credentials of its own: the ones Neon supplies are for development. */
export const googleEnabled = !!neon && process.env.AUTH_GOOGLE === "1";
