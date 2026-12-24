import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { accountsOpen, devAuth } from "@/auth/config";
import { SignUpForm } from "@/auth/ui";
import { Closed } from "@/components/closed";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignUpPage() {
  if (!accountsOpen) return <Closed title="Create an account" />;
  if (devAuth) redirect("/dev-login");
  return <div className="flex flex-col items-center gap-6 py-12"><SignUpForm /><p className="max-w-sm text-center text-sm text-muted">The name you choose is shown beside your comments. Your email address is never shown.</p></div>;
}
