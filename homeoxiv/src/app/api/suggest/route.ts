import { catalog } from "@/lib/catalog";
import { suggest } from "@/lib/suggest";

const NOTHING = { topics: [], people: [], places: [], papers: [] };

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  return Response.json(q.length < 2 ? NOTHING : await suggest(catalog, q), { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } });
}
