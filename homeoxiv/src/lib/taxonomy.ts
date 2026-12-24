import type { Paper, StudyType, Summary } from "./types";

export const STUDY_TYPES: Record<StudyType, { label: string; note: string }> = {
  "systematic-review": { label: "Systematic review", note: "Pools or appraises many studies. Its strength depends on the studies it includes." },
  rct: { label: "Randomised trial", note: "Participants were allocated to groups at random. Size, blinding and dropouts still matter." },
  "clinical-trial": { label: "Clinical trial", note: "A treatment study in people, not recorded as randomised." },
  observational: { label: "Observational", note: "Watches what happens without assigning treatment. It cannot show that a treatment caused a change." },
  "case-report": { label: "Case report", note: "Describes one or a few patients with no comparison group. It cannot show that a treatment works." },
  laboratory: { label: "Laboratory", note: "Done in cells, animals, plants or materials. Results may not carry over to people." },
  review: { label: "Narrative review", note: "An overview chosen and interpreted by its authors, without a systematic search." },
  commentary: { label: "Commentary", note: "Editorial, letter or opinion. Not a study." },
  other: { label: "Other", note: "The source does not state a study type we can classify." },
};

const NOT_RANDOM = /\b(non|not|without|un|quasi)[-\u2010-\u2015\s]?random(i[sz]ed|i[sz]ation|ly)/g;
/** A title that says the study was not randomised settles it, even against the index's own tag. */
export const saysNotRandomised = (title: string) => title.toLowerCase().search(NOT_RANDOM) >= 0;

export function classifyStudy(pubTypes: string[], title: string, abstract: string): StudyType {
  const pt = pubTypes.join(" | ").toLowerCase();
  // "Non-randomised" must never read as "randomised".
  const t = title.toLowerCase().replace(NOT_RANDOM, " ");
  const a = abstract.toLowerCase().replace(NOT_RANDOM, " ");
  // A protocol has no results yet, so it is never shown as the review or trial it plans.
  if (/protocol/.test(pt) || /\bprotocol (for|of)\b|\b(study|trial|review) protocol\b/.test(t)) return "other";
  if (/systematic review|meta-analysis/.test(pt) || /systematic review|meta-?analys/.test(t)) return "systematic-review";
  if (/editorial|comment|letter|news|erratum/.test(pt) || /^(correction|erratum|response) to|letter to the editor|editorial/.test(t)) return "commentary";
  if (!saysNotRandomised(title)) {
    // Several trials in a title means a paper about trials, not a trial.
    if (/randomi[sz]ed controlled trial/.test(pt) || /randomi[sz]ed(?!.{0,40}\b(trials|studies)\b)/.test(t)) return "rct";
  }
  if (/case reports?/.test(pt) || /\bcase (report|series|stud(y|ies))\b|: a case\b/.test(t)) return "case-report";
  if (/clinical trial/.test(pt) || /open-label|(clinical|controlled|pilot) trial\b|single-(arm|group)|(?<!non[-\s]?)\binterventional (study|trial)\b/.test(t)) return "clinical-trial";
  if (/\breview\b/.test(pt) || /\breview\b|overview/.test(t)) return "review";
  if (/observational study/.test(pt) || /observational|cohort|cross-sectional|survey|retrospective|prevalence|questionnaire/.test(t)) return "observational";
  if (/in vitro|in vivo|\bmice\b|\bmouse\b|\brats?\b|cell line|nanoparticle|spectroscop|zebrafish|ultra-?dilut|cytotoxic|seedling|apoptosis/.test(t)) return "laboratory";
  if (/(were|was) randomi[sz]ed|randomly (assigned|allocated)/.test(a)) return /\bmice\b|\brats\b|\bwistar\b|\bseedlings\b|\bcell lines?\b/.test(a) ? "laboratory" : "rct";
  if (/cross-sectional|observational study|cohort study|questionnaire/.test(a)) return "observational";
  if (/\bin vitro\b|\bcell lines?\b|\bwistar\b|\bmice\b/.test(a)) return "laboratory";
  return "other";
}

