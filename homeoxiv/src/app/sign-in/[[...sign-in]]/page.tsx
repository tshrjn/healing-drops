import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accountsOpen, devAuth } from "@/auth/config";
import { SignInForm } from "@/auth/ui";
import { Closed } from "@/components/closed";
import { localPath } from "@/lib/format";
import type { Search } from "@/lib/params";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Search> }) {
  if (!accountsOpen) return <Closed title="Sign in" />;
  if (devAuth) redirect(`/dev-login?to=${encodeURIComponent(localPath([(await searchParams).redirect_url].flat()[0]))}`);
  return <div className="flex flex-col items-center gap-6 py-12"><SignInForm /><p className="max-w-sm text-center text-sm text-muted">You need an account only to star, follow and comment. Reading and searching are open to everyone.</p></div>;
}
