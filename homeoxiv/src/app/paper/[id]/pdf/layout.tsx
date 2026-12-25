import { redirect } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { paperHref, param } from "@/lib/format";

/** A paper without a PDF to show here, such as a retracted one, leads to its own page, which says where to read it. This is decided before anything is sent, so the answer is a real redirect. */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const p = await catalog.get(param((await params).id));
  if (p && !p.pdfUrl) redirect(paperHref(p.id));
  return children;
}
