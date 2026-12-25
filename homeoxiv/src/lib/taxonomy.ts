import type { Paper, StudyType, Summary } from "./types";

export const STUDY_TYPES: Record<StudyType, { label: string; note: string }> = {
  "systematic-review": { label: "Systematic review", note: "Pools or appraises many studies. Its strength depends on the studies it includes." },
  rct: { label: "Randomised trial", note: "Participants were allocated to groups at random. Size, blinding and dropouts still matter." },
  "clinical-trial": { label: "Clinical trial", note: "A treatment study in people, not recorded as randomised." },
  observational: { label: "Observational", note: "Watches what happens without assigning treatment. It cannot show that a treatment caused a change." },
  "case-report": { label: "Case report", note: "Describes one or a few patients with no comparison group. It cannot show that a treatment works." },
  laboratory: { label: "Laboratory or animal", note: "Done in cells, animals, plants or materials. Results may not carry over to people." },
  review: { label: "Narrative review", note: "An overview chosen and interpreted by its authors, without a systematic search." },
  commentary: { label: "Commentary", note: "Editorial, letter or opinion. Not a study." },
  other: { label: "Other", note: "The source does not state a study type we can classify." },
};

const NOT_RANDOM = /\b(non|not|without|un|quasi)[-\u2010-\u2015\s]?random(i[sz]ed|i[sz]ation|ly)/g;
/** A title that says the study was not randomised settles it, even against the index's own tag. */
export const saysNotRandomised = (title: string) => title.toLowerCase().search(NOT_RANDOM) >= 0;

