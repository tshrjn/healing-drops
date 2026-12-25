import type { Metadata } from "next";
import { Feed, Filters } from "@/components/feed";
import { HeaderSearch } from "@/components/search";
import { Publisher } from "@/components/page-head";
import { BRAND } from "@/lib/brand";
import { feedOf } from "@/lib/format";
import { readFeed, type Search } from "@/lib/params";

export const metadata: Metadata = { alternates: { canonical: "/", ...feedOf("/", "New papers") } };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const state = readFeed(await searchParams, "new");
  return <>
    {/* On a phone all of this has to leave room for the first paper: one line for what the site is, and one for what it is not. */}
    <div className="pt-2 md:hidden"><HeaderSearch hint={false} /></div>
    <div className="flex flex-wrap items-baseline gap-x-4 pt-2 pb-1 sm:gap-y-1 sm:pt-4">
      <h1 className="font-display text-note leading-5 font-semibold whitespace-nowrap min-[22.5rem]:text-sm min-[24.375rem]:text-base sm:text-2xl sm:leading-tight">{BRAND.tagline}</h1>
      <Publisher brief />
    </div>
    <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <div className="lg:order-2 lg:pt-3"><Filters path="/" state={state} fallback="new" /></div>
      <Feed path="/" state={state} fallback="new" />
    </div>
  </>;
}
