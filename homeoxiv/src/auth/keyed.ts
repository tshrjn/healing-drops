import { createHmac } from "node:crypto";
import { neon } from "./neon";

/** A code made with the site's own secret. Without that secret nobody can match it to the words it was made from. `use` keeps the codes of one table from being looked up in another. */
export const keyed = (use: string, words: string) => createHmac("sha256", `${use}:${neon?.cookieSecret}`).update(words).digest("base64url");

/** Two ways to write one inbox: capitals, a "+tag", and the dots that Gmail ignores. */
function inbox(email: string): string {
  const [, name, host] = /^([^@]*)@(.*)$/.exec(email.trim().toLowerCase()) ?? [], own = name?.replace(/(?<=.)\+.*$/, "");
  return own === undefined ? email : /^(?:gmail|googlemail)\.com$/.test(host) ? `${own.replaceAll(".", "")}@gmail.com` : `${own}@${host}`;
}
/** What is kept of the address of a suspended reader who deleted their data, so that the suspension holds when they sign up again. */
export const suspendedKey = (email: string) => keyed("suspended", inbox(email));