const ANIMAL = "(?:pig(?:let)?s?|swine|sows?|mice|mouse|murine|rats?|rodents?|hamsters?|rabbits?|dogs?|canines?|cats?|felines?|cows?|cattle|bovines?|calf|calves|heifers?|buffalo(?:es)?|sheep|ewes?|lambs?|goats?|horses?|equines?|chicks?|chickens?|broilers?|hens?|poultry|quails?|birds?|fish|tilapia|zebrafish|livestock|animals?)";
const PERSON = "(?:patients?|participants?|volunteers?|subjects?|people|persons?|humans?|women|men|children|infants?|adolescents?|adults?|girls|boys|students?|farmers?|veterinarians?)";
/** Animals named in a title about people. */
const NOT_ANIMAL = /\b(swine|bird|avian) (flu|influenza)\b|\bchicken ?pox\b|\bcat[- ]scratch\b|\bcow['’]?s?[- ]milk\b|\b(dog|cat|animal|horse|fish) (allerg\w*|dander|bites?|oil)\b/g;
const DONE_TO = "(?:were|was) (?:\\w+ ){0,2}?(?:divided|allocated|allotted|assigned|randomi[sz]ed|distributed|enrolled|recruited|included|selected|treated|fed|given|administered|housed|infected|inoculated|immuni[sz]ed|injected|supplemented|challenged|sacrificed|euthani[sz]ed)";
const ANIMALS = new RegExp(`\\b${ANIMAL}\\b`, "g"), PEOPLE = new RegExp(`\\b${PERSON}\\b`, "g");
/** "Rats were divided" or "40 male rats". */
const STUDIED = new RegExp(`\\b${ANIMAL} (?:\\([^)]*\\) )?${DONE_TO}\\b|\\b\\d+ (?:[\\w-]+ ){0,4}?${ANIMAL}\\b`);
const BENCH = /\bin vitro\b|\bcell lines?\b|\bwistar\b|\bseedlings?\b/g;

/** What the abstract talks about, by number of mentions. A trial in people may mention mice in its background, and a rat study patients. */
function weigh(abstract: string) {
  const a = abstract.toLowerCase(), n = (re: RegExp) => a.match(re)?.length ?? 0;
  const animals = n(ANIMALS), people = n(PEOPLE);
  return { animals, people, lab: Math.max(n(BENCH), n(/\bmice\b/g)) > people, animalsStudied: animals > people && STUDIED.test(a) };
}

/**
 * Whether the study was done in animals. The index's own headings come first, then the title. The abstract alone must be
 * overwhelmingly about animals, because calling a trial in people an animal study is the worse mistake.
 */
export function inAnimals(pubTypes: string[], title: string, abstract: string, terms: string[] = []): boolean {
  if (/veterinary/i.test(pubTypes.join(" "))) return true;
  const heading = (h: string) => terms.some((t) => t.toLowerCase() === h);
  if (heading("animals") !== heading("humans")) return heading("animals");
  const t = title.toLowerCase().replace(NOT_ANIMAL, " ");
  if (t.search(PEOPLE) >= 0) return false;
  if (t.search(ANIMALS) >= 0) return true;
  const { animals, people, animalsStudied } = weigh(abstract);
  return animalsStudied && animals >= 3 && animals > people * 2;
}

export function classifyStudy(pubTypes: string[], title: string, abstract: string, terms: string[] = []): StudyType {
  const pt = pubTypes.join(" | ").toLowerCase();
  // "Non-randomised" must never read as "randomised".
  const t = title.toLowerCase().replace(NOT_RANDOM, " ");
  const a = abstract.toLowerCase().replace(NOT_RANDOM, " ");
  // A protocol has no results yet, so it is never shown as the review or trial it plans.
  if (/protocol/.test(pt) || /\bprotocol (for|of)\b|\b(study|trial|review) protocol\b/.test(t)) return "other";
  if (/^(reply|comment|response|correction|erratum) (to|on)\b/.test(t)) return "commentary";
  if (/systematic review|meta-analysis/.test(pt) || /systematic review|meta-?analys/.test(t)) return "systematic-review";
  if (/editorial|comment|letter|news|erratum/.test(pt) || /letter to the editor|editorial/.test(t)) return "commentary";
  // The trial labels are for studies in people.
  const animals = inAnimals(pubTypes, title, abstract, terms);
  if (!saysNotRandomised(title)) {
    // Several trials in a title means a paper about trials, not a trial.
    if (/randomi[sz]ed controlled trial/.test(pt) || /randomi[sz]ed(?!.{0,40}\b(trials|studies)\b)|\brct\b/.test(t)) return animals ? "laboratory" : "rct";
  }
  if (/case reports?/.test(pt) || /\bcase (report|series|stud(y|ies))\b|: a case\b/.test(t)) return "case-report";
  if (/clinical trial/.test(pt) || /open-label|(clinical|controlled|pilot) trial\b|single-(arm|group)|(?<!non[-\s]?)\binterventional (study|trial)\b/.test(t)) return animals ? "laboratory" : "clinical-trial";
  if (/\breview\b/.test(pt) || /\breview\b|overview/.test(t)) return "review";
  if (/observational study/.test(pt) || /observational|cohort|cross-sectional|survey|retrospective|prevalence|questionnaire/.test(t)) return "observational";
  if (/in vitro|in vivo|\bmice\b|\bmouse\b|\brats?\b|cell line|nanoparticle|spectroscop|zebrafish|ultra-?dilut|cytotoxic|seedling|apoptosis/.test(t)) return "laboratory";
  const { lab, animalsStudied } = weigh(abstract);
  if (/(were|was) randomi[sz]ed|randomly (assigned|allocated)/.test(a)) return animals || animalsStudied || lab ? "laboratory" : "rct";
  const review = a.match(/\bthis (?:[\w-]+ ){0,2}review\b|\bliterature review (?:was|has been)\b/)?.[0];
  if (review) return /systematic/.test(review) ? "systematic-review" : "review";
  if (/cross-sectional|observational study|cohort study|questionnaire/.test(a)) return "observational";
  // A title about animals is not enough here: it may be an opinion piece or a review.
  if (lab || (animals && animalsStudied)) return "laboratory";
  return "other";
}

const fold = (s: string) => s.toLowerCase().replace(/œ/g, "oe").normalize("NFKD").replace(/\p{M}/gu, "");
/** Homeopathy, homoeopathic, homéopathie, Homöopathie, omeopatia and so on. */
const NAMED = /omeopat|omoeopat|omoopat/;
/** Titles that name a homeopathic preparation or method without the word itself, such as "Stannum metallicum 30x". */
const PRACTICE = /\bnosodes?\b|\bpotenti[sz]ed\b|\b(ultra-?|high(ly)?[- ])dilut|\b(6|12|30|200|1000)c\b|\b(3|6|8|12|30|200)x\b|\b\d{1,4} ?(ch|dh)\b|\brepertor(y|ies|i[sz]ation)\b(?! grid)/;

/** Remedy names. They are also used outside homeopathy, so they count only next to a homeopathy keyword. */
const REMEDY = /\barnica\b|oscillococcin|influenzinum|biotherapic|\bcanova\b|\bars[a-z]+ (album|iodatum)\b|um metallicum\b|tarantula cubensis|phenacetinum|lycopodium|\blow[- ]dilut|ultra-?low dose|\d+ ?c\b/;

/**
 * Whether a paper is about homeopathy or only mentions it in the abstract. It reads the title, the journal name and the index's
 * keywords and subject headings. Indexers also tag general papers on complementary medicine, so a keyword counts only if the
 * abstract, when there is one, names homeopathy too, or the title names a remedy. What the paper found is never an input, so a null result cannot be left out by it.
 */
export function aboutHomeopathy(title: string, journal: string, terms: string[] = [], abstract = ""): boolean {
  if (NAMED.test(fold(`${title} | ${journal}`)) || PRACTICE.test(fold(title))) return true;
  return NAMED.test(fold(terms.join(" | "))) && (!abstract || NAMED.test(fold(abstract)) || REMEDY.test(fold(title)));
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
