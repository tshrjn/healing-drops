"use client";
import { useMemo, useState } from "react";
import { plural } from "@/lib/format";
import type { Note } from "./types";
import { NoteRow, RESULTS, type NoteBrief } from "./ui";

/** Filters run in the browser because the whole list is already on the page. */
export function NoteList({ notes }: { notes: NoteBrief[] }) {
  const [result, setResult] = useState<Note["result"] | "">("");
  const [type, setType] = useState("");
  const types = useMemo(() => [...new Set(notes.map((n) => n.type))].sort(), [notes]);
  const shown = notes.filter((n) => (!result || n.result === result) && (!type || n.type === type));
  return <>
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by result">
      <button type="button" className={`btn ${result ? "" : "btn-on"}`} aria-pressed={!result} onClick={() => setResult("")}>All results</button>
      {(Object.keys(RESULTS) as Note["result"][]).map((r) => <button key={r} type="button" className={`btn ${result === r ? "btn-on" : ""}`} aria-pressed={result === r} onClick={() => setResult(r)}>{RESULTS[r].label}<span className="font-normal text-muted tabular-nums">{notes.filter((n) => n.result === r).length}</span></button>)}
      <label className="ml-auto"><span className="sr-only">Kind of study</span><select id="note-type" value={type} onChange={(e) => setType(e.target.value)} className="min-h-9 rounded-full border border-rule-strong bg-card px-3 text-sm font-semibold pointer-coarse:min-h-11"><option value="">Every kind of study</option>{types.map((t) => <option key={t}>{t}</option>)}</select></label>
    </div>
    <p role="status" className="mt-3 text-sm text-muted">{plural(shown.length, "paper")}</p>
    <ul className="grid gap-x-12 lg:grid-cols-2">{shown.map((n) => <NoteRow key={n.id} note={n} />)}</ul>
  </>;
}