const fold = (s: string) => s.toLowerCase().replace(/œ/g, "oe").normalize("NFKD").replace(/\p{M}/gu, "");
/** Homeopathy, homoeopathic, homéopathie, Homöopathie, omeopatia and so on. */
const NAMED = /omeopat|omoeopat|omoopat/;
/** Titles that name a homeopathic preparation or method without the word itself, such as "Stannum metallicum 30x". */
const PRACTICE = /\bnosodes?\b|\bpotenti[sz]ed\b|\b(ultra-?|high(ly)?[- ])dilut|\b(6|12|30|200|1000)c\b|\b(3|6|8|12|30|200)x\b|\b\d{1,4} ?(ch|dh)\b|\brepertor(y|ies|i[sz]ation)\b(?! grid)/;

/**
 * Whether a paper is about homeopathy or only mentions it in the abstract. It reads the title, the journal name and the index's
 * keywords and subject headings, and nothing else. What the paper found is never an input, so a null result cannot be left out by it.
 */
export function aboutHomeopathy(title: string, journal: string, terms: string[] = []): boolean {
  return NAMED.test(fold([title, journal, ...terms].join(" | "))) || PRACTICE.test(fold(title));
}

type TopicDef = { id: string; name: string; group: "Condition" | "Field"; blurb: string; re: RegExp };

export const TOPICS: TopicDef[] = [
  { id: "respiratory-allergy", name: "Respiratory & allergy", group: "Condition", blurb: "Asthma, rhinitis, coughs, colds and influenza.", re: /asthma|rhinit|allerg|respirat|influenza|bronch|cough|sinus|common cold|tonsil|covid|sars-cov|pneumon/i },
  { id: "skin", name: "Skin", group: "Condition", blurb: "Eczema, psoriasis, warts, acne and other skin conditions.", re: /eczema|dermat|psoria|\bwarts?\b|\bacne\b|urticaria|vitiligo|\bskin\b|lichen|alopecia|wound/i },
  { id: "mental-health-sleep", name: "Mental health & sleep", group: "Condition", blurb: "Anxiety, depression, ADHD, insomnia and stress.", re: /anxi|depress|insomnia|\bsleep|\badhd\b|attention deficit|autis|stress disorder|mental health|psychiatr|bruxism/i },
  { id: "womens-health", name: "Women's health", group: "Condition", blurb: "Menopause, menstrual conditions, fertility, pregnancy and birth.", re: /menopaus|menstru|dysmenorr|polycystic|\bpcos\b|pregnan|labou?r pain|childbirth|gyn(a)?ecolog|endometri|breast ?feeding|lactation|infertil|fibroid|leucorr|vagin/i },
  { id: "child-health", name: "Child health", group: "Condition", blurb: "Studies in infants, children and adolescents.", re: /\bchild|p(a)?ediatric|infant|adolescen|neonat|teething|otitis/i },
  { id: "pain-musculoskeletal", name: "Pain & musculoskeletal", group: "Condition", blurb: "Arthritis, back pain, headache, injury and recovery after surgery.", re: /arthrit|\bpain\b|fibromyalg|migraine|headache|musculoskelet|osteo|sprain|\bback\b|arnica|spondyl|gout|sciatica|tendin/i },
  { id: "digestive", name: "Digestive", group: "Condition", blurb: "Irritable bowel, diarrhoea, reflux, liver and haemorrhoids.", re: /irritable bowel|diarrh|gastr|h(a)?emorrhoid|constipat|colitis|dyspeps|hepat|\bliver\b|bowel|anal fissure/i },
  { id: "cancer-care", name: "Cancer & supportive care", group: "Condition", blurb: "Cancer research and care alongside cancer treatment.", re: /cancer|oncolog|tumou?r|carcinom|chemotherap|radiotherap|leuk(a)?emi|melanom|neoplasm/i },
  { id: "metabolic-heart", name: "Metabolic & heart", group: "Condition", blurb: "Diabetes, thyroid, blood pressure, weight and kidney health.", re: /diabet|hypertens|thyroid|obes|cardio|cholesterol|lipid|uric acid|kidney|renal|urolith/i },
  { id: "infection", name: "Infection", group: "Condition", blurb: "Bacterial, viral, fungal and parasitic disease.", re: /infecti|bacteri|antimicrob|antibiotic|\bvir(us|al)\b|malaria|candida|fung|parasit|dengue|tubercul|sepsis|leishman|chikungunya|epidemic/i },
  { id: "basic-research", name: "Basic research", group: "Field", blurb: "High dilutions, physics, chemistry and laboratory models.", re: /high(ly)? dilut|ultra-?(high )?dilut|ultra-?low dose|potenti[sz]|potenc(y|ies)|nanopartic|spectroscop|in vitro|hormesis|succuss|water structure|solvatochrom/i },
  { id: "remedies-provings", name: "Remedies & provings", group: "Field", blurb: "Materia medica, pathogenetic trials, repertory and prescribing.", re: /proving|pathogenetic trial|materia medica|repertor|individuali[sz]ed|constitutional|homeopathic medicine|nosode|prognostic factor/i },
  { id: "veterinary-plants", name: "Animals & plants", group: "Field", blurb: "Veterinary use, livestock and agriculture.", re: /veterinar|livestock|\bcattle\b|\bcows?\b|\bdogs?\b|\bpigs?\b|poultry|mastitis|\bplants?\b growth|agricultur|\bcrops?\b|seedling|\bfish\b|organic farm/i },
  { id: "safety-quality", name: "Safety & quality", group: "Field", blurb: "Adverse events, product quality, toxicity and regulation.", re: /adverse|safety|toxic|poison|contamin|quality control|pharmacovigil|regulat|side effect|standardi[sz]ation/i },
  { id: "evidence-debate", name: "Evidence & debate", group: "Field", blurb: "Critical appraisal, research methods, placebo and scepticism.", re: /placebo (effect|response)|critical apprais|scepti|skepti|pseudosc|misinformation|risk of bias|quality of evidence|reporting quality|controvers|plausib|ethic|research method/i },
  { id: "use-education-history", name: "Use, education & history", group: "Field", blurb: "Who uses it, how it is taught, policy and history.", re: /prevalence|attitude|perception|utili[sz]ation|\bsurvey|education|student|histor|hahnemann|policy|health system|integrative|complementary and alternative|traditional medicine/i },
];

