import { processAuthMiddleware } from "@neon/auth/server";
import { NextResponse, type NextRequest } from "next/server";
import { neon } from "./neon";

/**
 * Finishes a Google sign-in and renews the signed copy of the session. Every page is public, so it never sends anyone to sign in.
 * Someone who is signed out costs no call to the provider.
 */
export async function authMiddleware(request: NextRequest) {
  if (!neon) return NextResponse.next({ request: { headers: request.headers } });
  const r = await processAuthMiddleware({ request, pathname: "/", skipRoutes: ["/"], loginUrl: "/sign-in", baseUrl: neon.baseUrl, cookieSecret: neon.cookieSecret });
  const set = r.cookies ?? [];
  // The page being rendered must see the renewed copy too, or it would ask the provider a second time.
  for (const c of set) { const [, name, value] = /^([^=]+)=([^;]*)/.exec(c) ?? []; if (value) request.cookies.set(name, decodeURIComponent(value)); }
  const response = r.action === "redirect_oauth" ? NextResponse.redirect(r.redirectUrl) : NextResponse.next({ request: { headers: request.headers } });
  for (const c of set) response.headers.append("Set-Cookie", c);
  return response;
}
