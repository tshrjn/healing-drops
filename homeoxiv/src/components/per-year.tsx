import { catalog } from "@/lib/catalog";
import { num, plural } from "@/lib/format";
import Link from "@/components/link";
import { OneStop } from "./one-stop";

/** A strip of thin bars from the first year to the last. It counts papers and says nothing of what they found. Each bar leads to the papers of its year, and shows its count under the mouse or the keyboard. */
export async function PerYear({ kind, id, path }: { kind: "author" | "institution"; id: string; path: string }) {
  const n = await catalog.years(kind, id), had = Object.keys(n).map(Number), first = Math.min(...had), last = Math.max(...had), most = Math.max(...Object.values(n));
  // Two bars or fewer say less than the list of papers does.
  if (had.length < 3) return null;
  const years = Array.from({ length: last - first + 1 }, (_, i) => first + i), top = had.find((y) => n[y] === most)!, ties = had.filter((y) => n[y] === most).length;
  return <section aria-labelledby="per-year">
    <h2 id="per-year" className="rail-title mb-0">Papers per year</h2>
    <p className="text-sm text-muted">{ties > 1 ? `At most ${num(most)} in a year.` : `Most in ${top}, with ${num(most)}.`}<span className="sr-only"> The left and right arrow keys move from year to year.</span></p>
    <OneStop className="mt-3 flex h-14 items-stretch border-b border-rule-strong">{years.map((y, i) => <li key={y} className="relative flex min-w-0 flex-1 justify-center">{n[y] > 0 && <Link href={`${path}?from=${y}&to=${y}`} tabIndex={y === last ? 0 : -1} aria-label={`${y}: ${plural(n[y], "paper")}`} className="group flex w-full items-end justify-center rounded-t-sm outline-offset-2">
      <span className="w-[calc(100%-2px)] max-w-6 rounded-t-[min(4px,40%)] bg-bar group-hover:bg-ink group-focus-visible:bg-ink" style={{ height: `${Math.max(6, (n[y] / most) * 100)}%` }} />
      <span aria-hidden className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md border border-rule bg-card px-2 py-1 text-[0.8125rem] whitespace-nowrap shadow-md shadow-ink/10 group-hover:block group-focus-visible:block ${i < years.length / 3 ? "left-0" : i > (years.length * 2) / 3 ? "right-0" : ""}`}><strong>{plural(n[y], "paper")}</strong> <span className="text-muted">{y}</span></span>
    </Link>}</li>)}</OneStop>
    <p aria-hidden className="mt-1 flex justify-between text-[0.8125rem] text-muted tabular-nums"><span>{first}</span><span>{last}</span></p>
  </section>;
}
