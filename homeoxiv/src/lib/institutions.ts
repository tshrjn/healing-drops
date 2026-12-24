import { slug } from "./text";
import type { Institution, Paper } from "./types";

/** Known institutions whose name is printed in several quite different ways. The first group of rules only tidies spelling. */
const KNOWN: [RegExp, string][] = [
  [/^central council (for|of) research in homo?eopathy\b/i, "Central Council for Research in Homoeopathy"],
  [/^(university of |university |universität )?witten[/-]herdecke( university)?$/i, "University of Witten/Herdecke"],
  [/^(dr\.? )?anjali chatterj(i|ee) regional research institute\b/i, "Dr Anjali Chatterji Regional Research Institute for Homoeopathy"],
  [/^d\.? ?p\.? rastogi central research institute\b/i, "D. P. Rastogi Central Research Institute for Homoeopathy"],
  [/^charité(?!\p{L})/iu, "Charité - Universitätsmedizin Berlin"],
  [/^(universidade paulista|university paulista|paulista university)\b/i, "Universidade Paulista (UNIP)"],
  [/^wisshom\b|^scientific society for homo?eopathy\b/i, "Scientific Society for Homeopathy (WissHom)"],
  [/^groupe hospitalier saint vincent$|^saint vincent hospital group$/i, "Groupe Hospitalier Saint Vincent"],
  [/^(philipps[- ]university (of )?marburg|universität marburg|university of marburg)$/i, "Philipps University of Marburg"],
  [/^(maimonides university|universidad maimónides)$/i, "Maimonides University"],
  [/^(brasilia university|universidade de brasília)$/i, "University of Brasília"],
  [/^national homo?eopathy research institute (in|for) mental health\b/i, "National Homoeopathy Research Institute in Mental Health"],
  [/^centre (for|of) classical homeopathy\b/i, "Centre for Classical Homeopathy"],
  [/^h3 centre (for|of) classical homeopathy\b/i, "H3 Centre of Classical Homeopathy"],
  [/\bgeneral hospital of aitoloakarnania\b/i, "General Hospital of Aitoloakarnania"],
  [/\biuliu ha[tțţ]ieganu\b/i, "Iuliu Hațieganu University of Medicine and Pharmacy"],
  [/^(universidade (de )?santo amaro|santo amaro university|university of santo amaro)\b/i, "University of Santo Amaro"],
  [/^technical university (of )?munich$|^technische universität münchen$/i, "Technical University of Munich"],
  [/^ministry of ayush\b/i, "Ministry of Ayush"],
  [/^sapienza university of rome$|^university of rome "?la sapienza"?$/i, "Sapienza University of Rome"],
];
/** "Exeter University" is the University of Exeter. Listed one by one, because York University and the University of York are not the same place. */
const SWAPS = /^(exeter|leipzig|strasbourg|leiden|adelaide|são paulo) university$/i;

/** "University Hospital" or "Medical College" without saying which one. Two different places would share a page. */
const NAMELESS = /^((government|district|general|university|public|private|teaching|medical) )*(hospitals?|clinics?|colleges?|medical college and hospital|laborator(y|ies)|enclave|department of medicine)$/i;
/** Papers with authors in several countries can give the wrong one. These are certain. */
const COUNTRY: Record<string, string> = { "mid-sweden-university": "Sweden", "university-of-melbourne": "Australia" };

const proper = (s: string) => s.replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());

