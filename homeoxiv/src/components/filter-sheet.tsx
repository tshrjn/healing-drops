"use client";
import { SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "@/components/link";
import { num, plural } from "@/lib/format";
import { Sheet } from "./share";

/**
 * The filters stand beside the list on a wide screen, and in a sheet from the bottom on a narrow one. They are in the page once:
 * while the sheet is open they are in it, and otherwise at the side, which a narrow screen does not show.
 */
export function FilterSheet({ on, total, clear, children }: { /** How many filters are on. */ on: number; /** Papers in the list as it is. */ total: number; clear: string; children: React.ReactNode }) {
  const here = useSearchParams().toString(), [open, setOpen] = useState(false), [from, setFrom] = useState<string | null>(null);
  // From a tap on a choice until the list for it is there.
  const busy = from === here;
  return <>
    <Sheet title="Filters" onToggle={(o) => { setOpen(o); setFrom(null); }}
      button={(show) => <button type="button" className="btn lg:hidden" aria-haspopup="dialog" onClick={show}><SlidersHorizontal size={16} aria-hidden />Filters{on > 0 && <span className="font-normal text-muted">{num(on)} on</span>}</button>}
      footer={<form method="dialog" className="flex items-center gap-2 border-t border-rule px-5 py-3">
        <button className="btn btn-main flex-1" aria-busy={busy}><span aria-live="polite" className={busy ? "opacity-60" : ""}>{total ? `Show ${plural(total, "paper")}` : "No papers match"}</span></button>
        {on > 0 && <Link href={clear} scroll={false} className="btn" onClick={() => setFrom(here)}>Clear</Link>}
      </form>}>
      <div className="px-5 py-4" onClickCapture={(e) => { if ((e.target as Element).closest("a")) setFrom(here); }}>{children}</div>
    </Sheet>
    <div data-rail className="max-lg:hidden">{!open && children}</div>
  </>;
}
