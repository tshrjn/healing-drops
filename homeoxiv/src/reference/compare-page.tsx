import Link from "@/components/link";
import { CompareRubrics, ComparePicker } from "./compare";
import { REMEDIES, REMEDY_BY_ID } from "./data";
import type { Remedy } from "./types";
import { Notice, ReviewLine, Rich, Title } from "./ui";

const text = (r: Remedy, h: string) => r.sections.find((s) => s.h === h)?.p.flat().map((l) => l[0]).filter((t) => t !== "~").join(" ");
const ORDER = ["Overview", "Mind", "Head", "Eyes", "Ears", "Nose", "Face", "Mouth", "Throat", "Stomach", "Abdomen", "Rectum", "Stool", "Urine", "Male", "Female", "Respiratory", "Heart", "Back", "Extremities", "Skin", "Sleep", "Fever", "Modalities"];

export function pickPair(a?: string, b?: string): [Remedy, Remedy] {
  const first = REMEDY_BY_ID.get(a ?? "") ?? REMEDY_BY_ID.get("bry")!;
  const second = REMEDY_BY_ID.get(b ?? "");
  return [first, second && second !== first ? second : REMEDY_BY_ID.get(first.id === "rhus-t" ? "bry" : "rhus-t")!];
}

export function ComparePage({ a, b }: { a: Remedy; b: Remedy }) {
  const both = ORDER.filter((h) => text(a, h) && text(b, h));
  return <>
    <Title lead="The rubrics where Kent lists one remedy and leaves out the other, then Boericke’s words in two columns.">Compare two remedies</Title>
    <ComparePicker a={a.id} b={b.id} options={[...REMEDIES].sort((x, y) => x.name.localeCompare(y.name)).map(({ id, name }) => ({ id, name }))} />
    <div className="mt-5"><Notice /></div>
    <CompareRubrics a={{ id: a.id, name: a.name }} b={{ id: b.id, name: b.name }} />
    <section aria-labelledby="text" className="mt-12"><h2 id="text" className="font-display text-[1.75rem] leading-tight font-semibold">Boericke, side by side</h2>
      <div className="mt-3 grid grid-cols-2 gap-x-4 border-b-2 border-ink pb-1 font-display text-lg font-semibold sm:gap-x-8">{[a, b].map((r) => <Link key={r.id} className="hover:text-green" href={`/remedies/${r.id}`}>{r.name}</Link>)}</div>
      {["Modalities", ...both.filter((h) => h !== "Modalities")].filter((h) => both.includes(h)).map((h) => <div key={h} className="border-b border-rule py-3"><h3 className="mb-1 text-sm font-bold text-green">{h === "Modalities" ? "Better and worse" : h}</h3><div className="grid grid-cols-2 gap-x-4 font-read text-[1rem] leading-snug sm:gap-x-8 sm:text-[1.0625rem] sm:leading-normal">{[a, b].map((r) => <p key={r.id} className="min-w-0 break-words"><Rich text={text(r, h)!} /></p>)}</div></div>)}
      <p className="mt-3 text-sm text-soft">Only sections that both entries have are shown.</p></section>
    <div className="mt-10"><ReviewLine source="Boericke 1922 and Kent’s Repertory" /></div>
  </>;
}
