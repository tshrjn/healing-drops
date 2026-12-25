import { notFound } from "next/navigation";
import { param } from "@/lib/format";
import { TOPIC_BY_ID } from "@/lib/taxonomy";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  if (!TOPIC_BY_ID.has(param((await params).id))) notFound();
  return children;
}
