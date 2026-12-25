import { notFound, permanentRedirect } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { paperHref, param } from "@/lib/format";

/** A missing paper is found out here, before anything is sent, so the answer is a real 404. The same goes for the other layouts like this one. */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const id = param((await params).id), p = await catalog.get(id);
  if (!p) notFound();
  if (p.id !== id) permanentRedirect(paperHref(p.id));
  return children;
}
