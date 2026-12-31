import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { devAuth } from "@/auth/config";
import { googleEnabled } from "@/auth/neon";
import { unconfirmedEmail } from "@/auth/session";
import { ConfirmForm, SignInForm, SignOut } from "@/auth/ui";
import { Closed } from "@/components/closed";
import { known, localPath } from "@/lib/format";
import { canUseAccounts } from "@/lib/live";
import { one, type Search } from "@/lib/params";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const DONE: Record<string, { note?: string; error?: string }> = {
  confirmed: { note: "Your email address is confirmed. Sign in to continue." },
  reset: { note: "Your password is changed. Sign in with the new one." },
  "google-failed": { error: "Signing in with Google did not work. Try again, or use your email address." },
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<Search> }) {
  if (!(await canUseAccounts())) return <Closed title="Sign in" />;
  const q = await searchParams, to = localPath(one(q.redirect_url));
  if (devAuth) redirect(`/dev-login?to=${encodeURIComponent(to)}`);
  if (await getViewer()) redirect(to);
  const waiting = await unconfirmedEmail();
  return waiting ? <><ConfirmForm to={to} email={waiting} /><div className="flex justify-center"><SignOut label="Use a different address" /></div></> : <SignInForm to={to} google={googleEnabled} note={known(DONE, one(q.done))} />;
}
