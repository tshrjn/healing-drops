import type { StudyType } from "@/lib/types";

/** Colours come from the Healing Drops palette: background and drawing for a light page, then for a dark one. None is green, which would look like approval, and pink is only for a retracted paper. */
const TINT: Record<StudyType | "retracted", [string, string, string, string]> = {
  "systematic-review": ["#dfe8f6", "#193e8a", "#1b2b52", "#9db8f5"], rct: ["#e9e1f7", "#6a35b0", "#2f2450", "#c3a5f7"], "clinical-trial": ["#d9ecf3", "#0f6785", "#143647", "#74c4e0"],
  observational: ["#fbecd0", "#a56a12", "#3b2f1c", "#e6b45c"], "case-report": ["#e6eae9", "#4f6468", "#22303a", "#a3b8bf"], retracted: ["#fde3dc", "#c04733", "#432722", "#f59c88"], laboratory: ["#eeedd4", "#666a1e", "#33341d", "#cdd07c"],
  review: ["#efe9dc", "#6b5a3c", "#312d28", "#cdb98f"], protocol: ["#f1e3d6", "#855028", "#382a1f", "#ddb08a"], commentary: ["#f3e3ea", "#8a4163", "#3a2431", "#e29dbd"], other: ["#e6eae9", "#4f6468", "#22303a", "#a3b8bf"],
};
export const studyColours = (type: StudyType | "retracted", plain?: boolean) => { const [bg, fg, dbg, dfg] = TINT[plain && type !== "retracted" ? "other" : type]; return { "--bg": bg, "--fg": fg, "--dbg": dbg, "--dfg": dfg } as React.CSSProperties; };
/** Those on which small letters can be read, and that differ from each other at a glance. */
const PEOPLE: StudyType[] = ["systematic-review", "rct", "clinical-trial", "case-report", "laboratory", "protocol", "commentary"];
/** Tells people with the same initials apart. It comes from the id, so a person has the same one everywhere, and it means nothing. */
export const personColours = (id: string) => studyColours(PEOPLE[[...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % PEOPLE.length]);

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
  return <span className={`inline-flex items-center font-semibold text-ink ${large ? "gap-2" : "gap-1.5"}`}>{mark && <svg viewBox="0 0 20 20" aria-hidden className={`tint shrink-0 ${large ? "size-7 rounded-md" : "size-4.5 rounded-[0.3rem]"}`} style={studyColours(type, plain)}><g fill="none" stroke="currentColor" strokeWidth={large ? 1.2 : 1.5}>{MARK[type]}</g></svg>}{label}</span>;
}
