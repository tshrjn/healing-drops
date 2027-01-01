import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { authorHref, institutionHref, paperHref } from "@/lib/format";
import { TOPICS } from "@/lib/taxonomy";
import { REFERENCE_REVIEWED } from "@/reference/release";
import { REFERENCE_PATHS } from "@/reference/routes";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const at = (path: string) => BRAND.url + path;
  // One paper alone says no more than its own page does.
  const [papers, authors, places] = await Promise.all([catalog.ids(), catalog.authors({ limit: 5_000 }), catalog.institutions({ limit: 5_000 })]);
  const known = <T extends { id: string; paperCount: number }>(list: T[], href: (id: string) => string) => list.filter((x) => x.paperCount > 1).map((x) => ({ url: at(href(x.id)) }));
  return [...["/", "/explore", "/people", "/institutions", "/about"].map((p) => ({ url: at(p) })), ...(REFERENCE_REVIEWED ? REFERENCE_PATHS : []).map((p) => ({ url: at(p) })), ...TOPICS.map((t) => ({ url: at(`/topic/${t.id}`) })), ...known(places.items, institutionHref), ...known(authors.items, authorHref), ...papers.map((p) => ({ url: at(paperHref(p.id)), lastModified: p.publishedAt }))];
}
