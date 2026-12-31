import { catalog } from "@/lib/catalog";
import { begins, words } from "@/lib/find";

/** For the journal filter beside a list. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  const found = q.length < 2 ? [] : (await catalog.journals()).filter((j) => begins(words(j.name), q)).slice(0, 20);
  return Response.json(found.map(({ name, n }) => ({ id: name, name, n })), { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } });
}
