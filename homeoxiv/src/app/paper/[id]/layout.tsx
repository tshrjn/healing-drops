import { notFound } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { param } from "@/lib/format";

/** A missing paper is found out here, before anything is sent, so the answer is a real 404. The same goes for the other layouts like this one. */
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  if (!(await catalog.get(param((await params).id)))) notFound();
  return children;
}
