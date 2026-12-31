import { catalog } from "@/lib/catalog";
import { num, param } from "@/lib/format";
import { peopleIn } from "@/lib/sample";
import { remedyMakers } from "@/lib/remedy-companies";
import { shareImage } from "@/lib/share-image";
import { CAVEATS, caveatsOf, noComparison, OUTCOMES, resultOf, studyLabel } from "@/lib/taxonomy";

export { size } from "@/lib/share-image";
export const alt = "Title, study type, sample size and authors of the paper", contentType = "image/png";
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const p = await catalog.get(param((await params).id));
  if (!p) return shareImage({ title: "Paper not found", footer: "" });
  const [first, ...rest] = p.authors;
  const result = resultOf(p), alone = noComparison(p), people = peopleIn(p);
  // The same tags as on the paper's page, with the same limits.
  const tags = [...caveatsOf(p).map((c) => CAVEATS[c].label), result && OUTCOMES[result].label, people && `n = ${num(people.n)}${people.analysed ? " analysed" : ""}`, remedyMakers(p) && "Remedy company"].filter((t) => !!t) as string[];
  return shareImage({ tags, caution: alone ? "No comparison group" : undefined, title: p.title, warning: p.isRetracted ? "Retracted" : p.retractedTrial ? "Another report of this trial was retracted" : p.isPreprint ? "Preprint" : undefined, kicker: studyLabel(p.studyType, alone), footer: [first && `${first.name}${rest.length ? " and others" : ""}`, p.journal, p.publishedAt.slice(0, 4)].filter(Boolean).join(", ") });
}
