"use client";
import { Check, Copy, ListPlus, Search, Trash2, X } from "lucide-react";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/link";
import { num, plural } from "@/lib/format";
import { CHAPTERS, CHAPTER_BY_ID, REMEDY_NAMES } from "./chapters";
import { setAddress, shareAddress } from "./nav";
import { matchLabels, plainLabel, readKey, readRemedies, rubricKey, tally } from "./rubrics";
import { loadChapter, loadIndex } from "./store";
import type { Grade, RubricRow } from "./types";
import { GRADE, Graded } from "./ui";

type Hit = { chapter: string; id: number; label: string };
type Open = { chapter: string; row: RubricRow; subs: RubricRow[] };
const MAX_SHEET = 12, PAGE = 40;
const EXAMPLES = ["fear crowd", "consolation", "thirst large", "stairs knee"];

export type ToolStart = { open?: string; q?: string; chapter?: string; sheet?: string; remedy?: string };

/** Search on the left, the open rubric on the right, the worksheet underneath. The address keeps all three. */
export function RepertoryTool({ start, withPages }: { start: ToolStart; withPages: string[] }) {
  const [q, setQ] = useState(start.q ?? "");
  const [chapter, setChapter] = useState(start.chapter && CHAPTER_BY_ID.has(start.chapter) ? start.chapter : "");
  const [remedy, setRemedy] = useState(start.remedy && REMEDY_NAMES[start.remedy] ? start.remedy : "");
  const [limit, setLimit] = useState(PAGE);
  const [rows, setRows] = useState<Hit[] | null>(null);
  const [bold, setBold] = useState<Set<string> | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [sheet, setSheet] = useState<{ chapter: string; row: RubricRow }[]>([]);
  const [error, setError] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const latest = useRef("");
  const query = useDeferredValue(q);
  const pages = useMemo(() => new Set(withPages), [withPages]);

  const show = useCallback(async (c: string, id: number, focus = true) => {
    const key = (latest.current = rubricKey(c, id));
    try {
      const all = await loadChapter(c), row = all.find((r) => r[0] === id);
      if (latest.current !== key || !row) return;
      setOpen({ chapter: c, row, subs: all.filter((r) => r[1].startsWith(`${row[1]}, `)) });
      setError(false);
      if (focus) requestAnimationFrame(() => { panel.current?.focus({ preventScroll: true }); if (window.matchMedia("(max-width: 63.99rem)").matches) panel.current?.scrollIntoView({ block: "start" }); });
    } catch { setError(true); }
  }, []);

  // Restore what the address asks for, once.
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    const first = start.open ? readKey(start.open) : null;
    if (first && CHAPTER_BY_ID.has(first.chapter)) void show(first.chapter, first.id, false);
    const keys = (start.sheet ?? "").split(".").map(readKey).filter((k) => k && CHAPTER_BY_ID.has(k.chapter)).slice(0, MAX_SHEET) as { chapter: string; id: number }[];
    if (keys.length) Promise.all(keys.map(async (k) => ({ chapter: k.chapter, row: (await loadChapter(k.chapter)).find((r) => r[0] === k.id) }))).then((x) => setSheet(x.filter((s) => s.row) as { chapter: string; row: RubricRow }[]), () => setError(true));
  }, [start, show]);

  // Wording is searched in the chapter file, or in the index of every chapter's wording.
  const wanted = !!query.trim() || !!chapter;
  useEffect(() => {
    if (!wanted) { setRows(null); return; }
    let live = true;
    const source = chapter ? loadChapter(chapter).then((all) => all.map((r) => ({ chapter, id: r[0], label: r[1] }))) : loadIndex().then((all) => Object.entries(all).flatMap(([c, list]) => list.map(([id, label]) => ({ chapter: c, id, label }))));
    source.then((r) => { if (live) { setRows(r); setError(false); } }, () => live && setError(true));
    return () => { live = false; };
  }, [chapter, wanted]);
  useEffect(() => {
    if (!remedy || !chapter) { setBold(null); return; }
    let live = true;
    loadChapter(chapter).then((all) => { if (live) setBold(new Set(all.filter((r) => ` ${r[2]} `.includes(` ${remedy}3 `)).map((r) => rubricKey(chapter, r[0])))); }, () => {});
    return () => { live = false; };
  }, [remedy, chapter]);
  useEffect(() => setLimit(PAGE), [query, chapter, remedy]);

  const { hits, total } = useMemo(() => {
    if (!rows) return { hits: [] as Hit[], total: 0 };
    const pool = remedy && chapter ? (bold ? rows.filter((r) => bold.has(rubricKey(r.chapter, r.id))) : []) : rows;
    if (query.trim()) return matchLabels(pool, (r) => (chapter ? r.label : `${r.label} ${r.chapter.replaceAll("-", " ")}`), query, limit);
    return { hits: pool.slice(0, limit), total: pool.length };
  }, [rows, bold, remedy, chapter, query, limit]);

  const address = useMemo(() => {
    const p = new URLSearchParams();
    if (query.trim()) p.set("q", query.trim());
    if (chapter) p.set("chapter", chapter);
    if (remedy && chapter) p.set("remedy", remedy);
    if (open) p.set("open", rubricKey(open.chapter, open.row[0]));
    if (sheet.length) p.set("sheet", sheet.map((s) => rubricKey(s.chapter, s.row[0])).join("."));
    return `/repertory${p.size ? `?${p}` : ""}`;
  }, [query, chapter, remedy, open, sheet]);
  useEffect(() => { if (begun.current) setAddress(address); }, [address]);

  const inSheet = (c: string, id: number) => sheet.some((s) => s.chapter === c && s.row[0] === id);
  const toggle = (c: string, row: RubricRow) => setSheet((s) => (s.some((x) => x.chapter === c && x.row[0] === row[0]) ? s.filter((x) => !(x.chapter === c && x.row[0] === row[0])) : s.length < MAX_SHEET ? [...s, { chapter: c, row }] : s));
  const crisis = /suicid|kill (my|him|her)self/i.test(query) || /suicid/.test(open?.row[1] ?? "");

  return <div>
    <form role="search" aria-label="Search the repertory" onSubmit={(e) => { e.preventDefault(); if (hits[0]) void show(hits[0].chapter, hits[0].id); }} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_14rem]">
      <label className="relative block"><span className="sr-only">Words in the rubric</span><Search size={19} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input id="rubric-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} autoComplete="off" spellCheck={false} placeholder="Try fear crowd, or thirst large" className="h-13 w-full rounded-xl border-2 border-ink bg-card pr-4 pl-11 text-[1.0625rem] placeholder:text-muted" /></label>
      <label className="block"><span className="sr-only">Chapter</span><select id="rubric-chapter" value={chapter} onChange={(e) => { setChapter(e.target.value); if (!e.target.value) setRemedy(""); }} className="h-13 w-full rounded-xl border border-rule-strong bg-card px-3 text-base">
        <option value="">All 37 chapters</option>{CHAPTERS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    </form>
    <div className="mt-2 flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
      {!wanted && <><span>Or start with</span>{EXAMPLES.map((x) => <button key={x} type="button" className="btn" onClick={() => setQ(x)}>{x}</button>)}</>}
      {chapter && <label className="flex flex-wrap items-center gap-2">Only rubrics with this remedy in bold
        <select id="rubric-remedy" value={remedy} onChange={(e) => setRemedy(e.target.value)} className="min-h-9 max-w-52 rounded-lg border border-rule-strong bg-card px-2 text-ink pointer-coarse:min-h-11"><option value="">Any remedy</option>{Object.entries(REMEDY_NAMES).sort((a, b) => a[1].localeCompare(b[1])).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>}
    </div>
    {error && <p role="alert" className="mt-3 rounded-lg bg-warn-soft px-3 py-2 text-warn">That part of the repertory did not load. Check your connection and try again.</p>}
    {crisis && <p role="note" className="mt-3 max-w-[80ch] rounded-lg border border-rule-strong bg-card px-4 py-3">If this search is about you or someone close to you, please talk to someone now. In India, Tele MANAS answers day and night on <strong>14416</strong>. Elsewhere, call your local emergency number.</p>}

    <div className={`mt-4 grid items-start gap-x-10 gap-y-8 ${wanted ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" : ""}`}>
      {wanted && <section aria-label="Matching rubrics" className="min-w-0">
        <p role="status" className="mb-1 text-sm text-muted">{!rows || (remedy && !bold) ? "Opening the repertory" : total ? plural(total, "rubric") : "No rubric has all of those words. Kent’s wording is old: try sadness for depression, or coryza for a cold."}</p>
        <ul>{hits.map((h) => { const key = rubricKey(h.chapter, h.id), on = !!open && open.chapter === h.chapter && open.row[0] === h.id; return <li key={key} className="border-t border-rule"><button type="button" aria-pressed={on} onClick={() => void show(h.chapter, h.id)} className="flex min-h-11 w-full items-baseline justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-sunk aria-pressed:bg-green-soft"><span className="font-read text-[1.0625rem] leading-snug">{plainLabel(h.label)}</span>{!chapter && <span className="shrink-0 text-xs text-muted">{CHAPTER_BY_ID.get(h.chapter)?.name}</span>}</button></li>; })}</ul>
        {total > hits.length && <button type="button" className="btn mt-3" onClick={() => setLimit((l) => l + 100)}>Show more</button>}
      </section>}
      <div ref={panel} tabIndex={-1} className="min-w-0 scroll-mt-4 outline-none lg:sticky lg:top-20">
        {open ? <RubricPanel open={open} pages={pages} added={inSheet(open.chapter, open.row[0])} full={sheet.length >= MAX_SHEET} onToggle={() => toggle(open.chapter, open.row)} onOpen={(id) => void show(open.chapter, id)} />
          : wanted && <p className="hidden rounded-xl border border-dashed border-rule-strong p-8 text-center text-muted lg:block">Pick a rubric to see its remedies.</p>}
      </div>
    </div>
    <Worksheet sheet={sheet} pages={pages} address={address} onRemove={(c, row) => toggle(c, row)} onClear={() => setSheet([])} onOpen={(c, id) => void show(c, id)} />
  </div>;
}

function RemedyName({ id, grade, pages }: { id: string; grade: Grade; pages: Set<string> }) {
  const text = <Graded grade={grade}>{id}</Graded>;
  return pages.has(id) ? <Link href={`/remedies/${id}`} title={REMEDY_NAMES[id]} className="underline decoration-rule-strong underline-offset-4 hover:decoration-green">{text}</Link> : <abbr title={REMEDY_NAMES[id]} className="no-underline">{text}</abbr>;
}

function RubricPanel({ open, pages, added, full, onToggle, onOpen }: { open: Open; pages: Set<string>; added: boolean; full: boolean; onToggle: () => void; onOpen: (id: number) => void }) {
  const entries = readRemedies(open.row[2]), n = (g: Grade) => entries.filter((e) => e.grade === g).length;
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [open]);
  const subs = all ? open.subs : open.subs.slice(0, 12);
  return <section aria-labelledby="open-rubric" className="rounded-xl border border-rule-strong bg-card p-4 sm:p-6">
    <p className="text-sm text-muted">{CHAPTER_BY_ID.get(open.chapter)?.name}</p>
    <h2 id="open-rubric" className="font-display text-[1.625rem] leading-tight font-semibold">{plainLabel(open.row[1])}</h2>
    <p className="mt-1 text-sm text-soft">{plural(entries.length, "remedy", "remedies")}: {num(n(3))} bold, {num(n(2))} italic, {num(n(1))} plain.</p>
    <p className="mt-4 flex max-h-[26rem] flex-wrap gap-x-3.5 gap-y-1.5 overflow-y-auto font-read text-[1.1875rem] leading-snug" tabIndex={entries.length > 120 ? 0 : undefined}>{entries.map((e) => <RemedyName key={e.remedy} id={e.remedy} grade={e.grade} pages={pages} />)}</p>
    <div className="mt-5 flex flex-wrap gap-2"><button type="button" className={`btn ${added ? "btn-on" : "btn-main"}`} aria-pressed={added} disabled={!added && full} onClick={onToggle}>{added ? <Check size={16} aria-hidden /> : <ListPlus size={16} aria-hidden />}{added ? "On your worksheet" : full ? `Worksheet is full (${MAX_SHEET})` : "Add to worksheet"}</button>
      <CopyButton text={`${CHAPTER_BY_ID.get(open.chapter)?.name}: ${open.row[1]}\n${entries.map((e) => `${e.remedy} (${e.grade})`).join(", ")}\n${shareAddress(`/repertory?open=${rubricKey(open.chapter, open.row[0])}`)}`} label="Copy rubric" /></div>
    {open.subs.length > 0 && <div className="mt-6 border-t border-rule pt-3"><h3 className="text-sm font-bold">{plural(open.subs.length, "sub-rubric")}</h3><ul>{subs.map((s) => <li key={s[0]}><button type="button" className="min-h-9 w-full py-1 text-left font-read text-[1.0625rem] leading-snug hover:text-green pointer-coarse:min-h-11" onClick={() => onOpen(s[0])}>{plainLabel(s[1].slice(open.row[1].length + 2))}</button></li>)}</ul>{!all && open.subs.length > 12 && <button type="button" className="btn mt-2" onClick={() => setAll(true)}>Show all {num(open.subs.length)}</button>}</div>}
  </section>;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"" | "done" | "failed">("");
  return <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => setState("done"), () => setState("failed")).then(() => setTimeout(() => setState(""), 2500))}><Copy size={15} aria-hidden /><span role="status">{state === "done" ? "Copied" : state === "failed" ? "Copying is blocked here" : label}</span></button>;
}

