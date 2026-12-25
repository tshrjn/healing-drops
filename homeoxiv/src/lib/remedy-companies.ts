import type { Paper } from "./types";

/**
 * Companies that make or sell homeopathic medicines, or medicines made in a like way. Listed only where the name itself or a paper here says
 * so, with the words that do. A company that we only know from elsewhere is not listed. `says` is quoted from `paper` as printed.
 */
type Maker = {
  /** As a reader sees it. */ name: string; /** How statements on funding and conflicts write it. */ named: RegExp; /** Its page here, when authors gave it as their address. */ id?: string;
  /** The kind of medicines, when a paper calls them something other than homeopathic. */ kind?: string; why: string; says?: string; paper?: string; /** The words are in the full text of the paper, and not in its record. */ inText?: true;
};
export const MAKERS: Maker[] = [
  { name: "Heel", named: /\bHeel\b/, id: "biologische-heilmittel-heel-gmbh", why: "A paper here calls it", says: "a manufacturer of Homeopathic Preparations", paper: "42865583" },
  { name: "Deutsche Homöopathie-Union (DHU)", named: /\bDHU\b|Homöopathi(?:e|sche)-Union/, id: "deutsche-homoopathie-union", why: "The name means “German homeopathy union”, and a paper here names the company that makes its medicines as", says: "DHU-Arzneimittel GmbH & Co. KG", paper: "41819482" },
  { name: "Hevert-Arzneimittel", named: /\bHevert\b/, id: "hevert-arzneimittel-gmbh", why: "The name says that it makes medicines, and a review here of research on homeopathic preparations says:", says: "none of the publications included in this review used Hevert products", paper: "29377709" },
  { name: "Cassella-med", named: /\bCassella/, id: "cassella-med-gmbh", why: "A trial here of a homeopathic cough syrup calls it", says: "the marketing authorisation holder of the study product", paper: "29558782" },
  { name: "H.N. Cristiano", named: /\bCristiano\b.*\bHomeopathic Laborator/, id: "hn-cristiano-homeopathic-laboratory-and-pharmacy", why: "The name says that it is a homeopathic laboratory and pharmacy." },
  { name: "Dr. Willmar Schwabe India", named: /\bSchwabe India\b/, id: "willmar-schwabe-india-pvt-ltd", why: "A study here names it as the source of the homeopathic medicines it used:", says: "The potencies of 6CH, 30CH, and 200CH (Dr. Willmar Schwabe India", paper: "41242067", inText: true },
  { name: "Boiron", named: /\bboiron\b/i, why: "A paper here calls it a", says: "pharmaceutical company producing homeopathic medicines", paper: "37598770" },
  { name: "Standard Homeopathic (Hyland’s)", named: /\bStandard Homeopathic\b|\bHyland[’']?s\b/, why: "A paper here calls it", says: "a US-based manufacturer of homeopathic medicines", paper: "31785596" },
  { name: "Similasan", named: /\bSimilasan\b/, why: "A case report here is about its", says: "homeopathic eye drops (Similasan Pink Eye Relief)", paper: "29042447" },
  { name: "Guna", named: /\bGUNA\b|\bGuna (?:S\.?p\.?A|Laborator)/, why: "A paper here calls it", says: "one of the pharmaceutical companies manufacturing and distributing homeopathically prepared signaling molecules", paper: "34798672" },
  { name: "Weleda", named: /\bWeleda\b/i, kind: "anthroposophic", why: "A paper here names it as one of", says: "two manufacturers of anthroposophic medicinal products", paper: "37805577" },
  { name: "Wala", named: /\bWala Heilmittel\b/i, kind: "anthroposophic", why: "A paper here names it as one of", says: "two manufacturers of anthroposophic medicinal products", paper: "37805577" },
];
/** By the id of the page of an institution. */
export const REMEDY_COMPANIES: Record<string, Maker> = Object.fromEntries(MAKERS.flatMap((m) => (m.id ? [[m.id, m]] : [])));

/** "Boiron and Heel" */
const list = (m: Maker[]) => new Intl.ListFormat("en", { type: "conjunction" }).format(m.map((x) => x.name));
const PAID = /\b(?:funded|financed|sponsored|paid for|finanziert|gefördert)\b/i, STAFF = /\bemploy(?:ed|ees?|ment)\b|\bworks? (?:for|at)\b|\bdirector of [\p{L} ]{3,40} (?:for|at)\b/iu;
const NOBODY = /\b(?:not|no|none|never|neither|nor)\b/i;
const sentences = (s: string | null) => (s ?? "").split(/(?<=\.)\s+(?=\p{Lu})|;\s+/u);

/**
 * Says that a company which makes such medicines paid for a study or employs an author, from the paper's record alone. The same words
 * whatever the study found. Null when the record names none, which does not prove that there was none.
 */
export function remedyMakers(p: Pick<Paper, "funding" | "conflicts" | "institutions">): string | null {
  const said = sentences(p.conflicts), where = new Set(p.institutions.map((i) => i.id));
  const paid = MAKERS.filter((m) => m.named.test(p.funding ?? "") || said.some((s) => PAID.test(s) && /\b(?:study|trial|studie|work|research|position|post)\b/i.test(s) && !NOBODY.test(s) && m.named.test(s)));
  const staff = MAKERS.filter((m) => (m.id && where.has(m.id)) || said.some((s) => STAFF.test(s) && !NOBODY.test(s) && m.named.test(s)));
  if (!paid.length && !staff.length) return null;
  const many = (m: Maker[], one: string, more: string) => `${list(m)} ${m.length > 1 ? more : one}`, same = paid.length > 0 && list(paid) === list(staff);
  const all = MAKERS.filter((m) => paid.includes(m) || staff.includes(m)), kinds = [...new Set(all.map((m) => m.kind ?? "homeopathic"))].join(" or ");
  const facts = same ? [`${many(paid, "is named as a funder", "are named as funders")}, and as the employer or address of an author`]
    : [paid.length && many(paid, "is named as a funder", "are named as funders"), staff.length && many(staff, "is the employer or address of an author", "are the employers or addresses of authors")].filter(Boolean);
  return `${facts.join(", and ")}. ${all.length > 1 ? "These are companies that make" : "This is a company that makes"} ${kinds} medicines.`;
}
