import COUNTRIES from "./institution-countries.json";
import OTHER_NAMES from "./institution-names.json";
import PAIRS from "./institution-pairs.json";
import { slug } from "./text";
import type { Institution, Paper } from "./types";

/** Known institutions whose name is printed in several quite different ways. The first group of rules only tidies spelling. */
const KNOWN: [RegExp, string][] = [
  [/^central council (for|of) research in homo?eopathy\b/i, "Central Council for Research in Homoeopathy"],
  [/^(university of |university |universität )?witten[/-]herdecke( university)?$/i, "University of Witten/Herdecke"],
  [/^(dr\.? )?anjali chatterj(i|ee) regional research institute\b/i, "Dr Anjali Chatterji Regional Research Institute for Homoeopathy"],
  [/^(dr\.? ?)?(ddpr|d\.? ?p\.? ?rastogi)[\s-]+central research institute\b/i, "D. P. Rastogi Central Research Institute for Homoeopathy"],
  [/^hom(o)?eopath(y|ic) drug research institute\b/i, "Homoeopathic Drug Research Institute"],
  [/^["']?dun[aă]rea de jos["']? university\b/i, "Dunărea de Jos University of Galați"],
  [/^universidade estadual de campinas\b/i, "State University of Campinas (UNICAMP)"],
  [/são paulo state university\b|^paulista state university\b|^universidade estadual paulista\b/i, "São Paulo State University (UNESP)"],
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
/** Departments and job titles printed without the hospital or university they belong to. */
const PARTS = /^(klinik für .*|institut für pflege|urologische universitätsklinik|klinikum der universität|universitätslektor .*|state aided college teacher.*|director of .*|(homeopathic|homoeopathic|naturopathic|rheumatologic|outpatient|ruminant and swine) clinic|homeopathy centre|(oncology|pulmonary) institute|institute (of oncology|of pharmacology|of epidemiology i|for neurosciences|of social medicine and epidemiology)|(university )?(children|children's|women's) hospital|university hospital for children and adolescents|psychiatric university hospital|university library|university of (medicine and pharmacy|veterinary medicine)|centre hospitalier|civil hospital|district joint hospital|county emergency hospital|homo?eopathic medical college and hospital|(government )?college of pharmacy|pharmacy college|medical college p\.?o\.?|federal research cent(er|re)|federal institute of education|general chemistry laboratory|advanced centre for treatment)$/i;
/** One name used by separate institutes in several cities. Each is shown with its city, or not at all. */
const BRANCHES: [RegExp, string][] = [
  [/^regional research institute (?:for|of) homo?eopathy\b/i, "Regional Research Institute for Homoeopathy"],
  [/^central research institute (?:for|of) homo?eopathy\b/i, "Central Research Institute for Homoeopathy"],
  [/^(?:all india institute of medical sciences?|aiims)\b/i, "All India Institute of Medical Sciences"],
  [/^indian institute of technology\b(?! \()|^iit\b/i, "Indian Institute of Technology"],
  [/^national institute of technology\b/i, "National Institute of Technology"],
  [/^national institute of pharmaceutical education (?:and|&) research\b/i, "National Institute of Pharmaceutical Education and Research"],
  [/^government homo?eopathic medical college\b/i, "Government Homoeopathic Medical College and Hospital"],
  [/^government homo?eopathic hospital\b/i, "Government Homoeopathic Hospital"],
  [/^government medical college\b/i, "Government Medical College"],
  [/^government ayurveda (?:medical )?college\b/i, "Government Ayurveda Medical College and Hospital"],
];
/** Cities, with older spellings. A list, so that a street or a district is never taken for one. */
const CITIES: [string, string][] = ("Agartala|Agra|Ahmedabad|Aizawl|Ajmer|Aligarh|Amritsar|Aurangabad|Belagavi=Belgaum|Bathinda|Bengaluru=Bangalore|Bhopal|Bhubaneswar=Bhubaneshwar|Bibinagar|Bilaspur|Chandigarh|Chennai=Madras|Coimbatore|Cuttack|Dehradun|Deoghar|Dhanbad|Dibrugarh|Gandhinagar|Gangtok|Gorakhpur|Gudivada|Guntur|Guwahati=Gauhati|Gwalior|Hyderabad|Imphal|Indore|Itanagar|Jabalpur|Jaipur|Jalandhar|Jammu|Jamshedpur|Jodhpur|Kakinada|Kalyani|Kanpur|Kharagpur|Kochi=Cochin|Kolkata=Calcutta|Kottayam|Kozhikode=Calicut|Lucknow|Ludhiana|Madurai|Mangalagiri|Mangaluru=Mangalore|Mohali|Moradabad|Navi Mumbai|Mumbai=Bombay|Mysuru=Mysore|Nagpur|Nashik|New Delhi=Delhi|Noida|Patiala|Patna|Port Blair|Puducherry=Pondicherry|Pune|Puri|Rae Bareli=Raebareli|Raipur|Rajkot|Ranchi|Rishikesh|Roorkee|Rourkela|Sambalpur|Shillong|Shimla|Silchar|Siliguri|Srinagar|Surat|Thiruvananthapuram=Trivandrum|Thrissur|Tiruchirappalli=Trichy|Tirupati|Udaipur|Vadodara=Baroda|Varanasi|Vijayawada|Visakhapatnam|Warangal")
  .split("|").flatMap((c) => { const [now, ...old] = c.split("="); return [now, ...old].map((x): [string, string] => [x, now]); });

/** The first city written after the institute's name, which is where addresses put it. */
function cityIn(address: string): string | null {
  let best: { at: number; city: string } | null = null;
  for (const [written, city] of CITIES) {
    const at = address.search(new RegExp(`(?<!\\p{L})${written}(?!\\p{L})`, "iu"));
    if (at >= 0 && (!best || at < best.at)) best = { at, city };
  }
  return best?.city ?? null;
}

/**
 * The country of institutions whose record has none, or has a co-author's. Each was read in the printed address (a city, a state or a
 * code such as "PAK"), or is plain from the name. Where neither says, as for "Cancer Fatigue Clinic", the page shows no country.
 */
const COUNTRY = new Map(Object.entries(COUNTRIES).flatMap(([country, ids]) => ids.map((id) => [id, country])));

const proper = (s: string) => s.replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase());

/** One printed name, tidied. Null when it does not name a place: an address, a journal, or only "Hospital". */
function tidy(printed: string, address: string): string | null {
  let s = part(printed).replace(/“([^“”]*)”|„([^„“”]*)[“”]|‘([^‘’]*)’(?!\p{L})/gu, (_, a, b, c) => a ?? b ?? c).replace(/\s+/g, " ").trim()
    .replace(/^(and|c\/o|present address:|formerly (?:at|of)|&)\s+/i, "")
    .replace(/^.*\b(?:is|are) with (?:the )?/i, "") // "A and B are with the ..." also names people
    .replace(/^.*\b(?:professor|nutritionist|master's|student|surgeon|president)\b.*? (?:at|of) (?:the )?(?=(?:universi|pontif)[^ ]* )/i, "")
    .replace(/^(medical student|orthopaedic surgeon)\s+/i, "")
    .replace(/\s*\([A-Z]{1,2} [A-Z]\p{L}+\)$/u, "") // "(T Sample)", an author's name
    .replace(/\s*\(?\baffiliated (to|with)\b.*$/i, "")
    .replace(/\s+and (?:the )?(?:department|division) of .*$/i, "")
    .replace(/(?<=\p{L} university|\buniversity of \p{L}[\p{L}'-]+) (?:faculty|school|college|department) of (?!.* at ).*$/iu, "") // the university, whichever part of it
    .replace(/^(?:[\p{L}&]+ ){1,4}(?:department|dept\.?|division),? (?!of )(?=\p{Lu}.*(?:hospital|universi|college|institut))/iu, "")
    .replace(TRAILING_COUNTRY, "").replace(/[\s-]*\b\d{3} ?\d{2,3}$/, "")
    .replace(/\s+\d{4,}$/, "").replace(/\s+and Co$/i, "").replace(/^the\s+/i, "").trim();
  if ((s.match(/\(/g)?.length ?? 0) > (s.match(/\)/g)?.length ?? 0)) s = s.slice(0, s.lastIndexOf("(")).trim();
  if (/\bjournal\b|^\d+ .*\b(avenue|street|road)\b|^(retired )?professor\b|^independent (researcher|scholar|practitioner)|^government of \w/i.test(s)) return null;
  if (s.length < 3) return null;
  s = s.replace(/^[a-zà-ÿ]/, (c) => c.toUpperCase());
  for (const [re, name] of KNOWN) if (re.test(s)) return name;
  if (SWAPS.test(s)) return `University of ${proper(s.replace(/ university$/i, ""))}`;
  // "Regional Research Institute (Homoeopathy)", "(H)", "Homeopathy", "of Homeopathy" and "for Homoeopathy" are one institute.
  s = s.replace(/\b(research institute) (?:(?:for|of) (homo?eopathy)|\((hom\w+|H)\)|(homo?eopathy))/i, (_, a, b, c, d) => `${a} for ${b ?? (c === "H" ? "Homoeopathy" : c) ?? d}`).replace(/^(regional|central) research institute$/i, "$1 Research Institute for Homoeopathy");
  const branch = BRANCHES.find(([re]) => re.test(s));
  if (!branch) return NAMELESS.test(s) || PARTS.test(s) ? null : s;
  const city = cityIn(s) ?? cityIn(address);
  return city ? `${branch[1]}, ${city}` : null;
}

const TRAILING_COUNTRY = /(?<=\b(?:universi\p{L}+|hospital|klinik\p{L}*|college|institute?|centre|center)\b.*(?<!\b(?:of|de|do|da|del|di|in|the|for|and|named)))\s+(?:India|Germany|Romania|Ukraine|Italy|Brazil|Brasil|Poland|Israel|Turkey|USA|UK)$/iu;

/** "History Department/Example University" names one place twice. The university wins, then a hospital, college or institute. */
function part(s: string): string {
  if (!s.includes("/") || /witten|c\/o/i.test(s)) return s;
  const parts = s.split("/").map((x) => x.trim());
  if (parts.filter((x) => /universi/i.test(x)).length > 1) return s;
  return [/universi/i, /hospital|college/i, /institut|academy|cent(re|er)/i].map((re) => parts.find((x) => re.test(x) && x.includes(" "))).find(Boolean) ?? s;
}

/**
 * What stays the same however the name is spelled: accents, "homoeo", initials, an acronym at the end, and the Portuguese,
 * Spanish, German, Italian or French for "University of". It is the address of the institution's page, so it depends on the
 * name alone and never on the other papers.
 */
const idOf = (name: string) => slug(name.replace(/ı/g, "i")
  .replace(/\s*\((?:under )?[A-Z][A-Z./\s-]+\)$|\s*\([^)]*\b(?:deemed|central university)\b[^)]*\)$/i, (m) => (/deemed|central university/i.test(m) || m === m.toUpperCase() || /^\s*\(under /i.test(m) ? "" : m))
  .replace(/\s*[-–]\s*[A-Z]{3,8}$/, "")
  .replace(/^universidade? federal (?:de|do|da|dos) /i, "Federal University of ").replace(/^universidade (?:estadual|do estado) (?:de|do|da) /i, "State University of ")
  .replace(/^(?:universit[àä]t?|universidade?|université) (?:degli studi )?(?:de la|de|do|da|di|du) /i, "University of ").replace(/^universität /i, "University of ")
  .replace(/\b([A-Z])\.\s*(?=[A-Z])/g, "$1. ").replace(/\b([A-Z])\.? (?=[A-Z]\b)/g, "$1"))
  .replace(/homoeo/g, "homeo").replace(/(^|-)center(?=-|$)/g, "$1centre").replace(/^dr-(?!anjali)/, "").replace(/(homeopathic-medical-college)$/, "$1-and-hospital").replace(/-(?:of|for)-(?=(?:classical-|research-in-)?homeopath)/g, "-of-");

/**
 * Names that spelling rules cannot join: translations, old names of a hospital or university that was renamed, a campus or a school
 * of a university, and a parent body printed after "under". Read by hand. Two names are joined only when they are certainly one
 * place, or when the same author printed both. "H3 Centre of Classical Homeopathy" and "Centre for Classical Homeopathy" are two
 * places, and so are the Central Council for Research in Homoeopathy and the Central Council of Homoeopathy, which was the regulator.
 */
const SAME = new Map(Object.entries(OTHER_NAMES).flatMap(([name, others]) => others.map((o) => [idOf(o), name])));

/** `address` is the rest of the printed affiliation, which says which branch of a national institute this is. */
export function institution(printed: string, country: string | null, address = ""): Institution | null {
  const tidied = tidy(printed, address), name = tidied && (SAME.get(idOf(tidied)) ?? tidied), id = name && idOf(name);
  return id ? { id, name, country } : null;
}

/** Two places that one address names together, such as a hospital and its university. Read by hand: "Lady Hardinge Medical College and SSK Hospital" is one place. */
const TWO = new Map(Object.entries(PAIRS).map(([name, both]) => [idOf(name), both]));

/** As `institution`, for a name that may stand for two of them. */
export function institutionsIn(printed: string, country: string | null): Institution[] {
  const one = institution(printed, country);
  return one ? TWO.get(one.id)?.flatMap((name) => institution(name, country) ?? []) ?? [one] : [];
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
    const now = institutionsIn(i.name, i.country);
    for (const x of now) {
      const e = seen.get(x.id) ?? seen.set(x.id, { names: new Map(), countries: new Map() }).get(x.id)!;
      add(e.names, x.name);
      if (x.country) add(e.countries, x.country);
    }
    return { old: i.id, ids: now.map((x) => x.id) };
  }));
  const shown = new Map([...seen].map(([id, e]) => [id, { id, name: commonest(e.names)!, country: COUNTRY.get(id) ?? commonest(e.countries, true) }]));
  return papers.map((p, n) => {
    const ids = new Map(read[n].map((r) => [r.old, r.ids]));
    const unique = (list: string[]) => [...new Set(list)];
    return { ...p, institutions: unique(read[n].flatMap((r) => r.ids)).map((id) => shown.get(id)!), authors: p.authors.map((a) => ({ ...a, institutionIds: unique(a.institutionIds.flatMap((x) => ids.get(x) ?? [])) })) };
  });
}
