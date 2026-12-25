import type { Metadata } from "next";
import { Corrections } from "@/reference/pages";

export const metadata: Metadata = { title: "Corrections", description: "How to report a mistake in the remedy reference, the repertory or a paper note, and the corrections made so far.", alternates: { canonical: "/corrections" } };
export default function Page() { return <Corrections />; }
