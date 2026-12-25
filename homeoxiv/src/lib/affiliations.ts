import { institution } from "./institutions";
import { makerIn } from "./remedy-companies";
import type { Institution } from "./types";

const COUNTRIES = ["India", "Germany", "Switzerland", "Austria", "France", "Italy", "Spain", "Portugal", "Netherlands", "Belgium", "Norway", "Sweden", "Denmark", "Finland", "Poland", "Czech Republic", "Hungary", "Romania", "Bulgaria", "Greece", "Turkey", "Türkiye", "Israel", "Iran", "Iraq", "Saudi Arabia", "Egypt", "South Africa", "Nigeria", "Ghana", "Kenya", "Ethiopia", "Pakistan", "Bangladesh", "Sri Lanka", "Nepal", "Malaysia", "Singapore", "Indonesia", "Thailand", "Vietnam", "China", "Taiwan", "Hong Kong", "Japan", "South Korea", "Australia", "New Zealand", "Canada", "Mexico", "Brazil", "Argentina", "Chile", "Colombia", "Cuba", "Peru", "Ecuador", "Uruguay", "Ireland", "Russia", "Ukraine", "Serbia", "Croatia", "Slovenia", "Slovakia", "Lithuania", "Latvia", "Estonia", "United Arab Emirates", "Jordan", "Lebanon", "Qatar", "Kuwait", "Oman", "Bahrain", "Tunisia", "Algeria", "Morocco", "Philippines", "Azerbaijan", "Kazakhstan", "Uzbekistan", "Armenia", "Belarus", "Moldova", "Montenegro", "Bosnia and Herzegovina", "North Macedonia", "Albania", "Cyprus", "Malta", "Luxembourg", "Iceland", "Mauritius", "Uganda", "Tanzania", "Zimbabwe", "Costa Rica", "Venezuela", "Bolivia", "Paraguay"];
const ALIASES: [RegExp, string][] = [
  [/\b(USA|U\.S\.A\.?|United States( of America)?|U\.S\.)(?=\W|$)/i, "United States"],
  [/\b(UK|U\.K\.|United Kingdom|England|Scotland|Wales|Northern Ireland)(?=\W|$)/i, "United Kingdom"],
  [/\b(Republic of Korea|Korea)\b/i, "South Korea"],
  [/\bBrasil\b/i, "Brazil"], [/\bEspaña\b/i, "Spain"], [/\bMéxico\b/i, "Mexico"], [/\bRussian Federation\b/i, "Russia"], [/\bUAE\b/, "United Arab Emirates"], [/\bDeutschland\b/i, "Germany"], [/\bThe Netherlands\b/i, "Netherlands"],
];

/** Three-letter codes, which one publisher prints at the end of every address. */
const CODES: Record<string, string> = { ARE: "United Arab Emirates", ARG: "Argentina", AUS: "Australia", AUT: "Austria", BEL: "Belgium", BGD: "Bangladesh", BGR: "Bulgaria", BHR: "Bahrain", BRA: "Brazil", CAN: "Canada", CHE: "Switzerland", CHL: "Chile", CHN: "China", COL: "Colombia", CZE: "Czech Republic", DEU: "Germany", DNK: "Denmark", ECU: "Ecuador", EGY: "Egypt", ESP: "Spain", ETH: "Ethiopia", FIN: "Finland", FRA: "France", GBR: "United Kingdom", GHA: "Ghana", GRC: "Greece", HRV: "Croatia", HUN: "Hungary", IDN: "Indonesia", IND: "India", IRL: "Ireland", IRN: "Iran", IRQ: "Iraq", ISR: "Israel", ITA: "Italy", JOR: "Jordan", JPN: "Japan", KEN: "Kenya", KOR: "South Korea", KWT: "Kuwait", LBN: "Lebanon", LKA: "Sri Lanka", MAR: "Morocco", MEX: "Mexico", MYS: "Malaysia", NGA: "Nigeria", NLD: "Netherlands", NOR: "Norway", NPL: "Nepal", NZL: "New Zealand", OMN: "Oman", PAK: "Pakistan", PER: "Peru", PHL: "Philippines", POL: "Poland", PRT: "Portugal", QAT: "Qatar", ROU: "Romania", RUS: "Russia", SAU: "Saudi Arabia", SGP: "Singapore", SRB: "Serbia", SVK: "Slovakia", SVN: "Slovenia", SWE: "Sweden", THA: "Thailand", TUN: "Tunisia", TUR: "Turkey", TWN: "Taiwan", UKR: "Ukraine", USA: "United States", VNM: "Vietnam", ZAF: "South Africa" };

