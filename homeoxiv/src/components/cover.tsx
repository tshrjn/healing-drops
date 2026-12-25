import { tileOf, type Card } from "@/lib/card";
import { isPlain, studyLabel } from "@/lib/taxonomy";
import type { StudyType } from "@/lib/types";

/** Colours come from the Healing Drops palette: background and drawing for a light page, then for a dark one. Green is only for randomised trials that were double-blind and against placebo. */
const TINT: Record<StudyType, [string, string, string, string]> = {
  "systematic-review": ["#dfe8f6", "#193e8a", "#1b2b52", "#9db8f5"], rct: ["#dcefe0", "#13773a", "#17382f", "#74cf93"], "clinical-trial": ["#d9ecf3", "#0f6785", "#143647", "#74c4e0"],
  observational: ["#fbecd0", "#a56a12", "#3b2f1c", "#e6b45c"], "case-report": ["#fde3dc", "#c04733", "#432722", "#f59c88"], laboratory: ["#e9e4f3", "#5d4a94", "#2c2749", "#b9a8ee"],
  review: ["#efe9dc", "#6b5a3c", "#312d28", "#cdb98f"], protocol: ["#f1e3d6", "#855028", "#382a1f", "#ddb08a"], commentary: ["#f3e3ea", "#8a4163", "#3a2431", "#e29dbd"], other: ["#e6eae9", "#4f6468", "#22303a", "#a3b8bf"],
};
const colours = (type: StudyType, plain?: boolean) => { const [bg, fg, dbg, dfg] = TINT[plain ? "other" : type]; return { "--bg": bg, "--fg": fg, "--dbg": dbg, "--dfg": dfg } as React.CSSProperties; };

/** `x`, `y` is the middle of its round end. */
const Drop = ({ x, s }: { x: number; s: number }) => <path d="M0-50C10-28 30-12 30 8A30 30 0 1 1-30 8C-30-12-10-28 0-50Z" transform={`translate(${x} 11) scale(${s})`} strokeWidth={1.5 / s} />;
const dots = (list: [number, number, number][], filled = true) => <g fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"}>{list.map(([cx, cy, r]) => <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} />)}</g>;

/** The drawing shows the design of the study: two arms for a trial, a dilution series for lab work, one dot for a case, a crowd for an observational study. */
const MARK: Record<StudyType, React.ReactNode> = {
  rct: <><circle cx={6} cy={10} r={3.2} /><circle cx={14} cy={10} r={3.2} /></>,
  "clinical-trial": <><circle cx={10} cy={10} r={5.6} />{dots([[10, 10, 1.8]])}</>,
  "case-report": dots([[10, 10, 3.2]]),
  "systematic-review": <>{[6, 14].flatMap((x) => [6, 14].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r={2.3} />))}</>,
  laboratory: dots([4.6, 10, 15.4].flatMap((y) => [[4.6, y, 2.1], [10, y, 1.5], [15.4, y, 0.9]] as [number, number, number][])),
  observational: <>{dots([[5, 5.5, 1.7], [14.5, 7, 1.7], [9.5, 11, 1.7], [15, 14.5, 1.7]])}{dots([[10, 5, 1.4], [4.5, 11.5, 1.4], [8.5, 15.5, 1.4]], false)}</>,
  review: <>{[4, 8, 12].map((r) => <path key={r} d={`M4 ${16 - r}A${r} ${r} 0 0 1 ${4 + r} 16`} />)}</>,
  // A trial that is still only drawn: its two arms in outline.
  protocol: <g strokeDasharray="2 1.6"><circle cx={6} cy={10} r={3.2} /><circle cx={14} cy={10} r={3.2} /></g>,
  commentary: <g fill="currentColor"><Drop x={6.2} s={0.095} /><Drop x={13.8} s={0.095} /></g>,
  other: <Drop x={10} s={0.14} />,
};

/** `plain` draws the mark in grey. `large` is for the head of a page. Without a `mark` the words stand alone, beside a tile that has it. */
export function StudyTag({ type, label, plain, large, mark = true }: { type: StudyType; label: string; plain?: boolean; large?: boolean; mark?: boolean }) {
  return <span className={`inline-flex items-center font-semibold text-ink ${large ? "gap-2" : "gap-1.5"}`}>{mark && <svg viewBox="0 0 20 20" aria-hidden className={`tint shrink-0 ${large ? "size-7 rounded-md" : "size-4.5 rounded-[0.3rem]"}`} style={colours(type, plain)}><g fill="none" stroke="currentColor" strokeWidth={large ? 1.2 : 1.5}>{MARK[type]}</g></svg>}{label}</span>;
}

/**
 * Stands on a card where a figure of the paper would. It is a drawing of how the study was done, with the facts that we hold beside
 * it, and it is flat and labelled so that nobody takes it for a picture from the paper.
 */
export function StudyTile({ paper: p }: { paper: Card }) {
  const t = tileOf(p), type = studyLabel(p.studyType, p.alone);
  return <div role="group" aria-label={`${type} at a glance`} className="tint tile flex aspect-4/3 w-full flex-col justify-center gap-1.5 overflow-hidden rounded-lg border p-2 text-xs leading-[1.2] [word-spacing:0] sm:p-2.5" style={colours(p.studyType, isPlain(p))}>
    <div className={`flex items-center gap-1.5 sm:gap-2 ${t.count || t.lines.length ? "" : "justify-center"}`}>
      <svg viewBox="1.5 1.5 17 17" aria-hidden className="size-10 shrink-0"><g fill="none" stroke="currentColor" strokeWidth={0.9}>{MARK[p.studyType]}</g></svg>
      {(t.count || t.lines.length > 0) && <p className="min-w-0 text-ink">
        {t.count && <span className="block"><strong className="text-base leading-none font-bold tabular-nums">{t.count[0]}</strong> {t.count[1]}</span>}
        {t.lines.map((l, i) => <span key={l} className={`block font-semibold ${i === 0 && t.warn ? "text-warn" : ""}`}>{l.replaceAll("-", "\u2011")}</span>)}
      </p>}
    </div>
    {t.result && <p className="border-t border-current/25 pt-1.5"><span className="block text-ink">Authors report</span><strong className="block font-bold text-ink">{t.result}</strong></p>}
  </div>;
}
