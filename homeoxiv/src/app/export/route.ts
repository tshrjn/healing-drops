import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { referenceFile, referenceFormat } from "@/lib/cite";
import { EXPORTED, listQuery, readFeed } from "@/lib/params";

/** The papers of a list as one file for a reference manager, in the order of the list. The address carries the list's own filters, so what is on the screen is what is in the file. */
export async function GET(req: Request) {
  const asked = new URL(req.url).searchParams, as = referenceFormat(asked.get("as")), state = readFeed(Object.fromEntries(asked), "new");
  if (!as || state.sort === "following") return new Response("Not found", { status: 404 });
  const author = asked.get("author")?.slice(0, 100) || undefined;
  const { items } = await catalog.list({ ...listQuery(state, { author, any: asked.get("any") === "1" || undefined }), page: 1, pageSize: EXPORTED });
  const file = referenceFile(await catalog.full(items.map((p) => p.id)), as, `${BRAND.name.toLowerCase()}-${items.length}-papers`);
  file.headers.set("cache-control", "public, max-age=60, s-maxage=300");
  return file;
}
