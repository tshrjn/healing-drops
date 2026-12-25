import type { Metadata } from "next";
import { Evidence } from "@/reference/pages";

export const metadata: Metadata = { title: "Does homeopathy work? What the evidence says", description: "The scientific consensus on homeopathy, who has reviewed the evidence, where people disagree and what Indian law does and does not say.", alternates: { canonical: "/evidence" } };
export default function Page() { return <Evidence />; }
