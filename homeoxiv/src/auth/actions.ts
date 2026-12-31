"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { nameProblem, tidyName } from "@/lib/display-name";
import { localPath, signInPath } from "@/lib/format";
import { siteOrigin } from "@/lib/origin";
import { accountsOpen } from "./config";
import { mailSpent, maySend, maySignIn, signedIn, unconfirmed } from "./limits";
import { auth, googleEnabled } from "./neon";
import { forgetSession } from "./session";

/** `code` means the form should ask for the code sent to `email`. */
export type FormState = { error?: string; note?: string; email?: string; name?: string; step?: "code" | "sent" };
type Problem = { status?: number; code?: string; message?: string } | null;

const email = z.email().max(254), password = z.string().min(8).max(128);
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const to = (f: FormData) => localPath(text(f, "to"));
const CLOSED: FormState = { error: "Accounts are not open yet." };
const TOO_MANY = "Too many tries to sign in. Wait 15 minutes, then try again, or reset your password.";
const MAIL_SPENT = "We have sent as many emails as we send in an hour. Use the last one, or try again in an hour.";
const BAD_EMAIL = "Enter an email address, such as name@example.com.", BAD_PASSWORD = "Use a password of 8 to 128 characters.";

function explain(e: Problem, otherwise: string): string {
  if (e?.status === 429 || /too many/i.test(e?.message ?? "")) return "Too many tries. Wait a few minutes, then try again.";
  if ((e?.status ?? 0) >= 500) return "The sign-in service is not answering. Try again in a moment.";
  if (/origin/i.test(e?.message ?? "")) { console.error("sign-in: this address is not on the provider's list of trusted domains"); return "Sign-in is not set up for this web address yet."; }
  return otherwise;
}
/** Sends one code. Returns what went wrong, or undefined. */
async function sendCode(address: string): Promise<string | undefined> {
  if (!(await maySend(address))) return MAIL_SPENT;
  const { error } = await auth!.emailOtp.sendVerificationOtp({ email: address, type: "email-verification" });
  return error ? explain(error as Problem, "We could not send a code. Try again.") : undefined;
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!auth || !accountsOpen) return CLOSED;
  const address = email.safeParse(text(form, "email")), secret = String(form.get("password") ?? "");
  if (!address.success) return { error: BAD_EMAIL, email: text(form, "email") };
  if (!(await maySignIn(address.data))) return { email: address.data, error: TOO_MANY };
  if ((await unconfirmed.known(address.data)) && (await mailSpent(address.data))) return { step: "code", email: address.data, error: MAIL_SPENT };
  const { data, error } = await auth.signIn.email({ email: address.data, password: secret });
  if (error && error.code !== "email_not_confirmed") return { email: address.data, error: explain(error, "That email address and password do not match an account.") };
  const SENT: FormState = { step: "code", email: address.data, note: "Your email address is not confirmed yet, so we sent you a code." };
  // The provider refuses the sign-in and has already sent a code itself. A second one would make the first useless.
  if (error) { await Promise.all([unconfirmed.note(address.data), maySend(address.data)]); return SENT; }
  if (!data.user.emailVerified) { const failed = await sendCode(address.data); return failed ? { ...SENT, note: undefined, error: failed } : SENT; }
  await signedIn(address.data);
  redirect(to(form));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!auth || !accountsOpen) return CLOSED;
  const name = tidyName(text(form, "name")), address = email.safeParse(text(form, "email")), secret = password.safeParse(String(form.get("password") ?? ""));
  const back = { name, email: text(form, "email") };
  // It is checked again when the profile is made. Here the reader can still choose another name.
  const problem = nameProblem(name);
  if (problem) return { ...back, error: problem };
  if (!address.success) return { ...back, error: BAD_EMAIL };
  if (!secret.success) return { ...back, error: BAD_PASSWORD };
  if (await mailSpent(address.data)) return { ...back, error: MAIL_SPENT };
  const { data, error } = await auth.signUp.email({ name, email: address.data, password: secret.data });
  if (error) return { ...back, error: explain(error, /exist/.test(error.code ?? "") ? "There is already an account with that email address. Sign in, or reset your password." : /weak|pwned|compromised/i.test(`${error.code} ${error.message}`) ? "That password is easy to guess or has appeared in a data leak. Choose another." : "We could not create the account. Check what you entered and try again.") };
  // With confirmation switched on, the provider sends the code itself and gives no session until it is used.
  if (data.token && data.user.emailVerified) redirect(to(form));
  const failed = data.token ? await sendCode(address.data) : void (await maySend(address.data));
  return { step: "code", email: address.data, ...(failed && { error: failed }) };
}

export async function confirmEmail(_: FormState, form: FormData): Promise<FormState> {
  if (!auth || !accountsOpen) return CLOSED;
  const address = email.safeParse(text(form, "email")), otp = text(form, "code").replace(/\D/g, "");
  if (!address.success) return { error: BAD_EMAIL };
  const same: FormState = { step: "code", email: address.data };
  if (form.get("again")) { const failed = await sendCode(address.data); return failed ? { ...same, error: failed } : { ...same, note: "We sent a new code." }; }
  if (otp.length < 4) return { ...same, error: "Enter the code from the email." };
  const hadSession = (await headers()).get("cookie")?.includes("neon-auth.session_token");
  const { data, error } = await auth.emailOtp.verifyEmail({ email: address.data, otp });
  if (error) return { ...same, error: /too many attempts/i.test(error.message ?? "") ? "That code has been tried too many times. Send a new one." : explain(error, "That code is wrong or has expired. Check it, or send a new one.") };
  await unconfirmed.over(address.data);
  // The signed copy of the session still says the address is unconfirmed.
  if (!data.token) (await cookies()).set("__Secure-neon-auth.local.session_data", "", { path: "/", maxAge: 0, secure: true, httpOnly: true });
  redirect(data.token || hadSession ? to(form) : `${signInPath(to(form))}&done=confirmed`);
}

export async function askReset(_: FormState, form: FormData): Promise<FormState> {
  if (!auth || !accountsOpen) return CLOSED;
  const address = email.safeParse(text(form, "email"));
  if (!address.success) return { error: BAD_EMAIL, email: text(form, "email") };
  if (!(await maySend(address.data))) return { email: address.data, error: MAIL_SPENT };
  const { error } = await auth.requestPasswordReset({ email: address.data, redirectTo: `${siteOrigin((await headers()).get("origin"))}/reset-password` });
  // The same answer whether or not the address has an account.
  return error ? { email: address.data, error: explain(error, "We could not send the email. Try again.") } : { step: "sent", email: address.data };
}

export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  if (!auth || !accountsOpen) return CLOSED;
  const secret = password.safeParse(String(form.get("password") ?? ""));
  if (!secret.success) return { error: BAD_PASSWORD };
  const { error } = await auth.resetPassword({ newPassword: secret.data, token: text(form, "token") });
  if (error) return { error: explain(error, "This link has expired or was already used. Ask for a new one.") };
  redirect("/sign-in?done=reset");
}

export async function signInWithGoogle(form: FormData) {
  if (!auth || !googleEnabled || !accountsOpen) redirect("/sign-in");
  const origin = siteOrigin((await headers()).get("origin")), back = `${origin}${to(form)}`;
  const { data, error } = await auth.signIn.social({ provider: "google", callbackURL: back, errorCallbackURL: `${origin}/sign-in?done=google-failed` });
  redirect(error || !data.url ? "/sign-in?done=google-failed" : data.url);
}

export async function signOut() {
  await auth?.signOut().catch(() => {});
  await forgetSession();
  redirect("/");
}
