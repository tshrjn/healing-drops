import Link from "@/components/link";
import { num, plural } from "@/lib/format";
import { CHAPTERS, REMEDY_NAMES, RUBRIC_COUNT } from "./chapters";
import { REMEDIES } from "./data";
import { plainLabel, rubricHref } from "./rubrics";
import { RepertoryTool, type ToolStart } from "./tool";
import type { Chapter, Heading } from "./types";
import { Graded, Prose, ReviewLine, Title } from "./ui";

const PAGES = REMEDIES.map((r) => r.id);
const Source = () => <>James Tyler Kent’s <cite>Repertory</cite>, from <Link className="link" href="/editorial-policy">open data under the GNU GPL</Link>.</>;

export function RepertoryHome({ start }: { start: ToolStart }) {
  return <>
    <Title lead={<>Search {num(RUBRIC_COUNT)} rubrics in the words Kent used. Open one, see every remedy in its grade, and line up several rubrics side by side.</>}>Kent’s Repertory, searchable</Title>
    <RepertoryTool start={start} withPages={PAGES} />
    <section className="mt-14 border-t border-rule pt-6"><h2 className="font-display text-[1.75rem] leading-tight font-semibold">Browse by chapter</h2>
      <ul className="mt-3 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">{CHAPTERS.map((c) => <li key={c.id} className="border-t border-rule"><Link href={`/repertory/${c.id}`} className="flex min-h-11 items-center justify-between gap-3 hover:text-green"><span className="font-display text-[1.0625rem] font-semibold">{c.name}</span><span className="text-sm text-muted tabular-nums">{num(c.rubrics)}</span></Link></li>)}</ul></section>
    <section className="mt-12 mb-8 max-w-[66ch] space-y-3 text-soft"><h2 className="font-display text-xl font-semibold text-ink">What to know before you rely on it</h2>
      <p>New to repertories? <Link className="link" href="/repertory/how-to-read">Start with how to read a rubric</Link>.</p>
      <p>This is most of Kent, not all of it. About a third of the rubrics are missing, homesickness among them, and the wording was matched from a German translation back to English. We compared a sample with the 1897 first edition: 92 per cent of the remedies printed there are here too. The grades have not been checked against a printed page. For anything that matters, open the book.</p>
      <p>The words are from the 1890s. Some of them are ones no doctor would use about a patient today.</p></section>
    <ReviewLine source={<Source />} />
  </>;
}

export function ChapterView({ chapter: c, headings }: { chapter: Chapter; headings: Heading[] }) {
  const i = CHAPTERS.findIndex((x) => x.id === c.id), prev = CHAPTERS[i - 1], next = CHAPTERS[i + 1];
  return <>
    <Title lead={<>{plural(c.rubrics, "rubric")} under {plural(headings.length, "main heading")}. Remedies in bold are shown beside each heading.</>}>{c.name}</Title>
    <p className="flex flex-wrap gap-2"><Link className="btn btn-main" href={`/repertory?chapter=${c.id}`}>Search this chapter</Link><Link className="btn" href="/repertory/how-to-read">How to read a rubric</Link></p>
    {c.id === "mind" && <p className="mt-4 max-w-[66ch] text-sm text-soft">We left out four rubrics that name a method of suicide. If you are thinking about ending your life, please call someone now. In India, Tele MANAS answers day and night on <strong>14416</strong>.</p>}
    <ul className="mt-6 columns-1 gap-10 md:columns-2">{headings.map(([label, id, subs, size, bold]) => <li key={label} className="break-inside-avoid border-t border-rule py-2">
      <div className="flex items-baseline justify-between gap-3"><Link href={id ? rubricHref(c.id, id) : `/repertory?chapter=${c.id}&q=${encodeURIComponent(label)}`} className="font-display text-[1.125rem] leading-snug font-semibold hover:text-green">{plainLabel(label)}</Link><span className="shrink-0 text-xs text-muted tabular-nums">{size > 0 && plural(size, "remedy", "remedies")}{size > 0 && subs > 0 && ", "}{subs > 0 && `${num(subs)} sub`}</span></div>
      {bold.length > 0 && <p className="font-read text-[1.0625rem] leading-snug text-soft">{bold.slice(0, 14).map((r, j) => <span key={r}>{j > 0 && ", "}<abbr title={REMEDY_NAMES[r]} className="font-semibold no-underline">{r}</abbr></span>)}{bold.length > 14 && ` and ${bold.length - 14} more`}</p>}
    </li>)}</ul>
    <nav aria-label="Chapters" className="my-8 flex flex-wrap justify-between gap-3">{prev ? <Link className="btn" href={`/repertory/${prev.id}`}>Previous: {prev.name}</Link> : <span />}{next && <Link className="btn" href={`/repertory/${next.id}`}>Next: {next.name}</Link>}</nav>
    <ReviewLine source={<Source />} />
  </>;
}

