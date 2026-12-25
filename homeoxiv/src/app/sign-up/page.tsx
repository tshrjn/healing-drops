import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { devAuth } from "@/auth/config";
import { googleEnabled } from "@/auth/neon";
import { SignUpForm } from "@/auth/ui";
import { Closed } from "@/components/closed";
import { localPath } from "@/lib/format";
import { canUseAccounts } from "@/lib/live";
import { one, type Search } from "@/lib/params";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<Search> }) {
  if (!(await canUseAccounts())) return <Closed title="Create an account" />;
  if (devAuth) redirect("/dev-login");
  const to = localPath(one((await searchParams).redirect_url));
  if (await getViewer()) redirect(to);
  return <SignUpForm to={to} google={googleEnabled} />;
}
