import { catalog } from "@/lib/catalog";
import { num, plural } from "@/lib/format";
import type { ListOf } from "@/lib/lists";
import { feedHref, listQuery } from "@/lib/params";
import Link from "@/components/link";
import { OneStop } from "./one-stop";

/**
 * A strip of thin bars from the first year to the last. It counts papers and says nothing of what they found. Each bar leads to the papers of its year, and shows its
 * count under the mouse or the keyboard. The other filters of the list stay on, and count for the bars as well, so a bar has the papers that its link leads to. The
 * years stay the same, so that nothing moves while someone filters.
 */
export async function PerYear({ path, state, fallback, scope }: ListOf) {
  const [all, n] = await Promise.all([catalog.years({ sort: "new", ...scope }), catalog.years({ ...listQuery(state, scope), page: undefined, from: undefined, to: undefined })]);
  const sum = (x: Record<string, number>) => Object.values(x).reduce((a, b) => a + b, 0), every = Object.keys(all).map(Number), first = Math.min(...every), last = Math.max(...every);
  // Two bars or fewer say less than the list of papers does.
  if (every.length < 3) return null;
  const had = Object.keys(n).map(Number), most = Math.max(0, ...Object.values(n)), years = Array.from({ length: last - first + 1 }, (_, i) => first + i), top = had.find((y) => n[y] === most), ties = had.filter((y) => n[y] === most).length, stop = had.at(-1);
  return <section aria-labelledby="per-year">
    <div className="max-lg:flex max-lg:flex-wrap max-lg:items-baseline max-lg:justify-between max-lg:gap-x-3"><h2 id="per-year" className="rail-title mb-0">Papers per year</h2>
    <p className="text-sm text-muted">{!most ? "None match the filters." : ties > 1 ? `At most ${num(most)} in a year.` : `Most in ${top}, with ${num(most)}.`}{most > 0 && sum(n) < sum(all) && " As filtered."}<span className="sr-only"> The left and right arrow keys move from year to year.</span></p></div>
    <OneStop key={had.join()} className="mt-1 flex h-11 items-stretch lg:mt-3 lg:h-14 border-b border-rule-strong">{years.map((y, i) => { const on = state.from === y && state.to === y; return <li key={y} className="relative flex min-w-0 flex-1 justify-center">{n[y] > 0 && <Link href={feedHref(path, state, on ? { from: undefined, to: undefined } : { from: y, to: y }, fallback)} scroll={false} aria-current={on ? "true" : undefined} tabIndex={y === stop ? 0 : -1} aria-label={`${y}: ${plural(n[y], "paper")}`} className="group flex w-full items-end justify-center rounded-t-sm outline-offset-2">
      <span className="w-[calc(100%-2px)] max-w-6 rounded-t-[min(4px,40%)] bg-bar group-hover:bg-ink group-focus-visible:bg-ink group-aria-[current]:bg-ink" style={{ height: `${Math.max(6, (n[y] / most) * 100)}%` }} />
      <span aria-hidden className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md border border-rule bg-card px-2 py-1 text-note whitespace-nowrap shadow-md shadow-ink/10 group-hover:block group-focus-visible:block ${i < years.length / 3 ? "left-0" : i > (years.length * 2) / 3 ? "right-0" : ""}`}><strong>{plural(n[y], "paper")}</strong> <span className="text-muted">{y}</span></span>
    </Link>}</li>; })}</OneStop>
    <p aria-hidden className="mt-1 flex justify-between text-note text-muted tabular-nums"><span>{first}</span><span>{last}</span></p>
  </section>;
}
