import { catalog } from "@/lib/catalog";
import { param } from "@/lib/format";
import { shareImage } from "@/lib/share-image";
import { STUDY_TYPES } from "@/lib/taxonomy";

export { size } from "@/lib/share-image";
export const alt = "Title, study type and authors of the paper", contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const p = await catalog.get(param((await params).id));
  if (!p) return shareImage({ title: "Paper not found", footer: "" });
  const [first, ...rest] = p.authors;
  return shareImage({ title: p.title, warning: p.isRetracted ? "Retracted" : p.isPreprint ? "Preprint" : undefined, kicker: STUDY_TYPES[p.studyType].label, footer: [first && `${first.name}${rest.length ? " and others" : ""}`, p.journal, p.publishedAt.slice(0, 4)].filter(Boolean).join(", ") });
}
