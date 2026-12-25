import { notFound } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { param } from "@/lib/format";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  if (!(await catalog.institution(param((await params).id)))) notFound();
  return children;
}
