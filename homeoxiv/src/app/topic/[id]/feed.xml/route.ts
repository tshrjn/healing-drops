import { BRAND } from "@/lib/brand";
import { param } from "@/lib/format";
import { noFeed, rss } from "@/lib/rss";
import { TOPIC_BY_ID } from "@/lib/taxonomy";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const t = TOPIC_BY_ID.get(param((await params).id));
  return t ? rss({ title: `${t.name} | ${BRAND.name}`, path: `/topic/${t.id}`, scope: { topic: [t.id] } }) : noFeed();
}
