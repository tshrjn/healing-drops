import type { Metadata } from "next";
import Link from "@/components/link";
import { SearchBox } from "@/components/search";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <div className="mx-auto max-w-prose py-16 text-center"><h1 className="font-display text-3xl font-semibold">There is nothing at this address</h1><p className="mt-2 text-soft">The link may be mistyped, or the page may have been removed. Searching for the title usually finds a paper.</p><div className="mt-5 text-left"><SearchBox name="Search for the page" /></div><div className="mt-5 flex justify-center gap-2"><Link href="/" className="btn btn-main">Browse papers</Link><Link href="/explore" className="btn">Explore topics</Link></div></div>;
}
