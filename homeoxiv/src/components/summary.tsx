import { facts, silent } from "@/lib/quotes";
import type { Paper } from "@/lib/types";
import { Quotable } from "./quoting";

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => <div><h3 className="font-bold">{title}</h3><div className="font-read text-[1.0625rem] leading-relaxed text-soft">{children}</div></div>;

const Rows = ({ rows }: { rows: [string, React.ReactNode][] }) => <dl className="text-[0.9375rem]">{rows.map(([k, v]) => <div key={k} className="border-t border-rule py-2 @md:grid @md:grid-cols-[8.25rem_minmax(0,1fr)] @md:gap-x-4"><dt className="text-muted @max-md:text-sm">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>;

const Facts = ({ paper: p }: { paper: Paper }) => <Rows rows={facts(p).map((f) => [f.label, <>{f.text ? <span className="font-semibold">{f.text}</span> : <span className="text-muted">{silent(p)}</span>}{f.note && <span className="block text-sm text-muted">{f.note}</span>}</>])} />;

function Statement({ text, none }: { text: string | null; none: string }) {
  if (!text) return <span className="text-muted">{none}</span>;
  if (text.length < 170) return text;
  return <details className="group"><summary className="list-none"><span className="line-clamp-2 group-open:line-clamp-none">{text}</span><span className="link text-sm group-open:hidden">Show all</span></summary></details>;
}

/** In the authors' own words, so it stands apart from what the AI wrote. */
const Declared = ({ paper: p }: { paper: Paper }) => <Rows rows={[
  ["Funding", <Statement key="f" text={p.funding} none="The record we hold does not state it" />],
  ["Conflicts of interest, as declared", <Statement key="c" text={p.conflicts} none="The record we hold does not state them" />],
]} />;

export function SummaryBlock({ paper: p }: { paper: Paper }) {
  const s = p.summary;
  return (
    <section id="summary" aria-labelledby="summary-title" className="@container rounded-xl border border-rule bg-card px-4 py-3 @md:p-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 @md:mb-3">
        <h2 id="summary-title" className="font-display text-lg font-semibold @md:text-xl">{s ? "Summary" : "At a glance"}</h2>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.8125rem] @md:gap-x-2">{s && <span className="chip">AI-generated</span>}<strong className="font-semibold text-warn">Not medical advice</strong></p>
      </div>
      {s ? <div className="space-y-4">
        <Quotable anchor="summary" className="space-y-4"><p className="font-read text-[1.25rem] leading-normal">{s.tldr}</p><Facts paper={p} /></Quotable>
        <Declared paper={p} />
        <Quotable anchor="summary" className="space-y-4">
          {s.limitations.length > 0 && <Part title="Limits"><ul className="list-disc space-y-1 pl-5">{s.limitations.map((l) => <li key={l}>{l}</li>)}</ul></Part>}
          <Part title="Question">{s.question}</Part><Part title="Methods">{s.methods}</Part><Part title="Findings">{s.findings}</Part>
        </Quotable>
        <p className="border-t border-rule pt-3 text-sm text-muted">AI-generated{s.check && `, checked against the ${s.basis === "full-text" ? "paper" : "abstract"} by a second AI model`}. Written by {s.model.startsWith("claude") ? "Claude" : "an AI model"} from the {s.basis === "full-text" ? "full paper" : "abstract only"}. It can contain mistakes, so check it against the source before relying on it. Funding and conflicts are copied from the paper&apos;s record.</p>
      </div> : <><Facts paper={p} /><Declared paper={p} /><p className="border-t border-rule pt-3 text-sm text-muted">{p.isRetracted ? "There is no summary, because this paper has been retracted." : p.abstractIsExcerpt ? "There is no summary, because this record holds only an excerpt of the abstract." : "There is no summary of this paper yet."}</p></>}
    </section>
  );
}
