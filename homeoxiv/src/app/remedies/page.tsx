import type { Metadata } from "next";
import { RemedyIndex } from "@/reference/remedies";

export const metadata: Metadata = { title: "Remedies A to Z", description: "Thirty homeopathic remedies from Boericke’s Materia Medica, checked against the 1922 edition, with Kent’s rubrics and published research on each page.", alternates: { canonical: "/remedies" } };
export default function Page() { return <RemedyIndex />; }
