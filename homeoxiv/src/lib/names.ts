/** `family` is as the source gives it. Null marks a group, such as a study group. Older files do not have it. */
export type Named = { name: string; family?: string | null };

const GROUP = /\b(group|collaborat|consorti|committee|commission|kommission|society|network|investigators|initiative|association|council|task force|team|panel)/i;
const PARTICLE = /^(van|von|de|der|den|des|del|della|di|da|das|do|dos|du|la|le|el|al|bin|ibn|zu|zur|zum|ten|ter|af|DE|DA|DOS|Van|Von|De|Der|Den|Del|Di|Da|Dos|Du|Ter)$/;
const SUFFIX = /^(jr|sr|júnior|junior|filho|neto|sobrinho|ii|iii)\.?$/i;

/** Splits a name into given names and surname, keeping particles ("von Ammon") and groups whole. */
export function splitName(a: Named): { given: string; family: string; group: boolean } {
  const name = a.name.trim().replace(/\s+/g, " ");
  if (a.family === null || (a.family === undefined && GROUP.test(name))) return { given: "", family: name, group: true };
  if (a.family && name.endsWith(a.family)) return { given: name.slice(0, -a.family.length).trim(), family: a.family, group: false };
  const words = name.split(" ");
  let at = words.length - 1;
  while (at > 1 && SUFFIX.test(words[at])) at--;
  while (at > 1 && PARTICLE.test(words[at - 1])) at--;
  return { given: words.slice(0, at).join(" "), family: words.slice(at).join(" "), group: false };
}

/** Accents dropped, and "ö" the same as "oe" and "o", so Güthlin, Guethlin and Guthlin agree. For comparing only, never for showing. */
export const fold = (s: string) => s.toLowerCase().replace(/ß/g, "ss").replace(/ø/g, "o").replace(/ł/g, "l").replace(/đ/g, "d").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/([aou])e/g, "$1").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export type NameKey = { /** The last word of the surname and the first initial. Names that differ here are never compared. */ block: string; /** Everything before that word. */ given: string[]; /** The first name is written out. */ full: boolean; /** How many of `given` belong to a surname with two parts. */ lead: number };
const words = (s: string) => s.split(/[\s.'’-]+/).filter(Boolean);
export function nameKey(a: Named): NameKey {
  const { given, family, group } = splitName(a);
  if (group) return { block: `group ${fold(family)}`, given: [], full: false, lead: 0 };
  // Hyphens and spaces come and go in double surnames, so all but the last word is compared like a middle name.
  const last = words(family).filter((w) => !PARTICLE.test(w) && !SUFFIX.test(w));
  // "RK Sample" and "R.K. Sample" are two initials.
  const first = words(given).filter((w) => !PARTICLE.test(w)).flatMap((w) => (/^\p{Lu}{2,3}$/u.test(w) && given === w ? [...w] : [w]));
  const all = [...first, ...(last.length ? last : [family])].map(fold).filter(Boolean);
  return { block: `${all.at(-1) ?? ""} ${first.length ? all[0]?.[0] ?? "" : ""}`, given: first.length ? all.slice(0, -1) : [], full: (fold(first[0] ?? "").length) > 2, lead: first.length ? Math.max(0, last.length - 1) : 0 };
}

/** Whether two names can belong to one person: "Raj K", "R", "Raj Kumar", "Rajkumar" and "Raj" can. "Raj" and "Ram" cannot, nor "Raj K" and "Raj P". */
export function compatible(a: NameKey, b: NameKey): boolean {
  if (a.block !== b.block || !a.given.length || !b.given.length) return false;
  if (a.lead && b.lead) return fits(a.given.slice(0, -a.lead), b.given.slice(0, -b.lead)) && fits(a.given.slice(-a.lead), b.given.slice(-b.lead));
  if ((a.lead || b.lead) && !(a.lead ? b : a).full) return false; // "E Jones" is not enough to mean Weatherley-Jones
  return fits(a.given, b.given);
}
/** One letter more or less, one that moved ("Shukdeb", "Sukhdeb"), or one vowel for another ("Dmitry", "Dmitri"). `loose` lets one letter go from each. */
function oneLetter(a: string, b: string, loose = false): boolean {
  if (a === b || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  const without = (w: string, i: number) => w.slice(0, i) + w.slice(i + 1), [s, l] = a.length < b.length ? [a, b] : [b, a];
  if (s.length < l.length) return [...l].some((_, i) => without(l, i) === s);
  return [...a].some((x, i) => [...b].some((y, j) => without(a, i) === without(b, j) && (x === y || (i === j ? /[aeiouy]/.test(x) && /[aeiouy]/.test(y) : loose))));
}
/** Two names that are written out and differ by one letter, in the first name or in the surname, and fit in all else. A hint for a reader. Nobody is joined for it. */
export function nearly(a: NameKey, b: NameKey): boolean {
  if (!a.full || !b.full) return false;
  const [x, y] = [a, b].map((k) => k.block.split(" ")[0]), [f, g] = [a.given[0], b.given[0]];
  if (x === y) return oneLetter(f, g, true) && compatible(a, { ...b, block: a.block, given: [f, ...b.given.slice(1)] });
  return f === g && oneLetter(x, y) && compatible(a, { ...b, block: a.block });
}
function fits(a: string[], b: string[]): boolean {
  if (!a.length || !b.length) return true;
  const [x, y] = [a[0], b[0]];
  if (x === y || ((x.length === 1 || y.length === 1) && x[0] === y[0])) return fits(a.slice(1), b.slice(1));
  const glued = (one: string, two: string[]) => two[0].length > 2 && !!two[1] && one.startsWith(two[0]) && (two[1].length === 1 ? one[two[0].length] === two[1] : one === two[0] + two[1]);
  return glued(x, b) ? fits(a.slice(1), b.slice(2)) : glued(y, a) ? fits(a.slice(2), b.slice(1)) : false;
}
