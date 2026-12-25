import type { Metadata } from "next";
import { HowToRead } from "@/reference/repertory";

export const metadata: Metadata = { title: "How to read a repertory rubric", description: "What bold, italic and plain type mean in Kent’s Repertory, what agg. and amel. stand for, and what a grade does not tell you.", alternates: { canonical: "/repertory/how-to-read" } };
export default function Page() { return <HowToRead />; }
