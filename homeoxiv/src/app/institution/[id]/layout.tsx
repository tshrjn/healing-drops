import { notFound, permanentRedirect } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { institutionHref, param } from "@/lib/format";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const id = param((await params).id), i = await catalog.institution(id);
  if (!i) notFound();
  if (i.id !== id) permanentRedirect(institutionHref(i.id));
  return children;
}
