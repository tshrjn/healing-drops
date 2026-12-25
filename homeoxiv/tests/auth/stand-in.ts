import { createServer, type Server } from "node:http";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { toNodeHandler } from "better-auth/node";
import { emailOTP } from "better-auth/plugins";

export type Mail = { to: string; kind: string; code?: string; url?: string };

/**
 * A Better Auth server set up the way Neon runs one, for tests and local development. It keeps everything in memory and sends no email.
 * GET /mail lists what would have been sent. It is not Neon: Google sign-in, Neon's own limits and its console settings are not imitated.
 */
export async function standIn({ port = 0, site, confirm = true }: { port?: number; site: string; confirm?: boolean }): Promise<{ url: string; mail: Mail[]; close: () => Promise<void>; server: Server }> {
  const mail: Mail[] = [];
  let handler: ReturnType<typeof toNodeHandler> | undefined;
  const server = createServer((req, res) => {
    if (req.url === "/mail") return void res.setHeader("content-type", "application/json").end(JSON.stringify(mail));
    void handler?.(req, res);
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/neondb/auth`;
  const auth = betterAuth({
    baseURL: url, basePath: "/neondb/auth", secret: "stand-in-only-stand-in-only-stand-in", trustedOrigins: [site], telemetry: { enabled: false }, logger: { disabled: true },
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    advanced: { cookiePrefix: "neon-auth", useSecureCookies: true },
    rateLimit: { enabled: false },
    emailAndPassword: { enabled: true, requireEmailVerification: confirm, sendResetPassword: async ({ user, url }) => void mail.push({ to: user.email, kind: "reset", url }) },
    emailVerification: { autoSignInAfterVerification: true, sendOnSignIn: true },
    user: { deleteUser: { enabled: true } },
    plugins: [emailOTP({ overrideDefaultEmailVerification: true, sendVerificationOnSignUp: confirm, sendVerificationOTP: async ({ email, otp, type }) => void mail.push({ to: email, kind: type, code: otp }) })],
  });
  handler = toNodeHandler(auth);
  return { url, mail, server, close: () => new Promise((done) => { server.closeAllConnections(); server.close(() => done()); }) };
}
