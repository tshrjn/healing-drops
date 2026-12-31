import { catalog } from "@/lib/catalog";
import { param } from "@/lib/format";
import { BUCKET } from "@/lib/ingest/pmc-oa";

/** Passes the publisher's open-access PDF through, because the bucket does not let other sites read it in a browser. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const p = await catalog.get(param((await params).id));
  // The address comes from our own catalogue, and only this one host is ever fetched.
  if (!p?.pdfUrl?.startsWith(`${BUCKET}/`)) return new Response("Not found", { status: 404 });
  const range = req.headers.get("range");
  const r = await fetch(p.pdfUrl, { headers: range && /^bytes=\d*-\d*$/.test(range) ? { range } : {}, signal: req.signal, cache: "no-store" }).catch(() => null);
  if (!r || !(r.status === 200 || r.status === 206)) { await r?.body?.cancel(); return new Response("The PDF could not be loaded", { status: r?.status === 416 ? 416 : 502 }); }
  const headers = new Headers({ "Content-Type": "application/pdf", "Content-Disposition": "inline", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400, s-maxage=86400", Vary: "Range" });
  for (const h of ["content-length", "content-range", "etag"]) { const v = r.headers.get(h); if (v) headers.set(h, v); }
  return new Response(r.body, { status: r.status, headers });
}
