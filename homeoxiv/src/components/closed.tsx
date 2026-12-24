import Link from "@/components/link";

/** Shown wherever an account is needed while sign-in is not set up. */
export const Closed = ({ title }: { title: string }) => (
  <div className="mx-auto max-w-prose py-16 text-center"><h1 className="font-display text-2xl font-semibold">{title}</h1><p className="mt-2 text-soft">Accounts are not open yet, so signing in, starring, following and commenting are unavailable. Everything else works without one: reading, searching, citing and sharing.</p><Link href="/" className="btn btn-main mt-5">Browse papers</Link></div>
);
