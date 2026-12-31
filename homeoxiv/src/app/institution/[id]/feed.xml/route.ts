import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { institutionHref, param } from "@/lib/format";
import { noFeed, rss } from "@/lib/rss";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const i = await catalog.institution(param((await params).id));
  return i ? rss({ title: `${i.name} | ${BRAND.name}`, path: institutionHref(i.id), scope: { institution: i.id } }) : noFeed();
}
