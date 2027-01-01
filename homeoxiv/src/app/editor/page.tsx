import type { Metadata } from "next";
import { Editor } from "@/reference/pages";

export const metadata: Metadata = { title: "Dr Sheetal Jain, intended editor", description: "Who is expected to review this reference, and what has and has not been reviewed so far.", alternates: { canonical: "/editor" } };
export default function Page() { return <Editor />; }
