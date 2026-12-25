import { NextResponse, type NextRequest } from "next/server";
import { authMiddleware } from "./auth/middleware";
import { policy } from "./lib/csp";

/** Whether an address can name anything here. Half a letter cannot be decoded, and the database refuses a null byte. */
const sound = (url: string) => { try { return !/%00/.test(url) && !!decodeURIComponent(new URL(url).pathname); } catch { return false; } };

export default async function proxy(request: NextRequest) {
  if (!sound(request.url)) return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  // Next reads the nonce from the request and puts it on its own scripts.
  const nonce = btoa(crypto.randomUUID()), csp = policy(nonce);
  request.headers.set("x-nonce", nonce);
  request.headers.set("content-security-policy", csp);
  const response = await authMiddleware(request);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}
// Everything but the build's own files and the few in public/. A name that only looks like a file, such as /paper/x.jpg, is a page.
export const config = { matcher: ["/((?!_next/static/|_next/image|pdfjs/|logo-mark\\.svg$|icon\\.svg$|favicon\\.ico$).*)"] };
