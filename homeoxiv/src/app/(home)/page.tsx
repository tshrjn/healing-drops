import type { Metadata } from "next";
import { Feed, Filters } from "@/components/feed";
import { Publisher } from "@/components/page-head";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { num } from "@/lib/format";
import { narrows, readFeed, type Search } from "@/lib/params";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const state = readFeed(await searchParams, "new");
  const stats = await catalog.stats(), all = state.mentions || !narrows(state);
  return <>
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-4 pb-2 md:pb-1">
      <h1 className="font-display text-[1.375rem] leading-tight font-semibold sm:text-2xl">{BRAND.tagline}</h1>
      <p className="text-sm text-muted">{num(stats.papers + (all ? stats.mentions : 0))} published papers.</p>
      <Publisher />
    </div>
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <div className="lg:order-2 lg:pt-3"><Filters path="/" state={state} fallback="new" /></div>
      <Feed path="/" state={state} fallback="new" />
    </div>
  </>;
}
