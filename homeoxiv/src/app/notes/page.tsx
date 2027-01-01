import type { Metadata } from "next";
import { NotesIndex } from "@/reference/notes-page";

export const metadata: Metadata = { title: "Homeopathy papers in plain words", description: "Fifty-five homeopathy studies, each with its question, what it found and its main weakness. Trials that found nothing are included.", alternates: { canonical: "/notes" } };
export default function Page() { return <NotesIndex />; }