/** Mind, irritability, consolation agg. A test checks these grades against the chapter file. */
export const SPECIMEN: [string, 1 | 2 | 3][] = [["bell", 2], ["cact", 2], ["calc", 1], ["calc-p", 2], ["chin", 1], ["hell", 1], ["ign", 3], ["kali-c", 1], ["lil-t", 1], ["lyc", 1], ["merc", 1], ["nat-m", 3], ["nit-ac", 2], ["nux-v", 1], ["plat", 2], ["sep", 3], ["sil", 3], ["staph", 1]];
export function Specimen() {
  return <figure className="rounded-2xl border border-rule-strong bg-card p-5 sm:p-7">
    <p className="text-sm text-muted">Mind</p>
    <p className="font-display text-[1.75rem] leading-tight font-semibold sm:text-[2.125rem]">Irritability, consolation agg.</p>
    <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 font-read text-[1.375rem] leading-snug sm:text-[1.5rem]">{SPECIMEN.map(([r, g]) => <span key={r} title={REMEDY_NAMES[r]}><Graded grade={g}>{r}</Graded></span>)}</p>
    <figcaption className="mt-5 grid gap-1 border-t border-rule pt-3 text-sm text-soft sm:grid-cols-3"><span><strong className="rounded bg-mark/60 px-1 text-ink">Bold</strong> highest grade</span><span><em className="text-ink">Italic</em> middle grade</span><span>Plain, lowest grade</span></figcaption>
  </figure>;
}

export function HowToRead() {
  return <>
    <Title lead="A repertory turns the materia medica inside out. You look up the symptom, and it gives you the remedies.">How to read a rubric</Title>
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]"><div className="lg:order-2 lg:sticky lg:top-20"><Specimen /></div>
      <Prose>
        <h2>One symptom, one line</h2>
        <p>A rubric is a symptom with a list of remedies after it. This one says: irritable, and worse for being consoled. It sits in the chapter called Mind, under the heading Irritability.</p>
        <h2>Three kinds of type</h2>
        <p>Kent graded remedies by how he printed them. Bold is the highest grade, for symptoms he considered best established. Italic comes next. Plain type is the lowest.</p>
        <p>In software and in our worksheet the same grades are written as 3, 2 and 1.</p>
        <h2>Headings and sub-rubrics</h2>
        <p>Each chapter goes from the general to the particular. “Fear” is a heading. “Fear, crowd” narrows it down. The narrower the rubric, the fewer the remedies.</p>
        <p>Two abbreviations are everywhere. “Agg.” means worse from, and “amel.” means better from. We spell them out as worse and better in the lists, and keep Kent’s own form when you copy a rubric.</p>
        <h2>Kent’s words, not ours</h2>
        <p>The language is from the 1890s. A runny nose is coryza. Low mood is sadness. Our search knows the common ones, so runny nose finds coryza. If it finds nothing, try fewer words.</p>
        <h2>What a grade does not tell you</h2>
        <p>A bold remedy is one Kent rated highly for that symptom. It is not a measure of how often the remedy works, and no trial stands behind the type. When researchers in Kolkata tested the rubric “anger when consoled” on 1,699 patients, the links they found were weak. <Link className="link" href="/notes/anger-consoled-rubric-2026">Read our note on that paper</Link>.</p>
        <p><Link className="btn btn-main font-sans" href="/repertory?open=mind-44656">Open this rubric in the repertory</Link></p>
      </Prose></div>
    <div className="mt-12"><ReviewLine source={<Source />} /></div>
  </>;
}
