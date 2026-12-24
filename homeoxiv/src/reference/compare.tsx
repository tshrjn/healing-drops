"use client";
import { useEffect, useState } from "react";
import Link from "@/components/link";
import { num } from "@/lib/format";
import { CHAPTERS } from "./chapters";
import { useGo } from "./nav";
import { plainLabel, rubricHref } from "./rubrics";
import { loadChapter } from "./store";
import type { RubricRow } from "./types";

type Option = { id: string; name: string };
export function ComparePicker({ a, b, options }: { a: string; b: string; options: Option[] }) {
  const go = useGo();
  const Pick = ({ id, value, other, label }: { id: "a" | "b"; value: string; other: string; label: string }) => <label className="block min-w-0"><span className="mb-1 block text-sm font-bold">{label}</span><select id={`compare-${id}`} value={value} onChange={(e) => go(id === "a" ? `/compare?a=${e.target.value}&b=${other}` : `/compare?a=${other}&b=${e.target.value}`)} className="h-12 w-full rounded-xl border-2 border-ink bg-card px-3 font-display text-lg font-semibold">{options.map((o) => <option key={o.id} value={o.id} disabled={o.id === other}>{o.name}</option>)}</select></label>;
  return <div className="grid grid-cols-2 gap-3 sm:gap-8">{Pick({ id: "a", value: a, other: b, label: "First remedy" })}{Pick({ id: "b", value: b, other: a, label: "Second remedy" })}</div>;
}

/** The grade of a remedy in a rubric, or 0 when it is not listed. */
const has = (row: RubricRow, remedy: string) => { for (const x of row[2].split(" ")) if (x.slice(0, -1) === remedy) return Number(x.at(-1)); return 0; };

/** Where Kent separates two remedies: both in bold, or one in bold and the other missing. */
export function CompareRubrics({ a, b }: { a: Option; b: Option }) {
  const [chapter, setChapter] = useState("mind");
  const [rows, setRows] = useState<RubricRow[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { let live = true; setRows(null); loadChapter(chapter).then((r) => { if (live) { setRows(r); setError(false); } }, () => live && setError(true)); return () => { live = false; }; }, [chapter]);
  const groups = rows && [
    { title: `Bold for ${a.name}, and ${b.name} is not listed`, rows: rows.filter((r) => has(r, a.id) === 3 && !has(r, b.id)) },
    { title: `Bold for ${b.name}, and ${a.name} is not listed`, rows: rows.filter((r) => has(r, b.id) === 3 && !has(r, a.id)) },
    { title: "Bold for both", rows: rows.filter((r) => has(r, a.id) === 3 && has(r, b.id) === 3) },
  ];
  return <section aria-labelledby="split" className="mt-12"><div className="flex flex-wrap items-end justify-between gap-3"><h2 id="split" className="font-display text-[1.75rem] leading-tight font-semibold">Where Kent tells them apart</h2>
    <label className="flex items-center gap-2 text-sm font-bold">Chapter<select id="compare-chapter" value={chapter} onChange={(e) => setChapter(e.target.value)} className="min-h-11 rounded-lg border border-rule-strong bg-card px-3 text-base font-normal">{CHAPTERS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
    {error && <p role="alert" className="mt-3 text-warn">That chapter did not load. Check your connection and pick it again.</p>}
    {!rows && !error && <p role="status" className="mt-3 text-muted">Opening the chapter</p>}
    {groups && <div className="mt-4 grid gap-8 md:grid-cols-3">{groups.map((g) => <Group key={g.title} chapter={chapter} {...g} />)}</div>}
  </section>;
}
function Group({ title, rows, chapter }: { title: string; rows: RubricRow[]; chapter: string }) {
  const [limit, setLimit] = useState(15);
  return <section className="min-w-0"><h3 className="border-b-2 border-ink pb-1 font-bold">{title} <span className="font-normal text-muted">{num(rows.length)}</span></h3>
    {rows.length ? <ul>{rows.slice(0, limit).map((r) => <li key={r[0]} className="border-b border-rule"><Link href={rubricHref(chapter, r[0])} className="block py-1.5 font-read text-[1.0625rem] leading-snug hover:text-green pointer-coarse:py-2.5">{plainLabel(r[1])}</Link></li>)}</ul> : <p className="py-2 text-muted">None in this chapter.</p>}
    {rows.length > limit && <button type="button" className="btn mt-3" onClick={() => setLimit((l) => l + 50)}>Show more</button>}</section>;
}
