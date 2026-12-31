"use client";
import { Search, SlidersHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { useGo } from "./search";

export type Choice = { name: string; label: string; value: string; options: { value: string; label: string }[] };

/** One row above a list of people or institutions. A choice applies at once, and a name with Enter or its button. On a phone the choices open from a button, so that the list starts on the first screen. */
export function ListFilters({ path, label, q, choices, keep = {} }: { path: string; label: string; q?: string; choices: Choice[]; /** Goes along unseen, such as the institution whose people these are. */ keep?: Record<string, string | undefined> }) {
  const form = useRef<HTMLFormElement>(null), go = useGo(), [open, setOpen] = useState(false);
  // The first choice of each list is what the page shows without being asked, so it is not in the address.
  const set = choices.filter((c) => c.value !== c.options[0].value).length;
  const apply = () => {
    const p = new URLSearchParams();
    for (const [k, v] of new FormData(form.current!)) if (typeof v === "string" && v.trim() && v !== choices.find((c) => c.name === k)?.options[0].value) p.set(k, v.trim());
    go(p.size ? `${path}?${p}` : path);
  };
  return <form ref={form} action={path} role="search" aria-label={label} onSubmit={(e) => { e.preventDefault(); apply(); }} className="flex flex-wrap items-end gap-x-3 gap-y-2.5 border-b border-rule pb-3 sm:pb-4">
    {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
    <label className="relative min-w-0 flex-1 sm:min-w-56"><span className="rail-title block max-sm:sr-only">{label}</span>
      <input name="q" type="search" defaultValue={q} maxLength={100} placeholder={label} autoComplete="off" className="field h-10 py-1.5 pr-11" /><button className="absolute right-0 bottom-0 grid h-10 w-10 place-items-center rounded-lg text-muted hover:text-ink pointer-coarse:h-11 pointer-coarse:w-11" aria-label="Search"><Search size={17} aria-hidden /></button></label>
    <button type="button" className="btn sm:hidden" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={16} aria-hidden />Filters{set > 0 && <span className="font-normal text-muted">{set} on</span>}</button>
    {choices.map((c) => <label key={c.name} className={`min-w-44 max-sm:w-full ${open ? "" : "max-sm:hidden"}`}><span className="rail-title block">{c.label}</span>
      <select key={c.value} name={c.name} defaultValue={c.value} onChange={apply} className="field h-10 py-1.5">{c.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>)}
  </form>;
}
