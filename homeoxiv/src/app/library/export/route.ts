import { redirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { referenceFile, referenceFormat } from "@/lib/cite";
import { signInPath } from "@/lib/format";
import { AWAY, isAway, liveDb } from "@/lib/live";
import { library } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

const MOST = 5000;

/** Every starred paper as one file for a reference manager. Only its reader can ask for it. */
export async function GET(req: Request) {
  const as = referenceFormat(new URL(req.url).searchParams.get("as"));
  if (!as) return new Response("Not found", { status: 404 });
  if (await isAway()) return new Response(AWAY, { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" } });
  const [db, me] = await Promise.all([liveDb(), getViewer()]);
  if (!db || !me) redirect(signInPath("/library"));
  const file = referenceFile(await catalog.references((await library(db, me.id, 1, MOST)).ids), as, `${BRAND.name.toLowerCase()}-library`);
  file.headers.set("cache-control", "private, no-store");
  return file;
}
