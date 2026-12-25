import type { Card } from "@/lib/catalog";
import type { StudyType } from "@/lib/types";

/** Colours come from the Healing Drops palette: background and drawing for a light page, then for a dark one. Green is for randomised trials only. */
const TINT: Record<StudyType, [string, string, string, string]> = {
  "systematic-review": ["#dfe8f6", "#193e8a", "#1b2b52", "#9db8f5"], rct: ["#dcefe0", "#13773a", "#17382f", "#74cf93"], "clinical-trial": ["#d9ecf3", "#0f6785", "#143647", "#74c4e0"],
  observational: ["#fbecd0", "#a56a12", "#3b2f1c", "#e6b45c"], "case-report": ["#fde3dc", "#c04733", "#432722", "#f59c88"], laboratory: ["#e9e4f3", "#5d4a94", "#2c2749", "#b9a8ee"],
  review: ["#efe9dc", "#6b5a3c", "#312d28", "#cdb98f"], protocol: ["#f1e3d6", "#855028", "#382a1f", "#ddb08a"], commentary: ["#f3e3ea", "#8a4163", "#3a2431", "#e29dbd"], other: ["#e6eae9", "#4f6468", "#22303a", "#a3b8bf"],
};
const colours = (type: StudyType) => { const [bg, fg, dbg, dfg] = TINT[type]; return { "--bg": bg, "--fg": fg, "--dbg": dbg, "--dfg": dfg } as React.CSSProperties; };

const W = 320, H = 240;
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const n = (x: number) => Math.round(x * 10) / 10;

function Ripple({ x, y, r, rings }: { x: number; y: number; r: number; rings: number }) {
  return <>{Array.from({ length: rings }, (_, i) => <circle key={i} cx={n(x)} cy={n(y)} r={n((r * (i + 1)) / rings)} opacity={n(1 - (i / rings) * 0.75)} />)}<circle cx={n(x)} cy={n(y)} r={3.5} fill="currentColor" stroke="none" /></>;
}

/** `x`, `y` is the middle of its round end. */
const Drop = ({ x, y, s, fill }: { x: number; y: number; s: number; fill?: boolean }) => <path d="M0-50C10-28 30-12 30 8A30 30 0 1 1-30 8C-30-12-10-28 0-50Z" transform={`translate(${n(x)} ${y}) scale(${s})`} strokeWidth={3.4 / s} fill={fill ? "currentColor" : "none"} opacity={fill ? 0.8 : 1} />;

/** The drawing shows the design of the study: two arms for a trial, a dilution series for lab work, one drop for a case, a crowd for an observational study. */
function Motif({ type, seed }: { type: StudyType; seed: string }) {
  const r = rng(seed);
  switch (type) {
    case "rct": { const y = 105 + r() * 30, s = 62 + r() * 14; return <><Ripple x={98} y={y} r={s} rings={6} /><Ripple x={222} y={y} r={s} rings={6} /></>; }
    case "clinical-trial": return <Ripple x={130 + r() * 60} y={100 + r() * 40} r={128} rings={9} />;
    case "case-report": return <Ripple x={110 + r() * 100} y={90 + r() * 60} r={52} rings={4} />;
    case "systematic-review": return <>{Array.from({ length: 11 }, (_, i) => <Ripple key={i} x={34 + (i % 4) * 84 + r() * 18} y={38 + Math.floor(i / 4) * 82 + r() * 14} r={16 + r() * 26} rings={3} />)}</>;
    case "laboratory": return <g fill="currentColor" stroke="none">{Array.from({ length: 12 * 9 }, (_, i) => { const c = i % 12; return r() > c / 12.5 ? <circle key={i} cx={24 + c * 24.7} cy={24 + Math.floor(i / 12) * 24} r={n(6.5 - c * 0.38)} opacity={n(1 - c * 0.055)} /> : null; })}</g>;
    // A crowd, some with and some without. It is spread evenly, so that it never looks like a trend.
    case "observational": return <>{Array.from({ length: 48 }, (_, i) => { const full = r() < 0.45; return <circle key={i} cx={n(30 + (i % 8) * 37 + (r() - 0.5) * 13)} cy={n(30 + Math.floor(i / 8) * 36 + (r() - 0.5) * 13)} r={n(7 + r() * 5)} fill={full ? "currentColor" : "none"} opacity={full ? 0.85 : 0.75} />; })}</>;
    case "review": { const x = r() < 0.5 ? 0 : W; return <>{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={x} cy={H} r={52 + i * 27} strokeWidth={n(5 - i * 0.4)} opacity={n(0.95 - i * 0.08)} />)}<circle cx={x} cy={H} r={26} fill="currentColor" stroke="none" /></>; }
    // A trial that is still only drawn: its two arms in outline.
    case "protocol": { const y = 105 + r() * 30, s = 58 + r() * 14; return <g strokeDasharray="7 8">{[98, 222].map((x) => [1, 0.55].map((k) => <circle key={`${x}${k}`} cx={x} cy={n(y)} r={n(s * k)} />))}</g>; }
    case "commentary": { const x = 92 + r() * 28; return <><Drop x={x} y={118} s={1.5} fill /><Drop x={x + 106} y={118} s={1.5} fill /></>; }
    default: { const x = 120 + r() * 80; return <><Drop x={x} y={92} s={1.35} />{[1, 2, 3].map((i) => <ellipse key={i} cx={n(x)} cy={186} rx={26 * i + 8} ry={7 * i + 2} opacity={1 - i * 0.22} />)}</>; }
  }
}

export function Cover({ paper, className = "" }: { paper: Pick<Card, "id" | "studyType" | "figure">; className?: string }) {
  if (paper.figure) {
    // Plain <img>: the files are already small and sit on a public CDN-backed bucket.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={paper.figure} alt="" loading="lazy" decoding="async" className={`rounded-md border border-rule bg-white object-cover ${className}`} />;
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden className={`tint rounded-md ${className}`} style={colours(paper.studyType)}>
      <g fill="none" stroke="currentColor" strokeWidth={1.8}><Motif type={paper.studyType} seed={paper.id} /></g>
    </svg>
  );
}

export function StudyTag({ type, label }: { type: StudyType; label: string }) {
  return <span className="inline-flex items-center gap-1.5 font-semibold text-ink"><span aria-hidden className="tint-dot size-2.5 rounded-full" style={colours(type)} />{label}</span>;
}
