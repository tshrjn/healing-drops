import type { Metadata } from "next";
import { Feed, Filters } from "@/components/feed";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { num } from "@/lib/format";
import { narrows, readFeed, type Search } from "@/lib/params";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const state = readFeed(await searchParams, "new");
  const stats = await catalog.stats(state.mentions || !narrows(state));
  return <>
    <div className="pt-4 pb-2 md:flex md:items-baseline md:gap-4 md:pb-1">
      <h1 className="font-display text-[1.375rem] leading-tight font-semibold sm:text-2xl">{BRAND.tagline}</h1>
      <p className="mt-1 text-sm text-muted md:mt-0">{num(stats.papers)} published papers, each marked with its study type. Read, compare and discuss them.</p>
    </div>
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <div className="lg:order-2 lg:pt-3"><Filters path="/" state={state} fallback="new" counts /></div>
      <Feed path="/" state={state} fallback="new" />
    </div>
  </>;
}
