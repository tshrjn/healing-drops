import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { paperHref } from "@/lib/format";
import { TOPICS } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const at = (path: string) => BRAND.url + path;
  return [...["/", "/explore", "/people", "/institutions", "/about"].map((p) => ({ url: at(p) })), ...TOPICS.map((t) => ({ url: at(`/topic/${t.id}`) })), ...(await catalog.ids()).map((p) => ({ url: at(paperHref(p.id)), lastModified: p.publishedAt }))];
}