/** One printed name, tidied. Null when it does not name a place: an address, a journal, or only "Hospital". */
function tidy(printed: string): string | null {
  let s = printed.replace(/\s+/g, " ").trim()
    .replace(/^(and|c\/o|present address:|formerly (?:at|of)|&)\s+/i, "")
    .replace(/^.*\b(?:is|are) with (?:the )?/i, "") // "A and B are with the ..." also names people
    .replace(/^.*\b(?:professor|nutritionist|master's|student|surgeon|president)\b.*? (?:at|of) (?:the )?(?=(?:universi|pontif)[^ ]* )/i, "")
    .replace(/^(medical student|orthopaedic surgeon)\s+/i, "")
    .replace(/\s*\([A-Z]{1,2} [A-Z]\p{L}+\)$/u, "") // "(T Sample)", an author's name
    .replace(/\s*\(?\baffiliated (to|with)\b.*$/i, "")
    .replace(/\s+\d{4,}$/, "").replace(/\s+and Co$/i, "").replace(/^the\s+/i, "").trim();
  if ((s.match(/\(/g)?.length ?? 0) > (s.match(/\)/g)?.length ?? 0)) s = s.slice(0, s.lastIndexOf("(")).trim();
  if (/\bjournal\b|^\d+ .*\b(avenue|street|road)\b|^(retired )?professor\b|^independent (researcher|scholar|practitioner)/i.test(s)) return null;
  if (s.length < 3 || NAMELESS.test(s)) return null;
  s = s.replace(/^[a-zà-ÿ]/, (c) => c.toUpperCase());
  for (const [re, name] of KNOWN) if (re.test(s)) return name;
  if (SWAPS.test(s)) return `University of ${proper(s.replace(/ university$/i, ""))}`;
  // "Regional Research Institute (Homoeopathy)", "of Homeopathy" and "for Homoeopathy" are one institute.
  return s.replace(/\b(research institute) (?:(?:for|of) (hom\w+)|\((hom\w+)\))/i, (_, a, b, c) => `${a} for ${b ?? c}`);
}

/**
 * What stays the same however the name is spelled: accents, "homoeo", initials, an acronym at the end, and the Portuguese,
 * Spanish, German, Italian or French for "University of". It is the address of the institution's page, so it depends on the
 * name alone and never on the other papers.
 */
const idOf = (name: string) => slug(name
  .replace(/\s*\((?:under )?[A-Z][A-Z./\s-]+\)$|\s*\([^)]*\b(?:deemed|central university)\b[^)]*\)$/i, (m) => (/deemed|central university/i.test(m) || m === m.toUpperCase() || /^\s*\(under /i.test(m) ? "" : m))
  .replace(/\s*[-–]\s*[A-Z]{3,8}$/, "")
  .replace(/^universidade? federal (?:de|do|da|dos) /i, "Federal University of ").replace(/^universidade (?:estadual|do estado) (?:de|do|da) /i, "State University of ")
  .replace(/^(?:universit[àä]t?|universidade?|université) (?:degli studi )?(?:de la|de|do|da|di|du) /i, "University of ").replace(/^universität /i, "University of ")
  .replace(/\b([A-Z])\.\s*(?=[A-Z])/g, "$1. ").replace(/\b([A-Z])\.? (?=[A-Z]\b)/g, "$1"))
  .replace(/homoeo/g, "homeo").replace(/-(?:of|for)-(?=(?:classical-|research-in-)?homeopath)/g, "-of-");

export function institution(printed: string, country: string | null): Institution | null {
  const name = tidy(printed), id = name && idOf(name);
  return id ? { id, name, country } : null;
}

/** The most frequent value. A tie gives the first, or null when `strict`. */
function commonest(counts: Map<string, number>, strict = false): string | null {
  const [a, b] = [...counts].sort((x, y) => y[1] - x[1]);
  return !a || (strict && b?.[1] === a[1]) ? null : a[0];
}

/** Gives each institution one page, shown under the spelling and country that most papers print. */
export function joinInstitutions(papers: Paper[]): Paper[] {
  const seen = new Map<string, { names: Map<string, number>; countries: Map<string, number> }>();
  const add = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
  const read = papers.map((p) => p.institutions.map((i) => {
    const now = institution(i.name, i.country);
    if (now) {
      const e = seen.get(now.id) ?? seen.set(now.id, { names: new Map(), countries: new Map() }).get(now.id)!;
      add(e.names, now.name);
      if (now.country) add(e.countries, now.country);
    }
    return { old: i.id, id: now?.id };
  }));
  const shown = new Map([...seen].map(([id, e]) => [id, { id, name: commonest(e.names)!, country: COUNTRY[id] ?? commonest(e.countries, true) }]));
  return papers.map((p, n) => {
    const ids = new Map(read[n].map((r) => [r.old, r.id]));
    const unique = (list: (string | undefined)[]) => [...new Set(list.filter((x) => x !== undefined))];
    return { ...p, institutions: unique(read[n].map((r) => r.id)).map((id) => shown.get(id)!), authors: p.authors.map((a) => ({ ...a, institutionIds: unique(a.institutionIds.map((x) => ids.get(x))) })) };
  });
}
