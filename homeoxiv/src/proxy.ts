import { NextResponse, type NextRequest } from "next/server";
import { authMiddleware } from "./auth/middleware";
import { policy } from "./lib/csp";

export default async function proxy(request: NextRequest) {
  // No address here holds a null byte, and the database refuses one.
  if (/%00/.test(request.url)) return new NextResponse("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });
  // Next reads the nonce from the request and puts it on its own scripts.
  const nonce = btoa(crypto.randomUUID()), csp = policy(nonce);
  request.headers.set("x-nonce", nonce);
  request.headers.set("content-security-policy", csp);
  const response = await authMiddleware(request);
  response.headers.set("Content-Security-Policy", csp);
  return response;
}
export const config = { matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)", "/(api|trpc)(.*)"] };
