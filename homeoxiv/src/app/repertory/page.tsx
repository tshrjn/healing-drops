import type { Metadata } from "next";
import { RepertoryHome } from "@/reference/repertory";

export const metadata: Metadata = { title: "Kent’s Repertory online", description: "Search Kent’s Repertory by symptom, see each remedy in its grade, and compare remedies across several rubrics. Free, no account needed.", alternates: { canonical: "/repertory" } };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ searchParams }: Props) {
  const s = await searchParams, one = (k: string) => (typeof s[k] === "string" ? (s[k] as string).slice(0, 400) : undefined);
  const start = { open: one("open"), q: one("q"), chapter: one("chapter"), sheet: one("sheet"), remedy: one("remedy") };
  // A new link into the tool is a fresh start, so it gets a fresh tool.
  return <RepertoryHome key={JSON.stringify(start)} start={start} />;
}
