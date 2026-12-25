import { Bug, FlaskConical, Gem, Leaf } from "lucide-react";
import Link from "@/components/link";
import type { Grade, Note } from "./types";

/** Turns *these* into italics, as Boericke's own type has them. */
export function Rich({ text }: { text: string }) {
  return <>{text.split("*").map((s, i) => (i % 2 ? <em key={i}>{s}</em> : s))}</>;
}

const KIND = { plant: Leaf, animal: Bug, mineral: Gem, chemical: FlaskConical } as const;
export function KindIcon({ kind, size = 16 }: { kind: string; size?: number }) {
  const Icon = KIND[kind as keyof typeof KIND] ?? Leaf;
  return <Icon size={size} aria-hidden />;
}

/** Kent told the three grades apart by type alone. The site prints them the same way. */
export const GRADE: Record<Grade, { name: string; cls: string }> = {
  3: { name: "Bold", cls: "font-bold text-ink bg-mark/60 dark:bg-mark/70 rounded px-1 -mx-0.5" },
  2: { name: "Italic", cls: "italic text-ink" },
  1: { name: "Plain", cls: "text-soft" },
};
export const Graded = ({ grade, children }: { grade: Grade; children: React.ReactNode }) => <span className={GRADE[grade].cls}>{children}<span className="sr-only"> ({GRADE[grade].name.toLowerCase()} type)</span></span>;

export function Notice() {
  return <p role="note" className="rounded-xl border border-rule-strong bg-sunk px-4 py-3 text-[0.9375rem]">
    <strong>Historical text for practitioners and students, not treatment advice.</strong> It records what two old books say, not what has been shown to work. <Link className="link" href="/evidence">What the evidence says</Link>
  </p>;
}

export const needsSupport = (text: string) => /suicid|kill (my|him|her)self|end (my|his|her) life/i.test(text);
export const Support = () => <p role="note" className="max-w-[80ch] rounded-lg border border-rule-strong bg-card px-4 py-3">If this is about you or someone close to you, please talk to someone now. In India, Tele MANAS answers day and night on <strong>14416</strong>. Elsewhere, call your local emergency number.</p>;

/** Nobody has reviewed these pages yet, and every one of them says so. */
export function ReviewLine({ source }: { source: React.ReactNode }) {
  return <dl className="grid gap-x-8 gap-y-3 border-t border-rule pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
    {([["Editor", <>Awaiting review by <Link key="e" className="link" href="/editor">Dr Sheetal Jain</Link></>], ["Date reviewed", "Not reviewed yet"], ["Source", source], ["Found a mistake?", <Link key="c" className="link" href="/corrections">Tell us and we will fix it</Link>]] as [string, React.ReactNode][]).map(([k, v]) => <div key={k}><dt className="font-bold">{k}</dt><dd className="mt-0.5 text-soft">{v}</dd></div>)}
  </dl>;
}

export const RESULTS: Record<Note["result"], { label: string; cls: string }> = {
  "no-difference": { label: "No clear difference", cls: "border-rule-strong text-ink" },
  mixed: { label: "Mixed or uncertain", cls: "border-rule-strong text-ink" },
  favours: { label: "Authors report a benefit", cls: "border-rule-strong text-ink" },
  other: { label: "Did not test a treatment", cls: "border-rule text-muted" },
};
export const READ: Record<Note["read"], string> = { abstract: "We read the abstract only", most: "We read most of the full paper", full: "We read the full paper" };

/** What a list needs, so that a page of 55 rows does not send 55 whole notes to the browser. */
export type NoteBrief = Pick<Note, "id" | "type" | "date" | "question" | "result" | "status">;
export function NoteFlag({ note }: { note: Pick<Note, "status"> }) {
  if (note.status === "retracted") return <strong className="rounded bg-warn px-1.5 py-0.5 text-paper">Retracted</strong>;
  if (note.status === "concern") return <strong className="rounded bg-warn-soft px-1.5 py-0.5 text-warn">Data from a retracted paper</strong>;
  return null;
}
export const noteDate = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  if (!m) return String(y);
  return new Date(Date.UTC(y, m - 1, day || 1)).toLocaleDateString("en-GB", { ...(day ? { day: "numeric" } : {}), month: "short", year: "numeric", timeZone: "UTC" });
};

export function NoteRow({ note: n }: { note: NoteBrief }) {
  return <li className="border-b border-rule py-5">
    <p className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted"><span className="font-semibold text-soft">{n.type}</span><span>{noteDate(n.date)}</span><NoteFlag note={n} /></p>
    <h3 className="max-w-[46ch] font-display text-[1.1875rem] leading-snug font-semibold"><Link href={`/notes/${n.id}`} className="hover:text-green">{n.question}</Link></h3>
    <p className="mt-1.5 text-sm"><span className={`inline-block rounded-full border px-2.5 py-0.5 font-semibold ${RESULTS[n.result].cls}`}>{RESULTS[n.result].label}</span></p>
  </li>;
}

export const Prose = ({ children }: { children: React.ReactNode }) => <div className="max-w-[66ch] space-y-4 font-read text-[1.125rem] leading-relaxed [&_h2]:pt-5 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:leading-tight [&_h2]:font-semibold [&_h3]:pt-2 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">{children}</div>;
export const Title = ({ children, lead }: { children: React.ReactNode; lead?: React.ReactNode }) => <header className="pt-8 pb-6"><h1 className="max-w-[22ch] font-display text-[2.125rem] leading-[1.08] font-semibold sm:text-[2.875rem]">{children}</h1>{lead && <p className="mt-3 max-w-[62ch] font-read text-[1.1875rem] leading-snug text-soft">{lead}</p>}</header>;
export const Ext = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="link" href={href} rel="noopener">{children}</a>;
