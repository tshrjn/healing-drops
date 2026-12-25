import type { Metadata } from "next";
import { IssueOne } from "@/reference/newsletter";

export const metadata: Metadata = { title: "Issue 1: what homeopaths may post online", description: "The National Commission’s circular on social media, the Bombay High Court’s CCMP ruling, and Kent’s knee rubric tested on 2,065 patients.", alternates: { canonical: "/newsletter/1" } };
export default function Page() { return <IssueOne />; }
