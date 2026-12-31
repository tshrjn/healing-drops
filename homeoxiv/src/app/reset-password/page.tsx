import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { devAuth } from "@/auth/config";
import { AskResetForm, SetPasswordForm } from "@/auth/ui";
import { Closed } from "@/components/closed";
import { canUseAccounts } from "@/lib/live";
import { one, type Search } from "@/lib/params";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

/** Without a token it asks for an address. The emailed link comes back here with a token, or with an error once it has expired. */
export default async function ResetPassword({ searchParams }: { searchParams: Promise<Search> }) {
  if (!(await canUseAccounts())) return <Closed title="Reset your password" />;
  if (devAuth) redirect("/dev-login");
  const q = await searchParams, token = one(q.token);
  return token ? <SetPasswordForm token={token} /> : <AskResetForm expired={!!q.error} />;
}
