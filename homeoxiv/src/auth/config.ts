import { db } from "../db";
import { neon } from "./neon";

/** Local sign-in without a provider, for development and tests. It cannot be on in a production build. */
export const devAuth = process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "1" && !neon;
/** Accounts need somewhere to store what people do as well as a way to sign in. */
export const accountsOpen = !!db && (!!neon || devAuth);
