import { Atom, Baby, Bone, Brain, ClipboardList, FileText, FileX, Files, FlaskConical, GraduationCap, Hand, HeartPulse, MessageSquareText, PawPrint, PillBottle, Rabbit, Ribbon, Scale, ShieldAlert, Sprout, User, Users, Utensils, Venus, Virus, Wind, type LucideIcon } from "lucide-react";
import { tileOf, type Card } from "@/lib/card";
import { pack, share } from "@/lib/drawing";
import { num } from "@/lib/format";
import { isPlain, studyLabel } from "@/lib/taxonomy";
import type { StudyType } from "@/lib/types";
import { studyColours } from "./cover";

/** What a paper is about, for one that has nothing to count. */
const TOPIC: Record<string, LucideIcon> = {
  "respiratory-allergy": Wind, skin: Hand, "mental-health-sleep": Brain, "womens-health": Venus, "child-health": Baby, "pain-musculoskeletal": Bone, digestive: Utensils, "cancer-care": Ribbon, "metabolic-heart": HeartPulse, infection: Virus,
  "basic-research": Atom, "remedies-provings": PillBottle, "veterinary-plants": PawPrint, "safety-quality": ShieldAlert, "evidence-debate": Scale, "use-education-history": GraduationCap,
};
const KIND: Record<StudyType, LucideIcon> = { rct: Users, "clinical-trial": Users, observational: Users, "case-report": User, laboratory: FlaskConical, review: Files, "systematic-review": Files, protocol: ClipboardList, commentary: MessageSquareText, other: FileText };
/** A dish with colonies in it, in the same line as the other marks. */
const Dish = ({ className }: { className?: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.3} className={className} aria-hidden><circle cx={12} cy={12} r={10} /><circle cx={12} cy={12} r={7.6} />{[[9.5, 9.5, 1.5], [14.4, 8.8, 1], [13.8, 13.6, 1.9], [9, 14.6, 1]].map(([cx, cy, r]) => <circle key={cx} cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />)}</svg>;
const SUBJECT = { animals: Rabbit, plants: Sprout, cells: Dish };

/** The kind of paper, or the one or two people it is about, and beside it the first of its topics that says something more. */
function Marks({ paper: p }: { paper: Card }) {
  const look = "h-full max-h-14 w-auto min-w-0", people = p.isRetracted ? 0 : p.participants ?? 0, First = p.isRetracted ? FileX : people ? User : p.subject ? SUBJECT[p.subject] : KIND[p.studyType];
  const more = p.isRetracted ? undefined : (p.topics ?? []).find((t) => TOPIC[t] && !(p.studyType === "laboratory" && t === "veterinary-plants")), Second = more && TOPIC[more];
  return <span aria-hidden className="flex min-h-0 flex-1 items-center justify-around gap-1 max-sm:h-10 max-sm:w-24 max-sm:flex-none"><First className={look} strokeWidth={1.3} />{people === 2 && <First className={look} strokeWidth={1.3} />}{Second && <Second className={look} strokeWidth={1.3} />}</span>;
}

const WIDE = 136;
const n = (x: number) => +x.toFixed(1);
/** One person as a head and shoulders, `s` across. */
const person = (x: number, y: number, s: number) => `M${n(x - s * 0.17)} ${n(y - s * 0.17)}a${n(s * 0.17)} ${n(s * 0.17)} 0 1 1 ${n(s * 0.34)} 0a${n(s * 0.17)} ${n(s * 0.17)} 0 1 1-${n(s * 0.34)} 0zM${n(x - s * 0.31)} ${n(y + s * 0.38)}a${n(s * 0.31)} ${n(s * 0.31)} 0 0 1 ${n(s * 0.62)} 0z`;
const sheet = (x: number, y: number, s: number) => `M${n(x - s * 0.29)} ${n(y - s * 0.39)}h${n(s * 0.58)}v${n(s * 0.78)}h-${n(s * 0.58)}z`;
/** A line of no length with a round end, which is the shortest way to write a dot. */
const dot = (x: number, y: number) => `M${n(x)} ${n(y)}h0`;

/** People as dots, or the studies of a review as sheets of paper. Compared groups stand apart. */
function Crowd({ groups, sheets, rows }: { groups: number[]; sheets: boolean; /** Lines of words below. */ rows: number }) {
  const height = Math.max(24, 92 - rows * 14.4), { each, dots } = share(groups), few = dots.reduce((a, b) => a + b, 0) <= 8, one = few && each === 1, { cell, at } = pack(dots, WIDE, height, { most: few ? 44 : 20 });
  return <svg viewBox={`0 0 ${WIDE} ${height.toFixed(1)}`} preserveAspectRatio="xMinYMid meet" aria-hidden data-dots={dots.join("+")} data-each={each} className="min-h-0 w-full flex-1 max-sm:h-11 max-sm:w-24 max-sm:flex-none" fill="currentColor">
    <path d={at.map(([x, y]) => (sheets ? sheet(x, y, cell) : one ? person(x, y, cell) : dot(x, y))).join("")} {...(!sheets && !one && { stroke: "currentColor", strokeLinecap: "round", strokeWidth: n(cell * 0.74) })} />
  </svg>;
}

/**
 * Stands on a card where a figure of the paper would. It is a drawing of who or what was studied, from the facts that we hold, and it is
 * flat and labelled so that nobody takes it for a picture from the paper. On a phone it is a strip, with the words beside the drawing.
 */
export function StudyTile({ paper: p }: { paper: Card }) {
  const t = tileOf(p), { each } = t.groups ? share(t.groups) : { each: 1 }, sheets = !p.participants;
  return <div role="group" aria-label={`${studyLabel(p.studyType, p.alone)} at a glance`} className="tint tile flex w-full gap-1.5 overflow-hidden rounded-lg border p-2 text-xs leading-[1.2] max-sm:items-center max-sm:gap-3 max-sm:px-3 max-sm:text-note max-sm:leading-[1.35] sm:aspect-4/3 sm:flex-col" style={studyColours(p.isRetracted ? "retracted" : p.studyType, isPlain(p))}>
    {t.groups && !(p.participants && p.participants <= 2) ? <Crowd groups={t.groups} sheets={sheets} rows={1 + t.lines.length + Number(!!t.result)} /> : <Marks paper={p} />}
    <div className="min-w-0 text-ink max-sm:flex max-sm:flex-1 max-sm:flex-wrap max-sm:gap-x-3">
      {t.count && <p className="flex flex-wrap items-baseline justify-between gap-x-2"><span><strong className="mr-0.5 text-sm leading-none font-bold tabular-nums">{t.count[0]}</strong> {t.count[1]}</span>{each > 1 && <span className="tabular-nums">1 {sheets ? "sheet" : "dot"} = {num(each)}</span>}</p>}
      {t.kind && <p className="font-bold">{t.kind}</p>}
      {t.lines.map((l, i) => <p key={l} className={i === 0 && t.warn ? "font-semibold text-warn" : ""}>{l.replaceAll("-", "\u2011")}</p>)}
      {t.result && <p>{t.result[0] === "Authors report" ? <>Authors<span className="sr-only"> report</span>:</> : t.result[0]} <strong className="font-bold">{t.result[1]}</strong></p>}
    </div>
  </div>;
}
