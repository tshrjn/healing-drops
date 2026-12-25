import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import headings from "../data/reference/headings.json";
import { CHAPTERS, CHAPTER_BY_ID, REMEDY_NAMES, RUBRIC_COUNT } from "@/reference/chapters";
import { pickPair } from "@/reference/compare-page";
import { NOTES, REMEDIES, REMEDY_BY_ID } from "@/reference/data";
import { Front } from "@/reference/front";
import { IssueOne, NewsletterHome } from "@/reference/newsletter";
import { NoteView, NotesIndex } from "@/reference/notes-page";
import { Corrections, Editor, Evidence, Policy } from "@/reference/pages";
import { RemedyIndex, RemedyView } from "@/reference/remedies";
import { ChapterView, HowToRead, SPECIMEN } from "@/reference/repertory";
import { REFERENCE_SECTIONS } from "@/reference/release";
import { REFERENCE_PATHS } from "@/reference/routes";
import { kentWords, matchLabels, readKey, readRemedies, rubricKey, tally } from "@/reference/rubrics";
import { searchReference, searchRubrics } from "@/reference/search";
import type { Heading, RubricRow } from "@/reference/types";

const read = <T,>(f: string) => JSON.parse(readFileSync(new URL(`../public/reference/repertory/${f}.json`, import.meta.url), "utf8")) as T;
const FILES = new Map(CHAPTERS.map((c) => [c.id, new Map(read<RubricRow[]>(c.id).map((r) => [r[0], r]))]));
const PAGES: Record<string, React.ReactNode> = {
  "/reference": <Front search={null} />, "/remedies": <RemedyIndex />, "/repertory/how-to-read": <HowToRead />, "/notes": <NotesIndex />, "/newsletter": <NewsletterHome />, "/newsletter/1": <IssueOne />,
  "/evidence": <Evidence />, "/editorial-policy": <Policy />, "/corrections": <Corrections />, "/editor": <Editor />,
  ...Object.fromEntries(REMEDIES.map((r) => [`/remedies/${r.id}`, <RemedyView key={r.id} remedy={r} />])),
  ...Object.fromEntries(NOTES.map((n) => [`/notes/${n.id}`, <NoteView key={n.id} note={n} />])),
  ...Object.fromEntries(CHAPTERS.map((c) => [`/repertory/${c.id}`, <ChapterView key={c.id} chapter={c} headings={(headings as unknown as Record<string, Heading[]>)[c.id]} />])),
};
const HTML = new Map(Object.entries(PAGES).map(([p, node]) => [p, renderToStaticMarkup(node)]));
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");

describe("the data", () => {
  test("holds the numbers the pages state", () => {
    expect([...FILES.values()].reduce((n, f) => n + f.size, 0)).toBe(RUBRIC_COUNT);
    for (const c of CHAPTERS) expect(FILES.get(c.id)!.size).toBe(c.rubrics);
    expect(REMEDIES).toHaveLength(30); expect(NOTES).toHaveLength(55); expect(CHAPTERS).toHaveLength(37);
  });
  test("names every remedy it lists and uses only the three grades", () => {
    const bad = [...FILES.values()].flatMap((f) => [...f.values()].flatMap((r) => readRemedies(r[2]).filter((e) => !REMEDY_NAMES[e.remedy] || ![1, 2, 3].includes(e.grade)).map((e) => `${r[1]}: ${e.remedy}${e.grade}`)));
    expect(bad).toEqual([]);
  });
  test("prints the example rubric exactly as the chapter file has it", () => {
    expect(readRemedies(FILES.get("mind")!.get(44656)![2]).map((e) => [e.remedy, e.grade])).toEqual(SPECIMEN);
  });
  test("agrees with a 2026 paper on Kent’s knee rubric: 12 remedies, four in italics", () => {
    const [, label, list] = FILES.get("extremities")!.get(25755)!;
    expect(label).toBe("pain, knee, ascending stairs, on");
    expect(readRemedies(list)).toHaveLength(12); expect(readRemedies(list).filter((e) => e.grade === 2)).toHaveLength(4);
  });
  test("lists each remedy page’s rubrics only where Kent has it in bold", () => {
    for (const r of REMEDIES) {
      for (const [c, id] of r.rubrics) expect(readRemedies(FILES.get(c)!.get(id)![2])).toContainEqual({ remedy: r.id, grade: 3 });
      for (const o of r.compare) { for (const [c, id] of o.here) { const l = readRemedies(FILES.get(c)!.get(id)![2]); expect(l).toContainEqual({ remedy: r.id, grade: 3 }); expect(l.some((e) => e.remedy === o.id)).toBe(false); } }
    }
  });
});

