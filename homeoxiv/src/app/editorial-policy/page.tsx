import type { Metadata } from "next";
import { Policy } from "@/reference/pages";

export const metadata: Metadata = { title: "How we make this reference", description: "Where the remedy and repertory texts come from, how they were checked, what is missing, and who has reviewed them.", alternates: { canonical: "/editorial-policy" } };
export default function Page() { return <Policy />; }
