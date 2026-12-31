import { PERSON } from "./taxonomy";
import type { Paper, StudyType } from "./types";

const NUMBER = /(?<![\d.,-])\d{1,3}(?:,\d{3})+(?![\d,])|(?<![\d.,-])\d+(?![\d%]|[.,]\d)/g;
const numbers = (s: string) => [...s.matchAll(NUMBER)].map((m) => Number(m[0].replaceAll(",", "")));
/** The clauses of a sample: "90 randomised (45 per group); 74 analysed" has three. A comma inside a number is not an end. */
const clauses = (s: string) => {
  const inner = [...s.matchAll(/\(([^()]*\d[^()]*)\)/g)].map((m) => m[1]);
  return [s.replace(/\([^()]*\d[^()]*\)/g, " "), ...inner].flatMap((x) => x.split(/;|,(?!\d{3})|\bof whom\b|\band(?= \d)|\bbut\b|\bfrom(?= \d)/i)).map((x) => x.trim()).filter(Boolean);
};
const ANALYSED = /\banaly[sz](?:ed|[ei]s)\b|\bevaluable\b|\bfinal sample\b|\bper[- ]protocol\b|\bintention[- ]to[- ]treat\b/i, RANDOM = /\brandomi[sz]ed\b/i;
const FINISHED = /\bcompleted\b|\bcompleters\b|\battended\b|\bstudy population\b|\bfollowed up\b/i;
const JOINED = /\brandomi[sz]ed\b|\benrol+ed\b|\brecruited\b|\bjoined\b|\bincluded\b|\bparticipants\b|\bpatients\b|\bassessed\b|\bentered\b|\bstarted\b/i, ASKED = /\binvited\b|\bscreened\b|\bapproached\b|\beligible\b/i;
/** "50 protocol-compliant patients", but not "957 doses" or "541 cases" of a database. */
const PEOPLE = new RegExp(`(?:${NUMBER.source}) (?:[\\w-]+ ){0,2}?(?:${PERSON}|enrolled cases)\\b`, "i");
const NOBODY: StudyType[] = ["systematic-review", "review", "commentary", "laboratory", "protocol"];

/**
 * How many people a study had, and whether that is only those whose results were analysed. The summary gives one number: the people
 * randomised when it is known, and otherwise those analysed. A number of the second kind can hide who dropped out, so it is shown with the word.
 */
export function peopleIn(p: Paper): { n: number; analysed: boolean } | null {
  const s = p.summary, text = s?.sampleSize ?? "";
  if (!s || p.isRetracted) return null;
  const parts = clauses(text);
  if (s.participants) {
    const n = s.participants, own = parts.filter((x) => numbers(x).includes(n));
    if (own.some((x) => RANDOM.test(x))) return { n, analysed: false };
    const more = parts.some((x) => JOINED.test(x) && !ASKED.test(x) && numbers(x).some((k) => k > n));
    return { n, analysed: own.some((x) => ANALYSED.test(x) || (more && FINISHED.test(x))) };
  }
  // The number who joined is not stated, but the number analysed is.
  const said = NOBODY.includes(p.studyType) ? [] : parts.flatMap((x) => (ANALYSED.test(x) ? numbers(x.match(PEOPLE)?.[0] ?? "").slice(0, 1) : []));
  return new Set(said).size === 1 ? { n: said[0], analysed: true } : null;
}
