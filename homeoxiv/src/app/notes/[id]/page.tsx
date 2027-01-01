import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalog } from "@/lib/catalog";
import { paperHref, param } from "@/lib/format";
import { NOTE_BY_ID } from "@/reference/data";
import { NoteView } from "@/reference/notes-page";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = NOTE_BY_ID.get(param((await params).id));
  if (!n) return { title: "Paper note not found" };
  const text = `${n.type}. ${n.found}`;
  return { title: n.question, description: text.length > 200 ? `${text.slice(0, 197).trimEnd()}...` : text, alternates: { canonical: `/notes/${n.id}` }, openGraph: { type: "article", title: n.question } };
}
export default async function Page({ params }: Props) {
  const n = NOTE_BY_ID.get(param((await params).id));
  if (!n) notFound();
  const record = n.pmid ? await catalog.get(n.pmid) : null;
  return <NoteView note={n} paperHref={record ? paperHref(record.id) : undefined} />;
}
