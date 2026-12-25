import type { Metadata } from "next";
import { NewsletterHome } from "@/reference/newsletter";

export const metadata: Metadata = { title: "The HomeoXiv letter", description: "Homeopathy news that affects practice and study in India, one paper explained, one rubric and one exam question, all with sources.", alternates: { canonical: "/newsletter" } };
export default function Page() { return <NewsletterHome />; }
