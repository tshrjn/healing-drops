"use client";
import { ArrowLeft, ArrowRight, ExternalLink, X } from "lucide-react";
import { useRef, useState } from "react";
import type { Figure } from "@/lib/types";
import { CommentOnFigure } from "./quoting";

/* The files are already small and sit on a public bucket, so they are plain images. */
/* eslint-disable @next/next/no-img-element */

/** The figures that the licence lets us show. Any of them opens larger, with the full caption and credit, and the arrow keys go to the next. */
export function Figures({ items, canComment, beside }: { items: Figure[]; canComment: boolean; /** In the narrow column beside a PDF. */ beside?: boolean }) {
  const box = useRef<HTMLDialogElement>(null), [at, setAt] = useState<number | null>(null);
  const name = (n: number) => items[n].label ?? (items.length > 1 ? `Figure ${n + 1} of ${items.length} shown here` : "Figure"), alt = (n: number) => `${name(n)} from the paper${items[n].caption ? ", described in its caption" : ""}`;
  const credit = (f: Figure) => <span className="text-muted">{f.attribution}. {f.license}.</span>;
  // A link, so that it can still be opened in a new tab.
  const opens = (n: number) => ({ href: items[n].url, "aria-haspopup": "dialog" as const, onClick: (e: React.MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setAt(n); box.current?.showModal(); } });
  const step = (by: number) => setAt((n) => (n === null ? n : Math.min(items.length - 1, Math.max(0, n + by))));
  const first = items[0], big = at === null ? null : items[at];
  return <section id="figure" data-anchor="figure" aria-label={items.length > 1 ? "Figures" : "Figure"}>
    <figure>
      <a {...opens(0)} className="block cursor-zoom-in"><img src={first.url} alt={alt(0)} loading="lazy" className="aspect-4/3 max-h-96 w-full rounded-lg border border-rule bg-white object-contain p-1" /></a>
      <figcaption className="mt-2 max-w-[70ch] text-sm text-soft">{first.label && <strong className="text-ink">{first.label}. </strong>}{first.caption} {credit(first)}</figcaption>
      {canComment && <CommentOnFigure caption={first.caption.slice(0, 200)} />}
    </figure>
    {items.length > 1 && <ul aria-label="More figures" className={`mt-4 grid grid-cols-2 gap-x-4 gap-y-4 ${beside ? "" : "sm:grid-cols-4"}`}>{items.slice(1).map((f, i) => <li key={f.url}>
      <a {...opens(i + 1)} className="group block cursor-zoom-in text-note text-soft"><img src={f.url} alt={alt(i + 1)} loading="lazy" className="aspect-4/3 w-full rounded-md border border-rule bg-white object-contain p-1 group-hover:border-control" /><span className="mt-1.5 line-clamp-2">{f.label && <strong className="text-ink">{f.label}. </strong>}{f.caption}</span></a>
    </li>)}</ul>}
    <dialog ref={box} aria-label={at === null ? "Figure" : name(at)} onClose={() => setAt(null)} onClick={(e) => { if (e.target === box.current) box.current.close(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); step(e.key === "ArrowRight" ? 1 : -1); } }} className="m-auto max-h-[96dvh] w-[min(76rem,96vw)] max-w-none rounded-2xl border border-rule bg-card text-ink outline-none backdrop:bg-black/70">
      {big && at !== null && <div className="flex max-h-[95dvh] flex-col">
        <div className="flex items-center gap-1 border-b border-rule py-1.5 pr-2 pl-5"><p aria-live="polite" className="mr-auto min-w-0 truncate font-semibold">{name(at)}</p>
          {items.length > 1 && <><button type="button" className="quiet px-2.5 aria-disabled:opacity-40" aria-label="Previous figure" aria-disabled={at === 0} onClick={() => step(-1)}><ArrowLeft size={17} aria-hidden /></button><button type="button" className="quiet px-2.5 aria-disabled:opacity-40" aria-label="Next figure" aria-disabled={at === items.length - 1} onClick={() => step(1)}><ArrowRight size={17} aria-hidden /></button></>}
          <form method="dialog"><button className="quiet px-3"><X size={17} aria-hidden />Close</button></form></div>
        <div className="overflow-auto">
          <div className="grid place-items-center bg-white p-3"><img key={big.url} src={big.url} alt={alt(at)} className="h-auto max-h-[68dvh] w-full object-contain" /></div>
          <div className="px-5 py-4 text-sm text-soft"><p className="max-w-[90ch]">{big.caption} {credit(big)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4"><a className="link inline-flex items-center gap-1.5 py-1" href={big.url} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden />Open the file</a>{canComment && <span onClick={() => box.current?.close()}><CommentOnFigure caption={big.caption.slice(0, 200)} /></span>}</div></div>
        </div>
      </div>}
    </dialog>
  </section>;
}
