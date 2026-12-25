import { catalog } from "@/lib/catalog";
import { num, param } from "@/lib/format";
import { shareImage } from "@/lib/share-image";
import { noComparison, OUTCOMES, resultOf, STUDY_TYPES } from "@/lib/taxonomy";

export { size } from "@/lib/share-image";
export const alt = "Title, study type, sample size and authors of the paper", contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const p = await catalog.get(param((await params).id));
  if (!p) return shareImage({ title: "Paper not found", footer: "" });
  const [first, ...rest] = p.authors;
  const result = resultOf(p), n = !p.isRetracted && p.summary?.participants;
  // The same tags as on the paper's page, with the same limits.
  const tags = [result && result !== "unclear" && OUTCOMES[result].label, n && `n = ${num(n)}`].filter((t) => !!t) as string[];
  return shareImage({ tags, caution: noComparison(p) ? "No comparison group" : undefined, title: p.title, warning: p.isRetracted ? "Retracted" : p.isPreprint ? "Preprint" : undefined, kicker: STUDY_TYPES[p.studyType].label, footer: [first && `${first.name}${rest.length ? " and others" : ""}`, p.journal, p.publishedAt.slice(0, 4)].filter(Boolean).join(", ") });
}
