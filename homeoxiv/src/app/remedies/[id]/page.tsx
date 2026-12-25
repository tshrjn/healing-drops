import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { param } from "@/lib/format";
import { REMEDY_BY_ID } from "@/reference/data";
import { RemedyView, remedyDescription } from "@/reference/remedies";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = REMEDY_BY_ID.get(param((await params).id));
  return r ? { title: `${r.name}: Boericke, Kent and the research`, description: remedyDescription(r), alternates: { canonical: `/remedies/${r.id}` } } : { title: "Remedy not found" };
}
export default async function Page({ params }: Props) {
  const r = REMEDY_BY_ID.get(param((await params).id));
  if (!r) notFound();
  return <RemedyView remedy={r} />;
}
