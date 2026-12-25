import { facts, silent } from "@/lib/quotes";
import { ADVICE, summaryText } from "@/lib/blurb";
import { remedyMakers } from "@/lib/remedy-companies";
import type { Paper, Summary } from "@/lib/types";
import { Clamped } from "./more";
import { CopyButton } from "./share";
import { Quotable } from "./quoting";

const sourceName = (p: Paper) => (p.summary?.basis === "full-text" ? "paper" : "abstract");

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => <div><h3 className="font-bold">{title}</h3><div className="font-read text-lg leading-relaxed text-soft">{children}</div></div>;

const Rows = ({ rows }: { rows: [string, React.ReactNode][] }) => <dl className="text-base">{rows.map(([k, v]) => <div key={k} className="border-t border-rule py-2 @md:grid @md:grid-cols-[8.25rem_minmax(0,1fr)] @md:gap-x-4"><dt className="text-muted @max-md:text-sm">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>;

const Facts = ({ paper: p }: { paper: Paper }) => <Rows rows={facts(p).map((f) => [f.label, <>{f.text ? <span className="font-semibold">{f.text}</span> : <span className="text-muted">{silent(p)}</span>}{f.note && <span className="block text-sm text-muted">{f.note}</span>}</>])} />;

const Statement = ({ text, none }: { text: string | null; none: string }) => (text ? <Clamped text={text} /> : <span className="text-muted">{none}</span>);

/** In the authors' own words, so it stands apart from what the AI wrote. */
const Declared = ({ paper: p }: { paper: Paper }) => <Rows rows={[
  ["Funding", <Statement key="f" text={p.funding} none="The record we hold does not state it" />],
  ["Conflicts of interest, as declared", <Statement key="c" text={p.conflicts} none="The record we hold does not state them" />],
]} />;

/** Who paid is part of reading a result, so it does not wait for the rows on funding further down. */
function Makers({ paper: p }: { paper: Paper }) {
  const text = remedyMakers(p);
  return text && <p className="text-base"><span className="chip mr-1.5 text-note">Remedy company</span>{text}</p>;
}

/** What the second model still questions, for the reader to weigh. In its own words, with the part of the summary that each is about. */
function OpenPoints({ paper: p, summary: s }: { paper: Paper; summary: Summary }) {
  const n = s.check?.notes.length ?? 0, points = (s.check?.notes ?? []).map((note) => note.match(/^([A-Z][^:]{2,60}): ([^]+)$/)?.slice(1) ?? ["", note]);
  if (!n) return null;
  return <div role="note" className="rounded-lg bg-warn-soft px-3 py-2.5 text-base">
    <h3 className="font-bold">{n === 1 ? "One open point" : `${n} open points`} in this summary</h3>
    <p className="text-sm">A second AI model compared the summary with the {sourceName(p)} and still questions {n === 1 ? "this" : "these"}. {n === 1 ? "It is" : "They are"} shown as the model wrote {n === 1 ? "it" : "them"}.</p>
    <ul className={`mt-1.5 space-y-1.5 ${n > 1 ? "list-disc pl-5" : ""}`}>{points.map(([about, text]) => <li key={text} className="font-read text-base leading-snug">{about && <strong className="font-sans text-base font-semibold">{about === "People in the study, shown as a number" ? "Number of people" : about}: </strong>}{text}</li>)}</ul>
  </div>;
}

/** The check never reads as a clean pass while a point is open. */
function checkedBy(p: Paper, s: Summary): string {
  const n = s.check?.notes.length ?? 0;
  return !s.check ? "AI-generated." : n ? `AI-generated. A second AI model compared it with the ${sourceName(p)} and left ${n === 1 ? "one point" : `${n} points`} open, shown above.` : `AI-generated, checked against the ${sourceName(p)} by a second AI model.`;
}

export function SummaryBlock({ paper: p, red }: { paper: Paper; /** Where nothing above it says so already. */ red?: boolean }) {
  const s = p.summary;
  return (
    <section id="summary" aria-labelledby="summary-title" className="@container rounded-xl border border-rule bg-card px-4 py-3 @md:p-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 @md:mb-3">
        <h2 id="summary-title" className="font-display text-lg font-semibold @md:text-xl">{s ? "Summary" : "At a glance"}</h2>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-note @md:gap-x-2">{s && <><span className="chip">AI-generated</span><span className="chip">{s.basis === "full-text" ? "From the full paper" : "From the abstract only"}</span></>}</p>
      </div>
      <p className="mb-3 text-sm text-soft"><strong className={`font-semibold ${red ? "text-warn" : "text-ink"}`}>Not medical advice.</strong> {ADVICE}</p>
      {s ? <div className="space-y-4">
        <Quotable anchor="summary" className="space-y-4"><p className="font-read text-xl leading-normal">{s.tldr}</p><Facts paper={p} /></Quotable>
        <Makers paper={p} />
        <OpenPoints paper={p} summary={s} />
        {/* What was found, then what limits it and who paid, and only then how it was done. */}
        <Quotable anchor="summary" className="space-y-4">
          <Part title="Findings">{s.findings}</Part>
          {s.limitations.length > 0 && <Part title="Limits"><ul className="list-disc space-y-1 pl-5">{s.limitations.map((l) => <li key={l}>{l}</li>)}</ul></Part>}
        </Quotable>
        <Declared paper={p} />
        <Quotable anchor="summary" className="space-y-4"><Part title="Question">{s.question}</Part><Part title="Methods">{s.methods}</Part></Quotable>
        <p className="border-t border-rule pt-3 text-sm text-muted">{checkedBy(p, s)} Written by {s.model.startsWith("claude") ? "Claude" : "an AI model"} from the {s.basis === "full-text" ? "full paper" : "abstract only"}. It can contain mistakes, so check it against the source before relying on it. Funding and conflicts are copied from the paper&apos;s record.</p>
        <CopyButton mark={{ "data-copy-summary": true }} label="Copy summary with its reference" text={summaryText(p) ?? ""} />
      </div> : <><Facts paper={p} /><Makers paper={p} /><Declared paper={p} /><p className="border-t border-rule pt-3 text-sm text-muted">{p.isRetracted ? "There is no summary, because this paper has been retracted." : p.abstractIsExcerpt ? "There is no summary, because this record holds only an excerpt of the abstract." : "There is no summary of this paper yet."}</p></>}
    </section>
  );
}
