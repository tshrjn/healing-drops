import Link from "@/components/link";
import { NoteList } from "./notes";
import { NOTES, REMEDY_BY_ID } from "./data";
import type { Note } from "./types";
import { Ext, NoteFlag, NoteRow, READ, RESULTS, ReviewLine, Title, noteDate } from "./ui";

export function NotesIndex() {
  return <>
    <Title lead="One question, one plain answer and the main weakness, for every paper. If a trial found nothing, we say so in the same size of type.">{NOTES.length} papers in plain words</Title>
    <NoteList notes={NOTES.map(({ id, type, date, question, result, status }) => ({ id, type, date, question, result, status }))} />
    <div className="mt-10"><ReviewLine source="Published papers, linked on every page" /></div>
  </>;
}

export function NoteView({ note: n, paperHref }: { note: Note; paperHref?: string }) {
  const near = NOTES.filter((x) => x.id !== n.id).map((x) => [x.topics.filter((t) => n.topics.includes(t)).length + x.remedies.filter((t) => n.remedies.includes(t)).length * 2, x] as const).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => x[1]);
  return <article>
    <header className="pt-8 pb-6">
      <p className="mb-3 text-sm"><Link className="link" href="/notes">All paper notes</Link></p>
      <p className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"><span className="font-semibold text-ink">{n.type}</span><span>{noteDate(n.date)}</span><NoteFlag note={n} /></p>
      <h1 className="max-w-[28ch] font-display text-[2rem] leading-[1.1] font-semibold sm:text-[2.75rem]">{n.question}</h1>
    </header>
    {n.status === "retracted" && <p role="note" className="mb-6 max-w-[80ch] rounded-xl border-2 border-warn bg-warn-soft px-4 py-3"><strong className="text-warn">This paper has been retracted.</strong> The journal withdrew it. Do not cite its results as evidence.</p>}
    {n.status === "concern" && <p role="note" className="mb-6 max-w-[80ch] rounded-xl border-2 border-warn bg-warn-soft px-4 py-3"><strong className="text-warn">The data come from a retracted paper.</strong> This is the same trial, published a second time. <Link className="link" href="/notes/frass-2020-retracted">Read about the retraction</Link>.</p>}
    <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="max-w-[66ch] space-y-7 font-read text-[1.1875rem] leading-relaxed">
        <section className="border-l-4 border-green pl-5"><h2 className="font-sans text-sm font-bold text-green">{RESULTS[n.result].label}</h2><p className="mt-1">{n.found}</p></section>
        {([["How they did it", n.design], ["The main weakness", n.weakness], ["Why it is worth your time", n.why]] as const).map(([h, t]) => <section key={h}><h2 className="font-display text-[1.375rem] font-semibold">{h}</h2><p className="mt-1">{t}</p></section>)}
      </div>
      <aside aria-label="About the paper" className="space-y-5 rounded-xl border border-rule bg-card p-5 text-sm">
        <div><h2 className="font-bold">The paper</h2><p className="mt-1 font-read text-[1.0625rem] leading-snug">{n.title}</p><p className="mt-1.5 text-soft">{n.authors}. <cite>{n.journal}</cite>, {noteDate(n.date)}.</p></div>
        <div className="flex flex-wrap gap-2"><a className="btn btn-main" href={n.url} rel="noopener">{n.pmid ? "Open on PubMed" : "Open the paper"}</a>{paperHref && <Link className="btn" href={paperHref}>Record and discussion</Link>}</div>
        <div><h2 className="font-bold">How we read it</h2><p className="mt-1 text-soft">{READ[n.read]}{n.index ? <>, on <Ext href={n.readAt}>an index page</Ext> and not in the journal</> : <>, <Ext href={n.readAt}>here</Ext></>}. {n.read !== "full" && "Details in the parts we have not read could change the picture."}</p></div>
        <div><h2 className="font-bold">Funding and interests</h2><p className="mt-1 text-soft">{n.funding ?? "Not stated in what we read."}</p></div>
        {n.remedies.length > 0 && <div><h2 className="font-bold">Remedies studied</h2><p className="mt-1.5 flex flex-wrap gap-2">{n.remedies.map((r) => REMEDY_BY_ID.get(r) && <Link key={r} className="btn" href={`/remedies/${r}`}>{REMEDY_BY_ID.get(r)!.name}</Link>)}</p></div>}
        <p className="text-soft">{n.topics.join(", ")}</p>
      </aside>
    </div>
    <p className="mt-10 max-w-[66ch] text-sm text-soft">This note describes one study. It is not advice about anyone’s care, and one study rarely settles a question. <Link className="link" href="/evidence">What the evidence says overall</Link></p>
    {near.length > 0 && <section className="mt-10"><h2 className="font-display text-[1.75rem] font-semibold">Read next</h2><ul>{near.map((x) => <NoteRow key={x.id} note={x} />)}</ul></section>}
    <div className="mt-10"><ReviewLine source={<Ext href={n.url}>{n.pmid ? `PubMed ${n.pmid}` : n.journal}</Ext>} /></div>
  </article>;
}
