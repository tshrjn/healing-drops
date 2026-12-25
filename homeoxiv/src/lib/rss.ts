import { COMPANY } from "./blurb";
import { BRAND } from "./brand";
import { catalog, type Catalog, type ListQuery } from "./catalog";
import type { Card } from "./card";
import { feedPath, paperHref } from "./format";
import { listQuery, readFeed } from "./params";
import { designWords, TOPIC_BY_ID } from "./taxonomy";

const SIZE = 30;
const NAMED: Record<string, string> = { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" };
/** Characters that XML 1.0 does not allow at all are taken out, not escaped. */
const xml = (s: string) => s.replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/[<>&"']/g, (c) => NAMED[c]);

/** A reader of feeds sees this without the page around it, so it says what kind of study it is, who wrote the text, and any warning. */
export function about(p: Card): string {
  const b = p.blurb, text = b && (b.label === "AI summary" ? `AI-generated summary, not medical advice: ${b.text}` : b.label ? `${b.label}: ${b.text}` : b.text);
  return [`${[...designWords(p), p.isPreprint && "preprint, not peer reviewed", p.journal].filter(Boolean).join(", ")}.`, p.retractedTrial && "Another report of this trial was retracted.", p.company && COMPANY, text].filter(Boolean).join(" ");
}

/** The newest papers of a list, as the page of the same address shows them without filters. */
export async function rss({ title, path, scope, from = catalog }: { title: string; path: string; scope?: Partial<ListQuery>; from?: Catalog }): Promise<Response> {
  const { items } = await from.list({ ...listQuery(readFeed({}, "new"), scope), pageSize: SIZE }), at = (p: string) => xml(BRAND.url + p);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${xml(title)}</title>
<link>${at(path)}</link>
<atom:link href="${at(feedPath(path))}" rel="self" type="application/rss+xml"/>
<description>${xml(`Newest published papers on homeopathy. Not medical advice. Published by ${BRAND.publisher}.`)}</description>
<language>en-GB</language>
${items.map((p) => `<item>
<title>${xml(`${p.isRetracted ? "[Retracted] " : ""}${p.title}`)}</title>
<link>${at(paperHref(p.id))}</link>
<guid isPermaLink="true">${at(paperHref(p.id))}</guid>
<pubDate>${new Date(`${p.publishedAt}T00:00:00Z`).toUTCString()}</pubDate>
${p.authors.map((a) => `<dc:creator>${xml(a.name)}</dc:creator>\n`).join("")}${(p.topics ?? []).flatMap((t) => TOPIC_BY_ID.get(t)?.name ?? []).map((t) => `<category>${xml(t)}</category>\n`).join("")}<description>${xml(about(p))}</description>
</item>
`).join("")}</channel>
</rss>
`, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=900, s-maxage=900" } });
}
export const noFeed = () => new Response("Not found", { status: 404 });
