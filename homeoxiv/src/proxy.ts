import { NextResponse, type NextRequest } from "next/server";
import { tooMany } from "./auth/limits";
import { authMiddleware } from "./auth/middleware";
import { BRAND } from "./lib/brand";
import { policy } from "./lib/csp";

/** Whether an address can name anything here. Half a letter cannot be decoded, and the database refuses a null byte. */
const sound = (url: string) => { try { return !/%00/.test(url) && !!decodeURIComponent(new URL(url).pathname); } catch { return false; } };

/** Made here, because the pages of the site are what has been asked for too often. */
const SLOWER = `<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Too many searches | ${BRAND.name}</title><style>:root{color-scheme:light dark}body{font:1rem/1.6 system-ui,sans-serif;max-width:34rem;margin:4rem auto;padding:0 1rem}h1{font-size:1.5rem;line-height:1.3}</style><h1>Too many searches from your network</h1><p>Searches and downloads are counted for each network, and yours has asked for very many in a short time. Wait a few minutes and reload this page. Everything else on the site can still be read.</p><p><a href="/">Back to the newest papers</a></p></html>`;

export default async function proxy(request: NextRequest) {
  if (!sound(request.url)) return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  const wait = await tooMany(request.nextUrl, request.headers);
  if (wait) return new NextResponse(SLOWER, { status: 429, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Retry-After": String(wait), "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } });
  // Next reads the nonce from the request and puts it on its own scripts.
  const nonce = btoa(crypto.randomUUID()), csp = policy(nonce);
  request.headers.set("x-nonce", nonce);
  request.headers.set("content-security-policy", csp);
  const response = await authMiddleware(request);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}
// Everything but the build's own files and the few in public/, the chapters of the repertory included. A name that only looks like a file, such as /paper/x.jpg, is a page.
export const config = { matcher: ["/((?!_next/static/|_next/image|reference/repertory/|pdfjs/|logo-mark\\.svg$|icon\\.svg$|favicon\\.ico$).*)"] };
