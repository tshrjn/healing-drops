import { ArrowRight } from "lucide-react";
import Link from "@/components/link";
import { num } from "@/lib/format";
import { RUBRIC_COUNT } from "./chapters";
import { NOTES, REMEDIES } from "./data";
import { ISSUES } from "./newsletter";
import { Specimen } from "./repertory";
import { KindIcon, NoteRow } from "./ui";

const More = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-green hover:underline">{children}<ArrowRight size={16} aria-hidden /></Link>;
const PICKS = ["knee-ascending-rubric-2026", "arsalb-covid-prevention-2024", "arnica-surgery-review-2021", "frass-2020-retracted"];

export function Front({ search }: { search: React.ReactNode }) {
  const issue = ISSUES[0];
  return <>
    <section className="grid items-center gap-10 pt-8 pb-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:pt-14">
      <div><h1 className="max-w-[15ch] font-display text-[2.5rem] leading-[1.04] font-semibold sm:text-[3.5rem]">Kent, Boericke and the trials, in one search</h1>
        <p className="mt-4 max-w-[50ch] font-read text-[1.25rem] leading-snug text-soft">A free reference for students and practitioners of homeopathy. The old books are here with page numbers, and so are the studies, including the ones that found nothing.</p>
        <div className="mt-6 max-w-xl">{search}</div>
        <p className="mt-3 text-sm text-muted">{REMEDIES.length} remedies, {num(RUBRIC_COUNT)} rubrics, {NOTES.length} papers explained</p></div>
      <div><Specimen /><p className="mt-2 text-right"><More href="/repertory/how-to-read">Learn to read a rubric</More></p></div>
    </section>
    <section aria-labelledby="letter" className="border-t-2 border-ink py-8 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10"><div><p className="font-bold text-green">The letter, issue {issue.no}</p><h2 id="letter" className="mt-1 max-w-[26ch] font-display text-[2rem] leading-[1.1] font-semibold"><Link className="hover:text-green" href={`/newsletter/${issue.no}`}>{issue.title}</Link></h2><p className="mt-2 max-w-[62ch] font-read text-[1.125rem] text-soft">{issue.summary}</p></div><More href={`/newsletter/${issue.no}`}>Read the issue</More></section>
    <section aria-labelledby="tools" className="border-t-2 border-ink py-8"><h2 id="tools" className="font-display text-[2rem] leading-tight font-semibold">Look something up</h2>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div><h3 className="font-display text-xl font-semibold">Find a rubric</h3><p className="mt-1 max-w-[50ch] text-soft">Type a symptom in plain words. Add the rubrics you want to a worksheet and see which remedies run through all of them.</p><More href="/repertory">Open the repertory</More></div>
        <div><h3 className="font-display text-xl font-semibold">Tell two remedies apart</h3><p className="mt-1 max-w-[50ch] text-soft">Bryonia or Rhus tox? See the rubrics where Kent has one and not the other, then read Boericke in two columns.</p><More href="/compare">Compare two remedies</More></div>
      </div></section>
    <section aria-labelledby="rem" className="border-t-2 border-ink py-8"><div className="flex flex-wrap items-end justify-between gap-3"><h2 id="rem" className="font-display text-[2rem] leading-tight font-semibold">The remedies</h2><More href="/remedies">See the A to Z</More></div>
      <ul className="mt-3 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5">{REMEDIES.map((r) => <li key={r.id} className="border-t border-rule"><Link href={`/remedies/${r.id}`} className="flex min-h-11 items-center gap-2 font-display text-[1.0625rem] leading-tight font-semibold hover:text-green"><span className="text-muted"><KindIcon kind={r.substance.kind} size={14} /></span>{r.name}</Link></li>)}</ul></section>
    <section aria-labelledby="papers" className="border-t-2 border-ink py-8"><div className="flex flex-wrap items-end justify-between gap-3"><h2 id="papers" className="font-display text-[2rem] leading-tight font-semibold">Papers in plain words</h2><More href="/notes">See all {NOTES.length}</More></div>
      <ul className="grid gap-x-12 md:grid-cols-2">{PICKS.map((id) => <NoteRow key={id} note={NOTES.find((n) => n.id === id)!} />)}</ul></section>
    <section className="my-8 rounded-2xl bg-ink px-6 py-8 text-paper sm:px-10"><h2 className="max-w-[30ch] font-display text-[1.625rem] leading-snug font-semibold sm:text-[2rem]">The scientific consensus is that homeopathic medicines do no better than placebo.</h2><p className="mt-3 max-w-[60ch]">We say so on every remedy page. This is a place to study the books and check the research. It is not a place to get treated.</p><p className="mt-3"><Link className="font-semibold underline underline-offset-4" href="/evidence">Read what the evidence says</Link></p></section>
  </>;
}
