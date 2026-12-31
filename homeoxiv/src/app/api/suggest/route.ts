import { catalog } from "@/lib/catalog";
import { suggest, toStart } from "@/lib/suggest";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  return Response.json(await (q.length < 2 ? toStart(catalog) : suggest(catalog, q)), { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } });
}
