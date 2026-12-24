import Link from "@/components/link";
import { num, plural } from "@/lib/format";
import { CHAPTER_BY_ID, RUBRIC_COUNT } from "./chapters";
import { REMEDIES, REMEDY_BY_ID, notesFor } from "./data";
import { cap, plainLabel, rubricHref } from "./rubrics";
import type { Remedy, RubricRef } from "./types";
import { Ext, KindIcon, Notice, NoteRow, ReviewLine, Rich, Title } from "./ui";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const BOERICKE = "https://archive.org/details/in.ernet.dli.2015.125811";

export function RemedyIndex() {
  const by = new Map<string, Remedy[]>();
  for (const r of [...REMEDIES].sort((a, b) => a.name.localeCompare(b.name))) by.set(r.name[0], [...(by.get(r.name[0]) ?? []), r]);
  return <>
    <Title lead="Boericke’s text and Kent’s rubrics on one page for each remedy, with the research beside them and the page number to cite.">Thirty remedies, straight from the books</Title>
    <Notice />
    <nav aria-label="A to Z" className="mt-6 flex flex-wrap gap-1">{LETTERS.map((l) => by.has(l) ? <a key={l} href={`#letter-${l}`} className="grid size-9 place-items-center rounded-md font-display text-lg font-semibold text-green hover:bg-sunk pointer-coarse:size-11">{l}</a> : <span key={l} aria-hidden className="hidden size-9 place-items-center font-display text-lg text-rule-strong sm:grid">{l}</span>)}</nav>
    <div className="mt-4">{[...by].map(([l, list]) => <section key={l} id={`letter-${l}`} aria-label={l} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-t border-rule py-3 sm:grid-cols-[5rem_minmax(0,1fr)]">
      <h2 aria-hidden className="font-display text-3xl leading-none font-semibold text-green sm:text-5xl">{l}</h2>
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">{list.map((r) => <li key={r.id}><Link href={`/remedies/${r.id}`} className="group flex min-h-11 items-start gap-3 py-2"><span className="mt-1 text-muted"><KindIcon kind={r.substance.kind} /></span><span className="min-w-0"><span className="block font-display text-[1.1875rem] leading-tight font-semibold group-hover:text-green">{r.name}</span><span className="text-sm text-muted">{r.substance.common}, <span className="italic">{r.abbr}</span></span></span></Link></li>)}</ul>
    </section>)}</div>
    <section className="mt-8 max-w-[66ch] space-y-2 text-soft"><h2 className="font-display text-xl font-semibold text-ink">Why only thirty?</h2><p>Each entry was compared with a scan of the 1922 book, sentence by sentence, and anything the scan does not have is marked. More remedies will follow the same way. Until then, the <Link className="link" href="/repertory">repertory</Link> covers over 600 remedies.</p></section>
  </>;
}

const list = (refs: RubricRef[]) => refs.map(([c, id, label], i) => <span key={id}>{i > 0 && " and "}<Link className="link" href={rubricHref(c, id)}>{CHAPTER_BY_ID.get(c)?.name}: {plainLabel(label).toLowerCase()}</Link></span>);
const modalities = (r: Remedy) => {
  const lines = r.sections.find((s) => s.h === "Modalities")?.p.flat().map((l) => l[0]).filter((t) => t !== "~") ?? [];
  return lines.join(" ");
};