export const TOPIC_BY_ID = new Map(TOPICS.map((t) => [t.id, t]));

/** Title, keywords and MeSH decide the topics. The abstract is used only when they say nothing. */
export function classifyTopics(title: string, terms: string[], abstract: string): string[] {
  // Every paper is indexed under homeopathy itself, so those headings carry no information.
  const head = [title, ...terms.filter((t) => !/^(homeopathy|homoeopathy|complementary therapies|humans?|animals|materia medica)$/i.test(t))].join(" ; ");
  const hit = (s: string) => TOPICS.filter((t) => t.re.test(s)).map((t) => t.id);
  const main = hit(head);
  return (main.length ? main : hit(abstract)).slice(0, 4);
}

export type Outcome = Exclude<Summary["reportedResult"], "not-applicable">;
/** What the authors report, in their terms. Never a verdict by this site. */
export const OUTCOMES: Record<Outcome, { label: string; short: string }> = {
  "favours-homeopathy": { label: "Authors report a benefit", short: "A benefit" },
  "no-difference": { label: "Authors report no difference", short: "No difference" },
  mixed: { label: "Authors report mixed results", short: "Mixed results" },
  "favours-comparator": { label: "Authors report the comparison did better", short: "The comparison did better" },
  unclear: { label: "Result unclear from the source", short: "Unclear" },
};
export const resultOf = (p: Paper): Outcome | null => (p.summary && p.summary.reportedResult !== "not-applicable" ? p.summary.reportedResult : null);
