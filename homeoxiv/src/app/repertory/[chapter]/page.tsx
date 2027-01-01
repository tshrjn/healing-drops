import type { Metadata } from "next";
import { notFound } from "next/navigation";
import headings from "../../../../data/reference/headings.json";
import { num, param } from "@/lib/format";
import { CHAPTER_BY_ID } from "@/reference/chapters";
import { ChapterView } from "@/reference/repertory";
import type { Heading } from "@/reference/types";

type Props = { params: Promise<{ chapter: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = CHAPTER_BY_ID.get(param((await params).chapter));
  return c ? { title: `${c.name}: Kent’s Repertory`, description: `The ${c.name} chapter of Kent’s Repertory: ${num(c.rubrics)} rubrics by heading, with the remedies Kent prints in bold.`, alternates: { canonical: `/repertory/${c.id}` } } : { title: "Chapter not found" };
}
export default async function Page({ params }: Props) {
  const c = CHAPTER_BY_ID.get(param((await params).chapter));
  if (!c) notFound();
  return <ChapterView chapter={c} headings={(headings as unknown as Record<string, Heading[]>)[c.id]} />;
}
