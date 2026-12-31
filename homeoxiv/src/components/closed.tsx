import Link from "@/components/link";
import { isAway } from "@/lib/live";

/** Shown wherever an account is needed while there is no way to use one: sign-in is not set up, or the database does not answer. */
export async function Closed({ title }: { title: string }) {
  return <div className="mx-auto max-w-prose py-16 text-center"><h1 className="font-display text-2xl font-semibold">{title}</h1>
    <p className="mt-2 text-soft">{await isAway() ? "This page cannot be shown right now, because the part of the site that holds accounts and comments is not answering. Try again in a few minutes. Reading, searching, citing and sharing papers still work." : "Accounts are not open yet, so signing in, starring, following and commenting are unavailable. Everything else works without one: reading, searching, citing and sharing."}</p>
    <Link href="/" className="btn btn-main mt-5">Browse papers</Link></div>;
}
