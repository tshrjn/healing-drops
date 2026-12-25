import { catalog } from "@/lib/catalog";
import { bibtex, ris } from "@/lib/cite";
import { param } from "@/lib/format";

const FILES = { bib: { type: "application/x-bibtex", make: bibtex }, ris: { type: "application/x-research-info-systems", make: ris } };

/** The citation as a file, for a reference manager. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const as = new URL(req.url).searchParams.get("as"), file = as === "bib" || as === "ris" ? FILES[as] : null;
  const p = file && await catalog.get(param((await params).id));
  if (!file || !p) return new Response("Not found", { status: 404 });
  return new Response(`${file.make(p).trimEnd()}\r\n`, { headers: { "content-type": `${file.type}; charset=utf-8`, "content-disposition": `attachment; filename="${p.id.replace(/[^\w.-]/g, "_")}.${as}"`, "x-robots-tag": "noindex" } });
}
