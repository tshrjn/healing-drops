import type { Metadata } from "next";
import { ComparePage, pickPair } from "@/reference/compare-page";

type Props = { searchParams: Promise<{ a?: string | string[]; b?: string | string[] }> };
const read = async (p: Props["searchParams"]) => { const { a, b } = await p; return pickPair(String(a ?? ""), String(b ?? "")); };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [a, b] = await read(searchParams);
  // One address for the tool in search results. Every pair would be hundreds of near-identical pages.
  return { title: `Compare ${a.name} and ${b.name}`, description: "Two homeopathic remedies side by side: Boericke’s text in two columns and the Kent rubrics that separate them.", alternates: { canonical: "/compare" } };
}
export default async function Page({ searchParams }: Props) {
  const [a, b] = await read(searchParams);
  return <ComparePage a={a} b={b} />;
}
