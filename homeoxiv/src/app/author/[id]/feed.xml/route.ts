import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { authorHref, param } from "@/lib/format";
import { noFeed, rss } from "@/lib/rss";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await catalog.author(param((await params).id));
  return a ? rss({ title: `${a.name} | ${BRAND.name}`, path: authorHref(a.id), scope: { author: a.id } }) : noFeed();
}
