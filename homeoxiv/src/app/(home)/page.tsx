import type { Metadata } from "next";
import { Feed, Filters } from "@/components/feed";
import { SearchBox } from "@/components/search";
import { Rail } from "@/components/more";
import { Publisher } from "@/components/page-head";
import Link from "@/components/link";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { feedOf } from "@/lib/format";
import { readFeed, type Search } from "@/lib/params";
import { topicsBySize } from "@/lib/suggest";

export const metadata: Metadata = { alternates: { canonical: "/", ...feedOf("/", "New papers") } };

export default async function Home({ searchParams }: { searchParams: Promise<Search> }) {
  const state = readFeed(await searchParams, "new"), topics = await topicsBySize(catalog);
  return <>
    <div className="pt-3 md:hidden"><SearchBox /></div>
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-4 pb-3 md:pb-1">
      <h1 className="font-display text-[clamp(0.8125rem,4.1vw,1.375rem)] leading-tight font-semibold whitespace-nowrap sm:text-2xl">{BRAND.tagline}</h1>
      <Publisher />
    </div>
    {/* A wide screen has the topics among its filters. */}
    <nav aria-label="Topics" className="-mx-4 pb-2 sm:mx-0 lg:hidden"><Rail className="gap-2 px-4 sm:px-0">{topics.map((t) => <Link key={t.id} href={`/topic/${t.id}`} className="btn shrink-0 border-rule px-3 font-medium whitespace-nowrap text-soft">{t.name}</Link>)}</Rail></nav>
    <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-10">
      <div className="lg:order-2 lg:pt-3"><Filters path="/" state={state} fallback="new" /></div>
      <Feed path="/" state={state} fallback="new" />
    </div>
  </>;
}
