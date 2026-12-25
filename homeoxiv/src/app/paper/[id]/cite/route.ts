import { catalog } from "@/lib/catalog";
import { citations, referenceFile, referenceFormat } from "@/lib/cite";
import { param } from "@/lib/format";

/** The citation as a file for a reference manager, or every form of it for the dialog on a card. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const as = new URL(req.url).searchParams.get("as"), file = referenceFormat(as);
  const p = (file || as === "json") && await catalog.get(param((await params).id));
  if (!p) return new Response("Not found", { status: 404 });
  return file ? referenceFile([p], file, p.id) : Response.json(citations(p), { headers: { "x-robots-tag": "noindex" } });
}
