"use client";
import { X } from "lucide-react";
import Link from "@/components/link";
import { useEffect, useId, useRef, useState } from "react";
import { begins, terms, words } from "@/lib/find";
import { num } from "@/lib/format";
import { Marked } from "./marked";
import { GroupName, OPTION, useGo } from "./search";

export type Choice = { id: string; name: string; /** Papers. */ n: number };
const KINDS = {
  institution: { label: "Institution", all: "Institutions", from: "/api/institutions", any: "Any institution", none: "No institution has that name." },
  journal: { label: "Journal", all: "Journals", from: "/api/journals", any: "Any journal", none: "No journal here has that name." },
};

/** Finds one institution or journal among all of them. Before anything is typed it offers the ones with the most papers in the list beside it. A choice applies at once. `to` is the address with PLACE where the choice goes. */
export function PickField({ kind, here, chosen, to, clear }: { kind: keyof typeof KINDS; here: Choice[]; chosen?: string; to: string; clear: string }) {
  const k = KINDS[kind], id = useId(), go = useGo(), ref = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState(chosen ?? ""), [typed, setTyped] = useState(false), [open, setOpen] = useState(false), [at, setAt] = useState(-1), [all, setAll] = useState<{ q: string; found: Choice[] | null }>({ q: "", found: [] });
  const text = typed ? q.trim() : "", ask = text.length > 1 ? text : "";
  useEffect(() => { setQ(chosen ?? ""); setTyped(false); }, [chosen]);
  useEffect(() => {
    if (!ask) return;
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      const found = await fetch(`${k.from}?q=${encodeURIComponent(ask)}`, { signal: stop.signal }).then((r) => (r.ok ? (r.json() as Promise<Choice[]>) : null)).catch(() => null);
      if (!stop.signal.aborted) setAll({ q: ask, found });
    }, 140);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [ask, k.from]);
  const near = here.filter((p) => !text || begins(words(p.name), text)).slice(0, text ? 8 : 40), known = new Set(near.map((p) => p.id));
  const far = ask && all.q === ask ? (all.found ?? []).filter((p) => !known.has(p.id)) : [], list = [...near, ...far], mark = terms(text);
  const failed = !!ask && all.q === ask && !all.found, none = !!ask && all.q === ask && !!all.found && !list.length;
  // The rail scrolls by itself, so the choices can open below what is in sight.
  const shown = open && list.length > 0;
  useEffect(() => { if (shown) box.current?.scrollIntoView({ block: "nearest" }); }, [shown]);
  const [of, setOf] = useState({ text, all });
  if (of.text !== text || of.all !== all) { setOf({ text, all }); setAt(-1); }
  const choose = (p: Choice) => { setOpen(false); setQ(p.name); setTyped(false); ref.current?.blur(); go(to.replace("PLACE", encodeURIComponent(p.id))); };
  const row = (p: Choice, n: number) => <div key={p.id} id={`${id}-${n}`} role="option" aria-selected={at === n} onMouseDown={(e) => e.preventDefault()} onMouseMove={() => setAt(n)} onClick={() => choose(p)} className={`${OPTION} px-3`}><span className="min-w-0"><Marked text={p.name} terms={mark} /></span><span className="shrink-0 text-muted tabular-nums">{num(p.n)}</span></div>;
  return <div className="relative">
    <label className="rail-title block" htmlFor={id}>{k.label}</label>
    <div className="relative">
      <input ref={ref} id={id} type="text" value={q} maxLength={100} autoComplete="off" spellCheck={false} placeholder="Any. Type a name" role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={open && at >= 0 ? `${id}-${at}` : undefined}
        className={`field truncate px-2 py-1.5 text-sm ${chosen ? "pr-9" : ""}`} onFocus={(e) => { e.currentTarget.select(); setOpen(true); }} onClick={() => setOpen(true)} onBlur={() => { setOpen(false); setQ(chosen ?? ""); setTyped(false); }} onChange={(e) => { setQ(e.target.value); setTyped(true); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); }
          else if (e.key === "Enter") { e.preventDefault(); if (open && list.length && (at >= 0 || text)) choose(list[Math.max(0, at)]); }
          else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && list.length) { e.preventDefault(); if (!open) return setOpen(true); const n = e.key === "ArrowDown" ? (at + 1) % list.length : at <= 0 ? list.length - 1 : at - 1; setAt(n); document.getElementById(`${id}-${n}`)?.scrollIntoView({ block: "nearest" }); }
        }} />
      {chosen && <Link href={clear} scroll={false} aria-label={k.any} className="absolute inset-y-0 right-0 grid w-9 place-items-center text-muted hover:text-ink pointer-coarse:w-11"><X size={15} aria-hidden /></Link>}
    </div>
    <div ref={box} id={`${id}-list`} role="listbox" aria-label={k.all} hidden={!open || !(list.length || none || failed)} className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-xl border border-rule bg-card py-1.5 text-sm shadow-lg shadow-ink/10">
      {open && <>
        {near.length > 0 && <div role="group" aria-label="In this list"><GroupName>In this list</GroupName>{near.map(row)}</div>}
        {far.length > 0 && <div role="group" aria-label="Elsewhere on this site"><GroupName>Elsewhere on this site</GroupName>{far.map((p, n) => row(p, near.length + n))}</div>}
        {(none || failed) && <p className="px-3 py-2 text-muted">{failed ? "The list did not load. Try again." : k.none}</p>}
      </>}
    </div>
    <span role="status" className="sr-only">{open && text ? `${list.length} ${k.all.toLowerCase()}` : ""}</span>
  </div>;
}
