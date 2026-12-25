import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { devAuth } from "@/auth/config";
import { localPath } from "@/lib/format";
import { getViewer } from "@/lib/viewer";
import { devSignIn } from "./actions";

export const metadata: Metadata = { title: "Development sign-in", robots: { index: false } };

/** Stands in for the real sign-in on a developer's machine. It does not exist in a production build. */
export default async function DevLogin({ searchParams }: { searchParams: Promise<{ to?: string | string[] }> }) {
  if (!devAuth) notFound();
  const { to } = await searchParams, me = await getViewer();
  return <div className="mx-auto max-w-sm py-16"><h1 className="font-display text-2xl font-semibold">Development sign-in</h1>
    <form action={devSignIn} className="mt-4 space-y-3"><input type="hidden" name="to" value={localPath([to].flat()[0])} /><label className="block"><span className="font-semibold">Name, letters only</span><input name="name" required pattern="[A-Za-z]+" className="field mt-1" /></label><button className="btn btn-main">Sign in</button></form>
    {me && <form action={devSignIn} className="mt-4"><button className="btn">Sign out {me.name}</button></form>}
  </div>;
}
