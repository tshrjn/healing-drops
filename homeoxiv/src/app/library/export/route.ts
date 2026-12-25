import { redirect } from "next/navigation";
import { db } from "@/db";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { referenceFile, referenceFormat } from "@/lib/cite";
import { signInPath } from "@/lib/format";
import { library } from "@/lib/social";
import { getViewer } from "@/lib/viewer";

const MOST = 5000;

/** Every starred paper as one file for a reference manager. Only its reader can ask for it. */
export async function GET(req: Request) {
  const as = referenceFormat(new URL(req.url).searchParams.get("as")), me = await getViewer();
  if (!as) return new Response("Not found", { status: 404 });
  if (!db || !me) redirect(signInPath("/library"));
  const file = referenceFile(await catalog.references((await library(db, me.id, 1, MOST)).ids), as, `${BRAND.name.toLowerCase()}-library`);
  file.headers.set("cache-control", "private, no-store");
  return file;
}