describe("the pages", () => {
  test("cover every address in the sitemap", () => { expect(new Set(REFERENCE_PATHS.map((p) => p.split("/")[1]))).toEqual(new Set(REFERENCE_SECTIONS)); for (const p of REFERENCE_PATHS) if (!["/repertory", "/compare"].includes(p)) expect(HTML.has(p), p).toBe(true); });
  test("link only to pages and rubrics that exist", () => {
    const paths = new Set(REFERENCE_PATHS);
    for (const [page, html] of HTML) for (const [, raw] of html.matchAll(/href="([^"]+)"/g)) {
      const href = raw.replaceAll("&amp;", "&");
      if (href.startsWith("#")) { expect(html, `${page} ${href}`).toContain(`id="${href.slice(1)}"`); continue; }
      if (!href.startsWith("/")) { expect(href, page).toMatch(/^(https:\/\/|mailto:)/); continue; }
      const u = new URL(href, "https://x.test");
      expect(paths.has(u.pathname), `${page} links to ${href}`).toBe(true);
      const open = u.searchParams.get("open"), key = open && readKey(open);
      if (open) expect(key && FILES.get(key.chapter)?.has(key.id), `${page} opens ${open}`).toBeTruthy();
      const chapter = u.searchParams.get("chapter"); if (chapter) expect(CHAPTER_BY_ID.has(chapter)).toBe(true);
      for (const k of ["a", "b"]) { const v = u.searchParams.get(k); if (v) expect(REMEDY_BY_ID.has(v)).toBe(true); }
    }
  });
  test("say on every remedy page that the text is historical and has not been reviewed", () => {
    for (const r of REMEDIES) { const t = text(HTML.get(`/remedies/${r.id}`)!); expect(t).toContain("Historical text for practitioners and students, not treatment advice."); expect(t).toContain("Awaiting review by"); expect(t).toContain("Not reviewed yet"); }
  });
  test("give no doses in the old texts", () => {
    for (const r of REMEDIES) for (const sec of r.sections) { expect(sec.h).not.toBe("Dose"); for (const [line] of sec.p.flat()) expect(line, `${r.id}, ${sec.h}`).not.toMatch(/\bpotenc(y|ies)\b|\b\d+ ?(x|c)\b|\bdrop doses\b|\d grains?\b|\bmg\b|\btinctur\w+ \d|\b\d+(st|nd|rd|th) potency|\blocally and\b|subcutaneously|use tincture|\b(30|200)\b(?! remedies)|\bdrops in\b|times (a day|daily)|every \d+ (days|hours)|intravenous/i); }
  });
  test("label the retracted trial and its second publication", () => {
    expect(HTML.get("/notes/frass-2020-retracted")).toContain("This paper has been retracted.");
    expect(HTML.get("/notes/lung-cancer-republished-2026")).toContain("The data come from a retracted paper.");
  });
});

describe("the tools", () => {
  test("find a rubric by the start of each word, in any order", () => {
    const rows = ["fear, crowd", "fear, crowd, in a, public places, of", "crowded teeth", "fear, dark"];
    expect(matchLabels(rows, (r) => r, "crowd fear", 10).hits).toEqual(["fear, crowd", "fear, crowd, in a, public places, of"]);
    expect(matchLabels(rows, (r) => r, "  ", 10).total).toBe(0);
    expect(matchLabels(rows, (r) => r, "(((", 10).total).toBe(0);
  });
  test("understand British spelling, everyday words and the spelled-out agg. and amel.", () => {
    const index = read<Record<string, [number, string][]>>("index"), n = (q: string) => searchRubrics(index, q).total;
    for (const q of ["diarrhoea", "haemorrhage", "anaemia", "oedema", "tumour", "discolouration", "leucorrhoea", "worse night", "better motion", "runny nose", "insomnia", "menstruation", "fear crowds", "fear of crowds", "headache", "piles", "dizziness", "nose bleed", "sweating", "breathless", "depression", "toothache"]) expect(n(q), q).toBeGreaterThan(0);
    expect(n("diarrhoea")).toBe(n("diarrhea")); expect(kentWords("runny nose")).toBe("coryza"); expect(kentWords("coryza")).toBeNull();
  });
  test("read only well formed rubric keys", () => {
    expect(readKey(rubricKey("genitalia-male", 48901))).toEqual({ chapter: "genitalia-male", id: 48901 });
    for (const bad of ["", "mind", "../../etc-1", "mind-", "MIND-1", "mind-1234567"]) expect(readKey(bad)).toBeNull();
  });
  test("rank a worksheet by rubrics covered, then grades, then name", () => {
    const t = tally([readRemedies("acon3 bell2 nux-v1"), readRemedies("bell3 nux-v3"), readRemedies("bell1")]);
    expect(t.map((x) => [x.remedy, x.covers, x.total])).toEqual([["bell", 3, 6], ["nux-v", 2, 4], ["acon", 1, 3]]);
    expect(t[1].grades).toEqual([1, 3, 0]);
  });
  test("search remedies, papers, pages and rubrics together", () => {
    const f = searchReference("arnica");
    expect(f.remedies[0].remedy.id).toBe("arn"); expect(f.notes.length).toBeGreaterThan(2);
    expect(searchReference("placebo").pages.map((p) => p.href)).toContain("/evidence");
    expect(searchReference("sensation as if hair were pulled").remedies.some((r) => r.remedy.id === "acon")).toBe(true);
    expect(searchRubrics(read("index"), "fear thunderstorm").hits[0]).toMatchObject({ chapter: "mind", id: 43292 });
  });
  test("always compare two different remedies", () => {
    for (const [a, b] of [[undefined, undefined], ["bry", "bry"], ["rhus-t", "rhus-t"], ["nope", "nope"], ["sep", undefined]] as const) { const [x, y] = pickPair(a, b); expect(x.id).not.toBe(y.id); }
  });
});
