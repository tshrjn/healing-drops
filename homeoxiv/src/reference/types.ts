/** Grades follow Kent's type: 3 bold, 2 italic, 1 plain. */
export type Grade = 1 | 2 | 3;
/** A sentence in Boericke. "~" marks a removed dose note. The second item is 1 when the 1922 scan does not have the sentence. */
export type Line = [string] | [string, 1];
/** Chapter, number in that chapter's file, wording. */
export type RubricRef = [chapter: string, id: number, label: string];
export type Remedy = {
  id: string; name: string; abbr: string; pages: [number, number]; lines: number; later: number; doses: number; missing: [number, number] | null;
  substance: { common: string; kind: string; source: string; safety: string; url: string; url_title: string };
  sections: { h: string; p: Line[][] }[];
  /** How many rubrics list the remedy in bold, italic and plain type. */
  counts: [number, number, number];
  rubrics: [chapter: string, id: number, label: string, size: number][];
  compare: { id: string; shared: number; here: RubricRef[]; there: RubricRef[] }[];
};
export type Chapter = { id: string; name: string; rubrics: number };
/** Main heading, its rubric number if it has remedies of its own, sub-rubrics, remedies, remedies in bold. */
export type Heading = [label: string, id: number | null, subs: number, size: number, bold: string[]];
/** One row of a chapter file: number, wording, then remedies as "acon3 bell2". */
export type RubricRow = [number, string, string];
export type Note = {
  id: string; pmid: string | null; url: string; readAt: string; title: string; authors: string; journal: string; date: string; type: string;
  result: "favours" | "no-difference" | "mixed" | "other"; question: string; design: string; found: string; weakness: string; why: string;
  read: "abstract" | "most" | "full"; index: boolean; funding: string | null; topics: string[]; remedies: string[]; status: "retracted" | "concern" | null;
};
