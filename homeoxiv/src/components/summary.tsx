import { STUDY_TYPES, OUTCOMES, resultOf } from "@/lib/taxonomy";
import { num } from "@/lib/format";
import type { Paper } from "@/lib/types";
import { Quotable } from "./quoting";

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => <div><h3 className="font-bold">{title}</h3><div className="font-read text-[1.0625rem] leading-relaxed text-soft">{children}</div></div>;

/** The facts a reader checks first. A missing one is stated, because not reporting it is itself worth knowing. */
function Facts({ paper: p }: { paper: Paper }) {
  const s = p.summary, silent = <span className="text-muted">Not stated in the {s?.basis === "full-text" ? "paper" : "abstract"}</span>;
  const result = resultOf(p);
  const rows: [string, React.ReactNode][] = [
    ["Study type", <>{s?.studyDesign ?? STUDY_TYPES[p.studyType].label}<span className="block text-sm font-normal text-muted">{STUDY_TYPES[p.studyType].note}</span></>],
    ...(s ? [
      ["Sample size", s.sampleSize ?? (s.participants ? num(s.participants) : silent)], ["Blinding", s.blinding ?? silent], ["Compared with", s.control ?? silent], ["Primary outcome", s.primaryOutcome ?? silent],
      ...(result ? [["Main result", OUTCOMES[result].label]] : []),
    ] as [string, React.ReactNode][] : []),
  ];
  return <dl className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-4 text-[0.9375rem]">{rows.map(([k, v]) => <div key={k} className="col-span-2 grid grid-cols-subgrid border-t border-rule py-2"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>;
}

export function SummaryBlock({ paper: p }: { paper: Paper }) {
  const s = p.summary;
  return (
    <section aria-labelledby="summary-title" className="rounded-xl border border-rule bg-card p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="summary-title" className="font-display text-xl font-semibold">{s ? "Summary" : "At a glance"}</h2>
        <p className="flex flex-wrap items-center gap-2 text-[0.8125rem]">{s && <span className="chip">AI-generated</span>}<strong className="font-semibold text-warn">Not medical advice</strong></p>
      </div>
      {s ? <Quotable anchor="summary" className="space-y-4">
        <p className="font-read text-[1.25rem] leading-normal">{s.tldr}</p>
        <Facts paper={p} />
        {s.limitations.length > 0 && <Part title="Limits"><ul className="list-disc space-y-1 pl-5">{s.limitations.map((l) => <li key={l}>{l}</li>)}</ul></Part>}
        <Part title="Question">{s.question}</Part><Part title="Methods">{s.methods}</Part><Part title="Findings">{s.findings}</Part>
        <p className="border-t border-rule pt-3 text-sm text-muted">Written by {s.model.startsWith("claude") ? "Claude" : "an AI model"} from the {s.basis === "full-text" ? "full paper" : "abstract only"}. It can contain mistakes, so check it against the source before relying on it.</p>
      </Quotable> : <><Facts paper={p} /><p className="border-t border-rule pt-3 text-sm text-muted">{p.abstractIsExcerpt ? "There is no summary, because this record holds only an excerpt of the abstract." : "There is no summary of this paper yet."}</p></>}
    </section>
  );
}
