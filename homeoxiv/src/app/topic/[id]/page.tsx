import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Feed, Filters } from "@/components/feed";
import { ToPapers } from "@/components/more";
import { Follow, PageHead, Publisher } from "@/components/page-head";
import { PeopleToFollow } from "@/components/people";
import { feedOf, param } from "@/lib/format";
import { readFeed, type Search } from "@/lib/params";
import { TOPIC_BY_ID } from "@/lib/taxonomy";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Search> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = TOPIC_BY_ID.get(param((await params).id));
  return t ? { title: t.name, description: `Published research on homeopathy: ${t.blurb}`, alternates: { canonical: `/topic/${t.id}`, ...feedOf(`/topic/${t.id}`, `New papers: ${t.name}`) } } : { title: "Topic not found" };
}

export default async function TopicPage({ params, searchParams }: Props) {
  const t = TOPIC_BY_ID.get(param((await params).id));
  if (!t) notFound();
  const path = `/topic/${t.id}`, state = { ...readFeed(await searchParams, "new"), topic: undefined }, scope = { topic: [t.id] };
  return <>
    <PageHead title={t.name} action={<Follow kind="topic" id={t.id} name={t.name} />}><p>{t.blurb}</p><Publisher className="mt-1" /></PageHead>
    <ToPapers />
    <div className="with-filters relative">
      <div className="lg:order-2 lg:pt-3"><Filters path={path} state={state} fallback="new" scope={scope} /></div>
      <div><Feed path={path} state={state} fallback="new" scope={scope} />{state.page === 1 && <PeopleToFollow topic={t.id} className="mt-8" />}</div>
    </div>
  </>;
}
