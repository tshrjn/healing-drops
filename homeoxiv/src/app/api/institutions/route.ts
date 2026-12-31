import { catalog } from "@/lib/catalog";

/** For the institution filter beside a list. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const { items } = q.length < 2 ? { items: [] } : await catalog.institutions({ q, limit: 20 });
  return Response.json(items.map(({ id, name, paperCount }) => ({ id, name, n: paperCount })), { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } });
}