/** Ordered: the first pattern that matches a segment wins, so a university beats its department. */
const RANK: RegExp[] = [
  /central council for research in hom(o)?eopathy/i,
  /universi(ty|t[àáäé]|dad|dade|teit|tät)|\bIIT\b|\bAIIMS\b|indian institute of|\bcharité/i,
  /national institute|research institute|\binstitut/i,
  /medical college|\bcollege\b/i,
  /hospital|klinik(um)?\b|\bclinic\b|h[oô]pital/i,
  /council|foundation|academy|\bcent(re|er)\b|ministry|laborator|\bsociety\b|\bschool\b|\bGmbH\b|\bLtd\b|\bassociation\b|stiftung\b|\bfondazione\b|\borgani[sz]ation\b|\bcommission\b/i,
];
const SUBUNIT = /^(the )?(department|dept\.?|division|faculty|section|unit|school|chair|office|laboratory|lab|graduate|program(me)?|postgraduate|p\.?g\.?)\b/i;

export function parseAffiliation(raw: string): Institution | null {
  const text = raw
    .replace(/\S+@\S+/g, " ").replace(/\+?\d[\d\s()-]{7,}\d/g, " ") // never keep emails or phone numbers
    .replace(/electronic address:?/gi, " ")
    .replace(/^\s*(\d+|[a-z])\s*[.)]?\s+(?=[A-Z])/, "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  const segments = text.split(/\s*[,;]\s*|(?<!\b(?:[A-Z]|St|Ste|Dr|Prof|Mr|Mrs|Smt|Shri|Sri|Mt|Ft|Govt|Pvt|Univ|Dept|Inst|Hosp|Med|Hom|No))\.\s+(?=[A-Z])/).map((s) => s.replace(/[.\s]+$/, "").trim()).filter(Boolean);
  let name: string | undefined;
  for (const re of RANK) {
    // A maker of remedies often prints its name alone ("Boiron, Messimy, France"), which no word above knows. A university in the same address comes first.
    const maker = re === RANK.at(-1) && segments.map(makerIn).find(Boolean);
    if (maker) return institution(maker.name, findCountry(text));
    const hits = segments.filter((s) => re.test(s) && s.length > 4 && s.length < 120);
    name = hits.find((s) => !SUBUNIT.test(s));
    if (name) break;
  }
  // No recognisable institution: leave it out rather than invent one from an address.
  if (!name) return null;
  const found = name;
  name = name.replace(/^govt\.? /i, "Government ").replace(/\s*\((CCRH|NIH)\)\s*/i, " ").replace(/^affiliated (to|with)\s+/i, "").replace(/^the\s+/i, "")
    .replace(/\bD\.?\s*N\.?\s*De\b/, "D. N. De").replace(/\s+&\s+/g, " and ").trim();
  return institution(name, findCountry(text), text.slice(text.indexOf(found) + found.length));
}

function findCountry(text: string): string | null {
  const code = CODES[text.match(/,\s*([A-Z]{3})[.;\s]*$/)?.[1] ?? ""];
  if (code) return code;
  // The country is written last, so the last mention wins ("Indiana University" is not India).
  let best: { at: number; name: string } | null = null;
  const consider = (re: RegExp, name: string) => {
    for (const m of text.matchAll(new RegExp(re.source, "giu"))) if (!best || m.index >= best.at) best = { at: m.index, name };
  };
  for (const c of COUNTRIES) consider(new RegExp(`(?<![\\p{L}])${c}(?![\\p{L}])`), c === "Türkiye" ? "Turkey" : c);
  for (const [re, name] of ALIASES) consider(re, name);
  return (best as { at: number; name: string } | null)?.name ?? null;
}
