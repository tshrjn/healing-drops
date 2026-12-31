import { notFound, permanentRedirect } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { authorHref, param } from "@/lib/format";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const id = param((await params).id), a = await catalog.author(id);
  if (!a) notFound();
  if (a.id !== id) permanentRedirect(authorHref(a.id));
  return children;
}
