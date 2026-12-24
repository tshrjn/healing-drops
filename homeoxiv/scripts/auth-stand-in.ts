/* Runs the stand-in sign-in service for local development: npm run auth:local, then see README.md. */
import { standIn } from "../tests/auth/stand-in";

const site = process.argv[2] ?? "http://localhost:3000";
const { url } = await standIn({ port: 4100, site, confirm: process.env.CONFIRM !== "0" });
console.log(`NEON_AUTH_BASE_URL=${url}\nEmails that would have been sent: ${new URL("/mail", url)}\nAccepts requests from ${site}`);
