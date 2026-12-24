import { db } from "../db";

/*
 * All sign-in code lives in this folder. To change provider, replace these files and nothing else:
 *   config.ts      whether sign-in is available
 *   session.ts     who is signed in, read on the server
 *   middleware.ts  what runs before each request
 *   ui.tsx         the sign-in and sign-up forms, the account button and sign-out
 */
export const clerkEnabled = !!(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
/** Local sign-in without a provider, for development and tests. It cannot be on in a production build. */
export const devAuth = process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "1" && !clerkEnabled;
/** Accounts need somewhere to store what people do as well as a way to sign in. */
export const accountsOpen = !!db && (clerkEnabled || devAuth);