export function RemedyView({ remedy: r }: { remedy: Remedy }) {
  const notes = notesFor(r.id);
  const chapters = new Map<string, Remedy["rubrics"]>();
  for (const x of r.rubrics) chapters.set(x[0], [...(chapters.get(x[0]) ?? []), x]);
  const toc = [["boericke", "Boericke’s entry"], ["kent", "Kent’s rubrics"], ["compare", "Compare"], ["research", "Research"], ["safety", "Safety"]];
  return <article>
    <header className="grid gap-5 pt-8 pb-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
      <div>
        <p className="mb-2 text-sm"><Link className="link" href="/remedies">All remedies</Link></p>
        <h1 className="font-display text-[2.375rem] leading-[1.05] font-semibold break-words sm:text-[3.5rem]">{r.name}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[1.0625rem] text-soft"><span className="inline-flex items-center gap-2"><KindIcon kind={r.substance.kind} size={18} />{r.substance.common}</span><span>In Kent: <strong className="text-ink">{r.abbr}</strong></span></p>
      </div>
      <dl className="grid grid-cols-3 gap-3 border-y border-rule py-3 text-center">{([["Bold", r.counts[0], "font-bold"], ["Italic", r.counts[1], "italic"], ["Plain", r.counts[2], ""]] as const).map(([k, n, cls]) => <div key={k} className="flex flex-col-reverse"><dt className="text-xs text-muted">{k} in Kent</dt><dd className={`font-display text-2xl tabular-nums ${cls}`}>{num(n)}</dd></div>)}</dl>
    </header>
    <Notice />
    <div className="mt-8 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[10rem_minmax(0,1fr)]">
      <nav aria-label="On this page" className="flex flex-wrap gap-x-4 gap-y-1 text-sm lg:sticky lg:top-20 lg:block lg:space-y-1">{toc.map(([id, t]) => <a key={id} href={`#${id}`} className="block py-1.5 font-semibold text-soft hover:text-green">{t}</a>)}</nav>
      <div className="min-w-0 space-y-14">
        <section aria-labelledby="boericke">
          <h2 id="boericke" className="font-display text-[1.75rem] leading-tight font-semibold">Boericke’s entry</h2>
          <p className="mt-1 max-w-[66ch] text-sm text-soft">From William Boericke’s <cite>Pocket Manual of Homœopathic Materia Medica</cite>. Page {r.pages[0]} onwards in the 1922 edition. {num(r.lines - r.later)} of {num(r.lines)} sentences match a <Ext href={BOERICKE}>scan of that book</Ext>. The rest are <span className="border-b border-dotted border-muted">underlined with dots</span>: they probably come from a later edition{r.missing ? `, or from pages ${r.missing[0]} and ${r.missing[1]}, which the scan is missing` : ""}.{r.doses > 0 && ` We left out ${plural(r.doses, "line")} about doses.`} The section on dosage is not reproduced.</p>
          <div className="mt-5 max-w-[68ch] font-read text-[1.125rem] leading-relaxed">{r.sections.map((s) => <section key={s.h} className="border-t border-rule py-3.5 sm:grid sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-5">
            <h3 className="font-sans text-[0.9375rem] leading-7 font-bold break-words">{s.h === "Overview" ? "Overview" : cap(s.h.toLowerCase())}</h3>
            <div className="space-y-2">{s.p.map((para, i) => <p key={i}>{para.map(([t, later], j) => <span key={j}>{j > 0 && " "}{t === "~" ? <span className="font-sans text-sm text-muted">[dose note left out]</span> : later ? <span className="border-b border-dotted border-muted"><Rich text={t} /></span> : <Rich text={t} />}</span>)}</p>)}</div>
          </section>)}</div>
        </section>
        <section aria-labelledby="kent">
          <h2 id="kent" className="font-display text-[1.75rem] leading-tight font-semibold">Where Kent prints {r.name} in bold</h2>
          <p className="mt-1 max-w-[66ch] text-soft">Bold is the highest of Kent’s three grades. {r.name} has it in {num(r.counts[0])} rubrics here. These {r.rubrics.length} are among the most selective, because few other remedies share them. <Link className="link" href="/repertory/how-to-read">How to read a rubric</Link></p>
          <div className="mt-4 columns-1 gap-10 md:columns-2">{[...chapters].map(([c, rows]) => <section key={c} className="mb-4 break-inside-avoid"><h3 className="mb-0.5 font-bold"><Link href={`/repertory/${c}`} className="hover:text-green">{CHAPTER_BY_ID.get(c)?.name}</Link></h3><ul>{rows.map(([, id, label, size]) => <li key={id} className="border-t border-rule/70"><Link href={rubricHref(c, id)} className="flex min-h-9 items-baseline justify-between gap-3 py-1.5 font-read text-[1.0625rem] leading-snug hover:text-green pointer-coarse:min-h-11"><span>{plainLabel(label)}</span><span className="shrink-0 font-sans text-xs text-muted tabular-nums">{size} remedies</span></Link></li>)}</ul></section>)}</div>
        </section>
        <section aria-labelledby="compare">
          <h2 id="compare" className="font-display text-[1.75rem] leading-tight font-semibold">Three remedies to compare</h2>
          <p className="mt-1 max-w-[66ch] text-soft">Of the 30, these share the largest part of their bold rubrics with {r.name}. The wording is Boericke’s and Kent’s.</p>
          <ul className="mt-4 space-y-6">{r.compare.map((c) => { const o = REMEDY_BY_ID.get(c.id)!; return <li key={c.id} className="border-t border-rule pt-4">
            <h3 className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><Link href={`/remedies/${o.id}`} className="font-display text-xl font-semibold hover:text-green">{o.name}</Link><Link className="link text-sm" href={`/compare?a=${r.id}&b=${o.id}`}>Side by side</Link></h3>
            <p className="mt-1 max-w-[68ch] font-read text-[1.0625rem]"><Rich text={modalities(o)} /></p>
            <p className="mt-1.5 max-w-[80ch] text-sm text-soft">{num(c.shared)} bold rubrics in common.{c.here.length > 0 && <> Kent lists {r.name} but not {o.name} under {list(c.here)}.</>}{c.there.length > 0 && <> He lists {o.name} but not {r.name} under {list(c.there)}.</>}</p>
          </li>; })}</ul>
        </section>
        <section aria-labelledby="research">
          <h2 id="research" className="font-display text-[1.75rem] leading-tight font-semibold">Research on {r.name}</h2>
          {notes.length ? <><p className="mt-1 max-w-[66ch] text-soft">{plural(notes.length, "paper")} in our index {notes.length === 1 ? "tests" : "test"} it. Null results get the same space as positive ones.</p><ul className="mt-2">{notes.map((n) => <NoteRow key={n.id} note={n} />)}</ul></>
            : <p className="mt-1 max-w-[66ch] text-soft">No controlled trial found in our index. That means we have not found one so far, not that nobody has run one. <Link className="link" href="/notes">See the papers we have read</Link></p>}
        </section>
        <section aria-labelledby="safety">
          <h2 id="safety" className="font-display text-[1.75rem] leading-tight font-semibold">Safety of the source</h2>
          <div className="mt-2 max-w-[66ch] space-y-2 font-read text-[1.125rem] leading-relaxed"><p><strong>{r.substance.source}</strong> {r.substance.safety}</p><p className="font-sans text-sm text-soft">This is about the raw substance. Products with little dilution can still hold some of it. In 2017 the US regulator found uneven and sometimes high amounts of belladonna in homeopathic teething tablets. Sources: <Ext href={r.substance.url}>{r.substance.url_title}</Ext> and the <Ext href="https://www.fda.gov/drugs/information-drug-class/laboratory-analysis-homeopathic-teething-tablets">FDA laboratory analysis</Ext>.</p></div>
        </section>
        <ReviewLine source={<>Boericke 1922, <Ext href={BOERICKE}>Internet Archive scan</Ext>. Kent, via <Link className="link" href="/editorial-policy">open repertory data</Link>.</>} />
      </div>
    </div>
  </article>;
}

export const remedyDescription = (r: Remedy) => `${r.name} (${r.abbr}) in Boericke’s Materia Medica and Kent’s Repertory: the full historical entry, the rubrics Kent prints in bold, related remedies and published research. For students and practitioners.`;
export const indexDescription = `Thirty remedies from Boericke’s Materia Medica, checked against the 1922 edition and linked to ${num(RUBRIC_COUNT)} Kent rubrics and to published research.`;
