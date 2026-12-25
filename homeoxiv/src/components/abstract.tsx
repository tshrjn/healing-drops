import type { Paper } from "@/lib/types";
import { Quotable } from "./quoting";

/** The authors' own abstract. That of a retracted paper opens only when it is asked for. */
export function Abstract({ paper: p, small }: { paper: Paper; /** For the column beside a PDF. */ small?: boolean }) {
  const text = <Quotable anchor="abstract" className="max-w-[70ch] space-y-3 leading-relaxed">{p.abstract.map((s, i) => <p key={i}>{s.label && <strong className="font-bold">{s.label}. </strong>}{s.text}</p>)}</Quotable>;
  return <section id="abstract" aria-labelledby="abstract-title">
    <h2 id="abstract-title" className={`mb-2 font-display font-semibold ${small ? "text-lg" : "text-lg sm:text-xl"}`}>{p.isRetracted ? "Abstract of the retracted paper" : p.abstractIsExcerpt ? "Abstract, excerpt" : "Original abstract"}</h2>
    {!p.abstract.length ? <p className="text-soft">The source record has no abstract.</p> : p.isRetracted ? <details><summary className="btn list-none">Show the abstract of this retracted paper</summary><div className="mt-3">{text}</div></details> : text}
    {p.abstractIsExcerpt && <p className="mt-3 text-sm"><a className="link" href={p.sourceUrl}>Read the whole abstract at the source</a></p>}
  </section>;
}
