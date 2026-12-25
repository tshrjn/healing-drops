import type { Metadata } from "next";
import Link from "@/components/link";
import { PageHead } from "@/components/page-head";
import { catalog } from "@/lib/catalog";
import { authorHref, institutionHref, num, plural } from "@/lib/format";
import { TOPICS } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "Explore", description: "Browse homeopathy research by condition, field, institution and author.", alternates: { canonical: "/explore" } };

const Directory = ({ title, note, items }: { title: string; note: string; items: { id: string; href: string; name: string; sub?: string | null; n: number }[] }) => (
  <section><h2 className="font-display text-xl font-semibold">{title}</h2><p className="mb-2 text-sm text-muted">{note}</p>
    <ol>{items.map((i) => <li key={i.id} className="border-t border-rule first:border-0"><Link href={i.href} className="flex min-h-11 items-center justify-between gap-4 py-1.5 hover:text-green"><span className="min-w-0"><span className="font-medium">{i.name}</span>{i.sub && <span className="text-sm text-muted">, {i.sub}</span>}</span><span className="text-sm text-muted tabular-nums">{num(i.n)}</span></Link></li>)}</ol>
    {!items.length && <p className="text-soft">None in the catalogue yet.</p>}
  </section>
);

export default async function Explore() {
  const [stats, places, people] = await Promise.all([catalog.stats(), catalog.institutions({ limit: 20 }), catalog.authors({ limit: 20 })]);
  return <>
    <PageHead title="Explore"><p>{plural(stats.papers, "paper")} about homeopathy{stats.mentions > 0 && <> and {num(stats.mentions)} more that only {stats.mentions === 1 ? "mentions" : "mention"} it</>}, from {plural(stats.institutions, "institution")} and {plural(stats.authors, "author")}.</p></PageHead>
    {(["Condition", "Field"] as const).map((g) => <section key={g} className="mb-8"><h2 className="mb-1 font-display text-xl font-semibold">{g === "Condition" ? "Conditions" : "Fields"}</h2>
      <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{TOPICS.filter((t) => t.group === g).map((t) => <li key={t.id} className="border-t border-rule"><Link href={`/topic/${t.id}`} className="group block py-3"><span className="flex items-baseline justify-between gap-3"><span className="font-semibold group-hover:text-green">{t.name}</span><span className="text-sm text-muted tabular-nums">{num(stats.topics[t.id] ?? 0)}</span></span><span className="block text-sm text-soft">{t.blurb}</span></Link></li>)}</ul>
    </section>)}
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-2">
      <Directory title="Institutions" note="By number of papers here. Taken from author addresses." items={places.map((i) => ({ id: i.id, href: institutionHref(i.id), name: i.name, sub: i.country && !i.name.includes(i.country) ? i.country : null, n: i.paperCount }))} />
      <Directory title="Authors" note="By number of papers here. It is a count, not a ranking of quality." items={people.map((a) => ({ id: a.id, href: authorHref(a.id), name: a.name, n: a.paperCount }))} />
    </div>
  </>;
}
