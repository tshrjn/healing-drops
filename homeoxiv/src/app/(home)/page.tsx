import type { Metadata } from "next";
import { Conditions, Feed, Filters } from "@/components/feed";
import { HeaderSearch } from "@/components/search";
import { ToPapers } from "@/components/more";
import { Publisher } from "@/components/page-head";
import { BRAND } from "@/lib/brand";
import { feedOf } from "@/lib/format";
import { filtersOn, readFeed, type Search } from "@/lib/params";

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
    <ToPapers />
    <div className="with-filters relative">
      <div className="lg:order-2 lg:pt-3"><Filters path="/" state={state} fallback="new" /></div>
      {/* With a filter on, the row above says what the list holds. */}
      {!filtersOn(state) && !state.mentions && state.page === 1 && state.sort !== "following" && <Conditions />}
      <Feed path="/" state={state} fallback="new" />
    </div>
  </>;
}
