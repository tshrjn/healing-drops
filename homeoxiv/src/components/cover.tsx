import type { Listed } from "@/lib/catalog";
import type { StudyType } from "@/lib/types";

/** Colours come from the Healing Drops palette. */
const TINT: Record<StudyType, [string, string]> = {
  "systematic-review": ["#dfe8f6", "#193e8a"], rct: ["#dcefe0", "#13773a"], "clinical-trial": ["#e2f1ec", "#2f7d64"], observational: ["#fbecd0", "#a56a12"],
  "case-report": ["#fde3dc", "#c04733"], laboratory: ["#e9e4f3", "#5d4a94"], review: ["#efe9dc", "#6b5a3c"], commentary: ["#eee8df", "#77695a"], other: ["#ece9e2", "#6a6f7c"],
};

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

/** The drawing shows the design of the study: two arms for a trial, a dilution series for lab work, one drop for a case. */
function Motif({ type, seed }: { type: StudyType; seed: string }) {
  const r = rng(seed);
  switch (type) {
    case "rct": { const y = 105 + r() * 30, s = 62 + r() * 14; return <><Ripple x={98} y={y} r={s} rings={6} /><Ripple x={222} y={y} r={s} rings={6} /></>; }
    case "clinical-trial": return <Ripple x={130 + r() * 60} y={100 + r() * 40} r={128} rings={9} />;
    case "case-report": return <Ripple x={110 + r() * 100} y={90 + r() * 60} r={52} rings={4} />;
    case "systematic-review": return <>{Array.from({ length: 11 }, (_, i) => <Ripple key={i} x={34 + (i % 4) * 84 + r() * 18} y={38 + Math.floor(i / 4) * 82 + r() * 14} r={16 + r() * 26} rings={3} />)}</>;
    case "laboratory": return <g fill="currentColor" stroke="none">{Array.from({ length: 12 * 9 }, (_, i) => { const c = i % 12; return r() > c / 12.5 ? <circle key={i} cx={24 + c * 24.7} cy={24 + Math.floor(i / 12) * 24} r={n(6.5 - c * 0.38)} opacity={n(1 - c * 0.055)} /> : null; })}</g>;
    case "observational": return <g fill="currentColor" stroke="none">{Array.from({ length: 64 }, (_, i) => { const x = r(), y = Math.min(1, Math.max(0, x * 0.6 + r() * 0.4)); return <circle key={i} cx={n(22 + x * 276)} cy={n(218 - y * 196)} r={n(2.5 + r() * 4)} opacity={n(0.35 + r() * 0.6)} />; })}</g>;
    default: return <g strokeWidth={7} strokeLinecap="round">{Array.from({ length: 7 }, (_, i) => <line key={i} x1={44} x2={n(150 + r() * 126)} y1={42 + i * 26} y2={42 + i * 26} opacity={n(0.3 + r() * 0.5)} />)}</g>;
  }
}

export function Cover({ paper, className = "" }: { paper: Pick<Listed, "id" | "studyType" | "figure">; className?: string }) {
  if (paper.figure) {
    // Plain <img>: the files are already small and sit on a public CDN-backed bucket.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={paper.figure.url} alt="" loading="lazy" decoding="async" className={`rounded-md border border-rule bg-white object-cover ${className}`} />;
  }
  const [bg, fg] = TINT[paper.studyType];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden className={`rounded-md dark:brightness-[.82] ${className}`} style={{ background: bg, color: fg }}>
      <g fill="none" stroke="currentColor" strokeWidth={1.8}><Motif type={paper.studyType} seed={paper.id} /></g>
    </svg>
  );
}

export function StudyTag({ type, label }: { type: StudyType; label: string }) {
  return <span className="inline-flex items-center gap-1.5 font-semibold text-ink"><span aria-hidden className="size-2.5 rounded-full dark:brightness-[1.7]" style={{ background: TINT[type][1] }} />{label}</span>;
}
