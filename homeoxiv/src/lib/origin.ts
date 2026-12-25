import { BRAND } from "./brand";

/** Addresses this site is served from. A link in an email or a return from Google goes to one of these and nowhere else. */
const on = (host: string | undefined) => (host ? [`https://${host}`] : []);
const ORIGINS = [new URL(BRAND.url).origin, ...on(process.env.VERCEL_PROJECT_PRODUCTION_URL), ...on(process.env.VERCEL_BRANCH_URL), ...on(process.env.VERCEL_URL)];
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
export const siteOrigin = (claimed: string | null) => (claimed && (ORIGINS.includes(claimed) || (!process.env.VERCEL && LOCAL.test(claimed))) ? claimed : ORIGINS[0]);

/** Older browsers do not say how the page that asks is related to this site, but every browser names it. Its host has to be the one that was asked, which another site cannot change. */
const sameHost = (req: Request) => { try { return new URL(req.headers.get("origin") ?? "").host === (req.headers.get("host") ?? new URL(req.url).host); } catch { return false; } };
/** A JSON body cannot be sent from another site without a CORS check, which this site never grants. */
export function fromThisSite(req: Request): boolean {
  const from = req.headers.get("sec-fetch-site");
  return (from ? from === "same-origin" : sameHost(req)) && !!req.headers.get("content-type")?.startsWith("application/json");
}
/** Postgres cannot store a null byte, and nobody types one. */
export const readBody = async (req: Request): Promise<unknown> => { try { return JSON.parse(await req.text(), (_, v) => (typeof v === "string" ? v.replaceAll("\0", "") : v)); } catch { return null; } };
