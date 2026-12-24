import Link from "@/components/link";
import { num } from "@/lib/format";
import { CHAPTER_BY_ID } from "./chapters";
import { plainLabel, rubricHref } from "./rubrics";
import { searchReference, type RubricHits } from "./search";
import { KindIcon, NoteFlag, RESULTS, Support, needsSupport } from "./ui";

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="min-w-0"><h2 className="border-b-2 border-ink pb-1 font-bold">{title}</h2>{children}</section>;

export function ReferenceResults({ q, rubrics }: { q: string; rubrics: RubricHits }) {
  const { remedies, notes, pages } = searchReference(q);
  const n = remedies.length + notes.length + pages.length + rubrics.total;
  if (!n) return null;
  return <>{needsSupport(`${q} ${rubrics.hits.map((h) => h.label).join(" ")}`) && <div className="mb-6"><Support /></div>}<div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
    {(remedies.length > 0 || pages.length > 0) && <Box title={remedies.length ? "Remedies" : "Pages"}><ul>{remedies.map(({ remedy: r, quote }) => <li key={r.id} className="border-b border-rule"><Link href={`/remedies/${r.id}`} className="block py-2 hover:text-green"><span className="flex items-center gap-2 font-display text-[1.0625rem] font-semibold"><KindIcon kind={r.substance.kind} size={14} />{r.name}</span>{quote && <span className="mt-0.5 block font-read text-soft">{quote}</span>}</Link></li>)}{pages.map((p) => <li key={p.href} className="border-b border-rule"><Link href={p.href} className="block py-2 font-display text-[1.0625rem] font-semibold hover:text-green">{p.title}</Link></li>)}</ul></Box>}
    {rubrics.total > 0 && <Box title="Kent’s rubrics"><ul>{rubrics.hits.map((h) => <li key={`${h.chapter}${h.id}`} className="border-b border-rule"><Link href={rubricHref(h.chapter, h.id)} className="flex items-baseline justify-between gap-3 py-2 font-read text-[1.0625rem] leading-snug hover:text-green"><span>{plainLabel(h.label)}</span><span className="shrink-0 font-sans text-xs text-muted">{CHAPTER_BY_ID.get(h.chapter)?.name}</span></Link></li>)}</ul>{rubrics.total > rubrics.hits.length && <Link className="link mt-2 inline-block" href={`/repertory?q=${encodeURIComponent(q)}`}>All {num(rubrics.total)} rubrics</Link>}</Box>}
    {notes.length > 0 && <Box title="Papers explained"><ul>{notes.map((x) => <li key={x.id} className="border-b border-rule"><Link href={`/notes/${x.id}`} className="block py-2 hover:text-green"><span className="block font-display text-[1.0625rem] leading-snug font-semibold">{x.question}</span><span className="text-sm text-muted">{RESULTS[x.result].label} <NoteFlag note={x} /></span></Link></li>)}</ul></Box>}
  </div></>;
}
