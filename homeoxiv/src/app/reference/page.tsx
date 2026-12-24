import type { Metadata } from "next";
import { SearchBox } from "@/components/client";
import { Front } from "@/reference/front";

export const metadata: Metadata = { title: "Remedy and repertory reference", description: "Search Boericke’s Materia Medica, Kent’s Repertory and plain summaries of homeopathy studies in one place. Free, with sources.", alternates: { canonical: "/reference" } };
export default function Page() { return <Front search={<SearchBox />} />; }
