import type { Metadata } from "next";
import { Feed, Filters } from "@/components/feed";
import { SearchBox } from "@/components/search";
import { Publisher } from "@/components/page-head";
import { BRAND } from "@/lib/brand";
import { feedOf } from "@/lib/format";
import { readFeed, type Search } from "@/lib/params";

export const metadata: Metadata = { alternates: { canonical: "/", ...feedOf("/", "New papers") } };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const state = readFeed(await searchParams, "new");
  return <>
    <div className="pt-3 md:hidden"><SearchBox /></div>
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-4 pb-3 md:pb-1">
      <h1 className="font-display text-[clamp(0.8125rem,4.1vw,1.375rem)] leading-tight font-semibold whitespace-nowrap sm:text-2xl">{BRAND.tagline}</h1>
      <Publisher />
    </div>
    <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <div className="lg:order-2 lg:pt-3"><Filters path="/" state={state} fallback="new" /></div>
      <Feed path="/" state={state} fallback="new" />
    </div>
  </>;
}