function Worksheet({ sheet, pages, address, onRemove, onClear, onOpen }: { sheet: { chapter: string; row: RubricRow }[]; pages: Set<string>; address: string; onRemove: (c: string, r: RubricRow) => void; onClear: () => void; onOpen: (c: string, id: number) => void }) {
  const result = useMemo(() => tally(sheet.map((s) => readRemedies(s.row[2]))), [sheet]);
  const [limit, setLimit] = useState(15);
  const top = result.slice(0, limit);
  return <section aria-labelledby="worksheet" className="mt-14 border-t-2 border-ink pt-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="worksheet" className="font-display text-[1.75rem] leading-tight font-semibold">Your worksheet</h2><p className="mt-1 max-w-[66ch] text-soft">Add two or more rubrics to see which remedies run through all of them. This is a counting aid for study. It cannot choose a medicine for anyone.</p></div>
      {sheet.length > 0 && <div className="flex flex-wrap gap-2"><CopyButton text={shareAddress(address)} label="Copy link" /><button type="button" className="btn" onClick={onClear}><Trash2 size={15} aria-hidden />Clear</button></div>}</div>
    {sheet.length > 0 ? <ol className="mt-4 grid gap-x-8 sm:grid-cols-2">{sheet.map((s, i) => <li key={rubricKey(s.chapter, s.row[0])} className="flex items-center gap-2 border-t border-rule py-1"><span className="w-6 shrink-0 font-bold text-green tabular-nums">{i + 1}</span><button type="button" onClick={() => onOpen(s.chapter, s.row[0])} className="min-h-9 min-w-0 flex-1 py-1 text-left font-read text-[1.0625rem] leading-snug hover:text-green">{CHAPTER_BY_ID.get(s.chapter)?.name}: {plainLabel(s.row[1]).toLowerCase()}</button><button type="button" className="quiet px-2" onClick={() => onRemove(s.chapter, s.row)} aria-label={`Remove ${plainLabel(s.row[1])}`}><X size={16} aria-hidden /></button></li>)}</ol>
      : <p className="mt-4 rounded-xl border border-dashed border-rule-strong p-6 text-muted">Nothing here yet. Open a rubric and choose “Add to worksheet”.</p>}
    {sheet.length > 1 && <>
      <div className="mt-6 overflow-x-auto" tabIndex={0} role="group" aria-label="Remedies compared across your rubrics"><table className="w-full border-collapse text-[0.9375rem]">
        <caption className="sr-only">Grade of each remedy in each rubric: 3 bold, 2 italic, 1 plain</caption>
        <thead><tr className="border-b border-ink text-left"><th scope="col" className="sticky left-0 bg-paper py-2 pr-3">Remedy</th>{sheet.map((s, i) => <th key={i} scope="col" title={plainLabel(s.row[1])} className="px-1 text-center text-green">{i + 1}</th>)}<th scope="col" className="px-2 text-right">Rubrics</th><th scope="col" className="pl-2 text-right">Grades</th></tr></thead>
        <tbody>{top.map((t) => <tr key={t.remedy} className="border-b border-rule"><th scope="row" className="sticky left-0 max-w-[9.5rem] bg-paper py-1.5 pr-3 text-left font-medium sm:max-w-none">{pages.has(t.remedy) ? <Link className="link" href={`/remedies/${t.remedy}`}>{REMEDY_NAMES[t.remedy]}</Link> : REMEDY_NAMES[t.remedy]}</th>{t.grades.map((g, i) => <td key={i} className="px-1 text-center tabular-nums">{g ? <span className={GRADE[g].cls}>{g}</span> : <span className="text-rule-strong" aria-label="not listed">·</span>}</td>)}<td className="px-2 text-right tabular-nums">{t.covers}/{sheet.length}</td><td className="pl-2 text-right font-bold tabular-nums">{t.total}</td></tr>)}</tbody></table></div>
      <p className="mt-2 text-sm text-muted">Sorted by how many rubrics list the remedy, then by the sum of its grades. {num(result.length)} remedies appear at least once. {result.length > limit && <button type="button" className="link" onClick={() => setLimit((l) => l + 25)}>Show 25 more</button>}</p>
    </>}
  </section>;
}
