import { rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseAffiliation } from "../src/lib/affiliations";
import { REMEDY_COMPANIES } from "../src/lib/remedy-companies";
import { normalizeRecord, parseAbstract, type EpmcRecord } from "../src/lib/ingest/europepmc";
import { applyOa, readJats } from "../src/lib/ingest/pmc-oa";
import { parsePubmed } from "../src/lib/ingest/pubmed";
import { canShowFigure, canShowPdf, normalizeLicense } from "../src/lib/license";
import { canSummarize, canUseFullText, checkSummary, countsPeople, peopleOnly } from "../src/lib/summary";
import CHECKED from "../src/lib/study-types.json";
import { aboutHomeopathy, classifyStudy, classifyTopics, recheckStudy, STUDY_TYPES } from "../src/lib/taxonomy";
import { journalName, plain, sentenceCase } from "../src/lib/text";
import { canUseFigure, cardFigure, figuresOf } from "../src/lib/figures";
import { passages } from "../src/lib/quotes";
import { onlyFunding, onlyInterests } from "../src/lib/statements";
import { readPapers } from "../src/lib/store";
import { fixturePapers } from "./fixtures/papers";

// All records here are invented for the tests. None of them is a real paper.
const record: EpmcRecord = {
  id: "1", source: "MED", pmid: "1", pmcid: "PMC1", doi: "10.1000/ABC",
  title: "Homeopathic <i>Testum</i> for hay fever: a randomised trial.",
  abstractText: "<h4>Background</h4>Why &amp; how.<h4>Results</h4>No difference (p &lt; 0.05, n > 30).",
  authorList: { author: [
    { firstName: "Ana", lastName: "Exemplo", authorId: { type: "ORCID", value: "0000-0000-0000-0001" }, authorAffiliationDetailsList: { authorAffiliation: [{ affiliation: "Department of Tests, Example University, Berlin, Germany. ana@example.org" }] } },
    { firstName: "Bo", lastName: "Sample", authorAffiliationDetailsList: { authorAffiliation: [{ affiliation: "Example University, Berlin, Germany" }] } },
    { collectiveName: "Test Group" },
  ] },
  journalInfo: { journal: { title: "Test Journal" } }, firstPublicationDate: "2024-02-03",
  pubTypeList: { pubType: ["Randomized Controlled Trial"] }, citedByCount: 3, isOpenAccess: "Y",
};

describe("text", () => {
  it("removes tags but keeps comparisons", () => {
    expect(plain("a <b>bold</b> p < 0.05 and n > 30")).toBe("a bold p < 0.05 and n > 30");
    expect(plain("p&lt;0.05 for A, &lt;i&gt;B&lt;/i&gt;")).toBe("p<0.05 for A, B");
  });
  it("never yields a script tag from escaped markup", () => {
    expect(plain("&lt;script src=x&gt;hi&lt;/script&gt;")).toBe("hi");
  });
});

describe("Europe PMC", () => {
  it("normalises a record", () => {
    const p = normalizeRecord(record)!;
    expect(p).toMatchObject({ id: "1", doi: "10.1000/abc", title: "Homeopathic Testum for hay fever: a randomised trial", studyType: "rct", citedBy: 3, summary: null, figure: null });
    expect(p.abstract).toEqual([{ label: "Background", text: "Why & how." }, { label: "Results", text: "No difference (p < 0.05, n > 30)." }]);
    expect(p.institutions).toEqual([{ id: "example-university", name: "Example University", country: "Germany" }]);
    expect(p.authors.map((a) => [a.id, a.institutionIds.length])).toEqual([["0000-0000-0000-0001", 1], ["bo-sample", 1], ["test-group", 0]]);
  });
  it("marks retractions and drops records without a date", () => {
    expect(normalizeRecord({ ...record, pubTypeList: { pubType: ["Retracted Publication"] } })!.isRetracted).toBe(true);
    expect(normalizeRecord({ ...record, firstPublicationDate: undefined })).toBeNull();
  });
  it("handles a missing abstract", () => expect(parseAbstract(undefined)).toEqual([]));
});

describe("PubMed", () => {
  it("maps efetch XML, keeping inline markup in order", () => {
    const [p] = parsePubmed(`<?xml version="1.0"?><PubmedArticleSet><PubmedArticle><MedlineCitation><PMID Version="1">77</PMID><Article>
      <Journal><JournalIssue><Volume>5</Volume><PubDate><Year>2025</Year><Month>Mar</Month></PubDate></JournalIssue><Title>Test Journal</Title></Journal>
      <ArticleTitle>Effect of <i>Testum</i> &amp; water: a case report.</ArticleTitle>
      <Abstract><AbstractText Label="AIM">To <b>test</b> it.</AbstractText><AbstractText Label="RESULT">p &lt; 0.05</AbstractText></Abstract>
      <AuthorList><Author><LastName>Sample</LastName><ForeName>Bo</ForeName><AffiliationInfo><Affiliation>Example Hospital, Delhi, India.</Affiliation></AffiliationInfo></Author></AuthorList>
      <PublicationTypeList><PublicationType UI="x">Case Reports</PublicationType></PublicationTypeList></Article><CoiStatement>Bo sells tests.</CoiStatement></MedlineCitation>
      <PubmedData><ArticleIdList><ArticleId IdType="doi">10.1/x</ArticleId><ArticleId IdType="pmc">PMC77</ArticleId></ArticleIdList></PubmedData></PubmedArticle></PubmedArticleSet>`);
    expect(p).toMatchObject({ id: "77", pmcid: "PMC77", doi: "10.1/x", title: "Effect of Testum & water: a case report", publishedAt: "2025-03-01", studyType: "case-report", conflicts: "Bo sells tests." });
    expect(p.abstract).toEqual([{ label: "AIM", text: "To test it." }, { label: "RESULT", text: "p < 0.05" }]);
    expect(p.institutions[0]).toMatchObject({ name: "Example Hospital", country: "India" });
  });
  it.each<[string, { type?: string; id?: string; source?: string; reference?: string }[], string | null]>([
    ["at the journal, by the notice's own DOI", [{ type: "Comment in", id: "8", source: "MED" }, { type: "Retraction in", id: "9", source: "MED", reference: "Test J. 2025 Dec 1;5(1):4. doi: 10.1000/Notice-9." }], "https://doi.org/10.1000/notice-9"],
    ["on PubMed when no DOI is given", [{ type: "Retraction in", id: "9", source: "MED", reference: "Test J. 2025;5:4" }], "https://pubmed.ncbi.nlm.nih.gov/9/"],
    ["on PubMed when the DOI is the paper's own", [{ type: "Retraction in", id: "9", reference: "Test J. doi: 10.1000/abc" }], "https://pubmed.ncbi.nlm.nih.gov/9/"],
    ["nowhere when the notice took the paper's place", [{ type: "Retraction in", id: "1", source: "MED", reference: "doi: 10.1000/abc" }], null],
    ["nowhere for a notice about another paper", [{ type: "Retraction of", id: "9", source: "MED" }, { type: "Expression of concern in", id: "9", source: "MED" }, { type: "Partial retraction in", id: "9", source: "MED" }], null],
    ["nowhere when the entry names no record", [{ type: "Retraction in", reference: "Test J. 2025" }], null],
  ])("finds a retraction notice %s", (_, commentCorrection, url) => {
    const p = normalizeRecord({ ...record, commentCorrectionList: { commentCorrection } })!;
    expect(p.retractionNotice?.url ?? null).toBe(url);
    expect(p.isRetracted).toBe(!!url);
  });
  it("reads the same from PubMed", () => {
    const xml = (type: string) => `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>77</PMID><Article><Journal><JournalIssue><PubDate><Year>2025</Year></PubDate></JournalIssue><Title>Test Journal</Title></Journal><ArticleTitle>Testum</ArticleTitle></Article>
      <CommentsCorrectionsList><CommentsCorrections RefType="Cites"><RefSource>Other J. 2001</RefSource><PMID Version="1">5</PMID></CommentsCorrections><CommentsCorrections RefType="${type}"><RefSource>Test J. 2026 Jan;6:1</RefSource><PMID Version="1">88</PMID></CommentsCorrections></CommentsCorrectionsList></MedlineCitation></PubmedArticle></PubmedArticleSet>`;
    expect(parsePubmed(xml("RetractionIn"))[0]).toMatchObject({ isRetracted: true, retractionNotice: { url: "https://pubmed.ncbi.nlm.nih.gov/88/", reference: "Test J. 2026 Jan;6:1" } });
    expect(parsePubmed(xml("RetractionOf"))[0]).toMatchObject({ isRetracted: false, retractionNotice: null });
  });
});

describe("affiliations", () => {
  it.each([
    ["Department of Repertory, National Institute of Homoeopathy, Salt Lake, Kolkata, West Bengal, India.", "National Institute of Homoeopathy", "India"],
    ["1 Central Council for Research in Homoeopathy, Ministry of AYUSH, New Delhi, India", "Central Council for Research in Homoeopathy", "India"],
    ["School of Medicine, Indiana University, Bloomington, IN, USA", "Indiana University", "United States"],
    ["Institute of Complementary Medicine, University of Bern, Bern, Switzerland", "University of Bern", "Switzerland"],
  ])("%s", (raw, name, country) => expect(parseAffiliation(raw)).toMatchObject({ name, country }));
  it("leaves out what it cannot recognise", () => expect(parseAffiliation("Private practice, 12 High Street, Leeds, UK")).toBeNull());
  // These name no university, hospital or "GmbH", and were dropped. So a paper by people at a maker of remedies did not say so.
  it.each([
    ["Laboratoires Boiron, Messimy, France", "boiron", "France"], ["Boiron, 20 Rue de la Liberation, 69110 Sainte Foy-lès-Lyon, France", "boiron", "France"],
    ["SIGO Homeopathy, Campo Grande, Mato Grosso do Sul, Brazil.", "sigo-homeopatia", "Brazil"], ["Department of Research, Biosimilia Private Limited, Mumbai, India", "biosimilia", "India"],
    ["DHU-Arzneimittel, Karlsruhe, Germany", "deutsche-homoopathie-union", "Germany"], ["Deutsche Homöopathie-Union, Karlsruhe, Germany", "deutsche-homoopathie-union", "Germany"], ["Dr. Willmar Schwabe, Karlsruhe, Germany", "willmar-schwabe-gmbh", "Germany"],
    ["Heel GmbH, Baden-Baden, Germany", "biologische-heilmittel-heel-gmbh", "Germany"], ["Hevert-Arzneimittel, Nussbaum, Germany", "hevert-arzneimittel-gmbh", "Germany"], ["Weleda AG, Arlesheim, Switzerland", "weleda", "Switzerland"],
  ])("knows a maker of remedies by its name alone: %s", (raw, id, country) => {
    expect(parseAffiliation(raw)).toMatchObject({ id, country });
    expect(REMEDY_COMPANIES).toHaveProperty(id);
  });
  it.each([["Heel Pain Centre, Leeds, UK", "Heel Pain Centre"], ["Boiron Chair, Example University, Lyon, France", "Example University"], ["Boiron Foundation, Lyon, France", "Boiron Foundation"], ["World Health Organization (WHO), Geneva, Switzerland", "World Health Organization (WHO)"], ["Karl und Veronica Carstens-Stiftung, Essen, Germany", "Karl und Veronica Carstens-Stiftung"]])("takes no other place for a company: %s", (raw, name) => {
    const place = parseAffiliation(raw)!;
    expect(place.name).toBe(name);
    expect(REMEDY_COMPANIES).not.toHaveProperty(place.id);
  });
});

describe("classification", () => {
  it("study types", () => {
    expect(classifyStudy(["Journal Article"], "Homeopathy for warts: study protocol for a randomised trial", "")).toBe("protocol");
    expect(classifyStudy(["Systematic Review", "Randomized Controlled Trial"], "x", "")).toBe("systematic-review");
    expect(classifyStudy([], "Homeopathy for hemorrhoids: protocol for a systematic review", "")).toBe("protocol");
    expect(classifyStudy([], "Medicines and nanoparticles: a critical narrative review", "")).toBe("review");
    expect(classifyStudy(["Letter"], "On a randomised trial", "")).toBe("commentary");
    expect(classifyStudy([], "Something", "Patients were randomly assigned to two groups.")).toBe("rct");
    expect(classifyStudy([], "Something", "Nothing said.")).toBe("other");
  });
  it.each([
    [["Journal Article"], "Management of X: A Prospective, Non-Randomized, Single-Group Interventional Study", "", "clinical-trial"],
    [["Randomized Controlled Trial"], "A nonrandomised controlled trial of X", "", "clinical-trial"],
    [[], "A non\u2010randomised, open-label comparison of X", "", "clinical-trial"],
    [[], "X in practice", "Patients were not randomized. Groups were non-randomly assigned.", "other"],
    [[], "Primary care for sleep: A Non-Interventional Cohort Study", "", "observational"],
    [[], "What randomised controlled trials of homeopathy leave out", "", "other"],
    [[], "X for warts: a randomised, double-blind trial", "", "rct"],
    [[], "Effect of X", "Wistar rats were randomly allocated to four groups.", "laboratory"],
  ])("never calls a study randomised when it is not: %j %s", (types, title, abstract, want) => expect(classifyStudy(types as string[], title, abstract)).toBe(want));
  it.each<[string, string[], string, string, string[], string]>([
    // Animals, from the wording of real papers.
    ["feed study", [], "Supplementation of a Homeopathic Complex in the Diet of Nursery Piglets", "105 piglets were divided into five treatment groups.", [], "laboratory"],
    ["animal trial that says randomised", ["Randomized Controlled Trial"], "Homeopathy for neonatal calf diarrhoea: a randomised double-blind trial", "Forty-four calves with diarrhoea were treated.", [], "laboratory"],
    ["species only in the abstract", [], "A randomised study of X in acute inflammation", "Male rats were randomly divided. The rats were given X. Treated rats had less swelling. Inflammation affects 5 million people.", [], "laboratory"],
    ["index type", ["Randomized Controlled Trial, Veterinary"], "X for mastitis", "", [], "laboratory"],
    ["index headings", ["Randomized Controlled Trial"], "X for mastitis", "", ["Animals", "Female", "Mastitis"], "laboratory"],
    ["nothing in the title", [], "Effect of X on wound healing", "Forty rabbits were randomly allocated to X or placebo.", [], "laboratory"],
    // People, with animals somewhere in the text.
    ["short abstract, mostly background", [], "X for low back pain: a randomised trial", "Mice were treated successfully with X, and 40 Wistar rats showed less swelling. Back pain is common.", [], "rct"],
    ["animals in the background", [], "X after knee surgery: a randomised trial", "In earlier work mice were treated with X, and 40 rats recovered faster. We studied 60 patients. Patients were randomised to X or placebo.", [], "rct"],
    ["the same, with only the abstract to go on", [], "X after knee surgery", "X reduced swelling in mice and in Wistar rats. Sixty patients were randomly assigned to X or placebo. Patients and assessors were blinded.", [], "rct"],
    ["one mention each way", ["Randomized Controlled Trial"], "X after knee surgery", "In earlier studies mice were treated with X. We studied 60 patients.", [], "rct"],
    ["people in the title", ["Clinical Trial"], "Homeopathic treatment of children with cat allergy", "Cats were given to no one. 12 cats lived with 30 children.", [], "clinical-trial"],
    ["an animal in the name of a disease", ["Randomized Controlled Trial"], "Oscillococcinum for swine flu", "", [], "rct"],
    ["index headings name both", ["Randomized Controlled Trial"], "X for wounds", "Patients were treated with X.", ["Animals", "Humans"], "rct"],
    ["abbreviated in the title", [], "Exercise-induced muscle damage in healthy subjects: a double-blind RCT", "", [], "rct"],
    // Neither is a trial, whatever the species.
    // One animal is still an animal: a case report here means a person.
    ["case report of an animal", ["Case Reports"], "Homeopathic treatment of a dog with warts", "", ["Animals"], "laboratory"],
    ["case series of animals", [], "Homeopathic treatment of foot sores in penguins", "This case series included five captive penguins. The penguins were treated with X.", [], "laboratory"],
    ["reptile", ["Case Reports"], "Action of X on ovaries in the snake Python regius - two case reports", "", [], "laboratory"],
    ["person bitten by an animal", ["Case Reports"], "Homeopathic treatment after a snake bite: a case report", "A 40-year-old man was treated.", [], "case-report"],
    ["case study with no patient", [], "The spread of homeopathy: a case study of links between two cities", "Archives show that homeopaths travelled between them.", [], "other"],
    ["case study of a patient", [], "Eczema treated with X: a case study", "A 6-year-old girl was treated for 3 months.", [], "case-report"],
    ["paper on what others wrote", ["Case Reports"], "A clinical history of X: pathogenetic trials and case reports", "", [], "other"],
    ["methods discussion", [], "Learning from practice: reducing noise", "This paper elaborates on noise. Measures include the use of questionnaires.", [], "other"],
    ["random groups under an observational title", [], "X in lung disease: an observational, prospective study", "Patients (n=106) were randomized into two groups.", [], "rct"],
    ["Delphi study", [], "A Delphi study on the management of infertility by homeopaths", "Twelve homeopaths took part.", [], "observational"],
    ["farmer survey", [], "Farmers' use of homeopathy on dairy cattle farms: a survey", "36 farmers replied about 4000 cows.", [], "observational"],
    ["review of animal trials", [], "Efficacy of homeopathy in livestock", "A literature review has been conducted. It found 34 trials in cattle and 12 trials in pigs.", [], "review"],
    ["opinion", [], "Homeopathy for livestock: a dead horse", "", ["Animals"], "other"],
    ["protocol", [], "X for mastitis in cows: a study protocol", "60 cows were randomised.", [], "protocol"],
    ["reply", [], "Reply to Exemplo et al. Comment on: A Systematic Review of Veterinary Medicine", "", [], "commentary"],
  ])("tells animal studies from trials in people: %s", (_, types, title, abstract, terms, want) => expect(classifyStudy(types, title, abstract, terms)).toBe(want));
  it("corrects the label in catalogue files written before that rule", () => {
    const seed = readPapers("data/papers.ndjson");
    expect(seed.filter((p) => p.studyType === "rct" && /non-?randomi/i.test(p.title))).toEqual([]);
  });
  it.each([
    [true, "Homoeopathic treatment of X", "Lancet", []], [true, "Traitement homéopathique de X", "J", []], [true, "Homöopathie bei X", "J", []], [true, "Trattamento omeopatico di X", "J", []],
    [true, "Autoclavation of Aqueous Stannum metallicum 30x", "Pharmaceutics", []], [true, "Arnica montana 30 CH after surgery", "J", []], [true, "Preparation of a New Psorinum Nosode", "J", []],
    [true, "Rubrics compared", "Homeopathy : the journal of the Faculty of Homeopathy", []], [true, "Arnica for bruising", "J", ["Homeopathy", "Contusions"]], [true, "Arnica for bruising", "J", ["homoeopathic medicine"]],
    [false, "Punarnavadi Mandura in anaemia: a randomised trial", "J Ayurveda", ["Medicine, Ayurvedic"]], [false, "Trends in alternative medicine use", "JAMA", ["Complementary Therapies"]], [false, "Storage at 4 C and pH 7", "J", []],
    [false, "The 5C scale of vaccine hesitancy", "Vaccine", []], [false, "A repertory grid study of trust in medicine", "J", []], [false, "Inhibitors of the 3C protease", "J", []],
  ])("about homeopathy is %s: %s", (want, title, journal, terms) => expect(aboutHomeopathy(title, journal, terms)).toBe(want));
  it("uses the abstract for topics only when the title and terms say nothing", () => {
    expect(classifyTopics("Homeopathy in asthma", ["Homeopathy"], "eczema")).toEqual(["respiratory-allergy"]);
    expect(classifyTopics("A study", ["Homeopathy"], "eczema")).toEqual(["skin"]);
  });
});

describe("licences", () => {
  it("normalises", () => {
    expect(normalizeLicense("cc by-nc-nd")).toBe("CC BY-NC-ND");
    expect(normalizeLicense("https://creativecommons.org/licenses/by/4.0/")).toBe("CC BY");
    expect(normalizeLicense("TDM")).toBeNull();
    for (const zero of ["CC0", "cc-0", "CC Zero", "https://creativecommons.org/publicdomain/zero/1.0/"]) expect(normalizeLicense(zero), zero).toBe("CC0");
    // The mark says that someone believes no copyright is left. It gives nobody a right.
    for (const not of ["https://creativecommons.org/publicdomain/mark/1.0/", "Public domain", "public-domain", "acc01"]) expect(normalizeLicense(not), not).toBeNull();
    // Many papers under CC BY add that CC0 is for their data.
    expect(normalizeLicense("http://creativecommons.org/licenses/by/4.0/ The waiver http://creativecommons.org/publicdomain/zero/1.0/ applies to the data")).toBe("CC BY");
  });
  it("never shows NonCommercial or unlicensed material", () => {
    for (const l of ["CC BY-NC", "CC BY-NC-SA", "CC BY-NC-ND", null]) { expect(canShowFigure(l)).toBe(false); expect(canShowPdf(l)).toBe(false); }
    expect(canShowFigure("CC BY-ND")).toBe(false);
    expect(canShowPdf("CC BY-ND")).toBe(true);
  });
});

describe("open access", () => {
  const xml = (caption: string) => `<article><body><sec><title>Results</title><p>We found <italic>no</italic> effect.</p><fig><caption><p>${caption}</p></caption><graphic xlink:href="f1"/></fig></sec></body></article>`;
  const meta = { pmcid: "PMC1", version: 1, license_code: "CC BY", pdf_url: "s3://pmc-oa-opendata/PMC1.1/a.pdf?md5=1", media_urls: ["s3://pmc-oa-opendata/PMC1.1/f1.jpg?md5=2"] };
  const paper = normalizeRecord(record)!;
  it("reads body text in order and attaches a credited figure", () => {
    const j = readJats(xml("Flow of participants"));
    expect(j.body).toContain("We found no effect.");
    const p = applyOa(paper, meta, j);
    expect(p.figure).toEqual({ url: "https://pmc-oa-opendata.s3.amazonaws.com/PMC1.1/f1.jpg", caption: "Flow of participants", license: "CC BY", attribution: "Ana Exemplo et al., Test Journal, 2024" });
    expect(readJats(`<article><front><funding-group><funding-statement>Paid by <i>X</i>.</funding-statement></funding-group></front><back><fn-group><fn fn-type="COI-statement"><p>None declared.</p></fn></fn-group></back></article>`)).toMatchObject({ funding: "Paid by X.", conflicts: "None declared." });
    expect(p.pdfUrl).toBe("https://pmc-oa-opendata.s3.amazonaws.com/PMC1.1/a.pdf");
  });
  it("skips third-party figures, patient photographs and NC licences", () => {
    const shown = (x: string, p = paper) => applyOa(p, meta, readJats(x)).figure;
    expect(shown(xml("Flow diagram"))).not.toBeNull();
    for (const c of ["Reproduced with permission from Smith", "Photograph of the lesion before treatment", "Dr A. Sample Source: Wikimedia Commons", "Distribution of laws. This map comes from the Example Institute", "Mean area of the necrotic wound", "", "The remedy kit"]) expect(shown(xml(c)), c).toBeNull();
    expect(shown(xml("Flow diagram"), { ...paper, studyType: "case-report" })).toBeNull();
    expect(shown(xml("Flow diagram"), { ...paper, title: "Two cases of invented disease" })).toBeNull();
    expect(shown(xml("Flow diagram"), { ...paper, isRetracted: true })).toBeNull();
    // Marked in the file as someone else's: a credit line, a licence of its own, or a cited source.
    const fig = (inside: string, caption = "Flow diagram") => `<article><body><fig><caption><p>${caption}</p></caption><graphic xlink:href="f1"/>${inside}</fig></body></article>`;
    expect(shown(fig("<attrib>Example Agency</attrib>"))).toBeNull();
    expect(shown(fig("<permissions><copyright-holder>Example Press</copyright-holder></permissions>"))).toBeNull();
    expect(shown(fig('<permissions><license xlink:href="https://creativecommons.org/licenses/by-nc/4.0/"/></permissions>'))).toBeNull();
    expect(shown(fig('<permissions><license xlink:href="https://creativecommons.org/licenses/by-sa/4.0/"/></permissions>'))?.license).toBe("CC BY-SA");
    expect(shown(fig("", 'Prevalence graph <xref ref-type="bibr" rid="b1">[1]</xref>'))).toBeNull();
    // A figure that cannot be used does not stop a later one.
    expect(shown(`<article><body><fig><caption><p>Photograph of a rash</p></caption><graphic xlink:href="f0"/></fig><fig><caption><p>CONSORT flow diagram</p></caption><graphic xlink:href="f1"/></fig></body></article>`)?.caption).toBe("CONSORT flow diagram");
    const nc = applyOa(paper, { ...meta, license_code: "CC BY-NC" }, readJats(xml("Flow")));
    expect([nc.figure, nc.pdfUrl]).toEqual([null, null]);
  });
});

describe("several figures", () => {
  const fig = (n: number, caption: string, label = `<label>Fig. ${n}.</label>`) => `<fig>${label}<caption><p>${caption}</p></caption><graphic xlink:href="f${n}"/></fig>`;
  const meta = { pmcid: "PMC1", version: 1, license_code: "CC BY", pdf_url: null, media_urls: [1, 2, 3, 4].map((n) => `s3://pmc-oa-opendata/PMC1.1/f${n}.jpg?md5=2`) };
  const paper = normalizeRecord(record)!, three = readJats(`<article><body>${fig(1, "Flow diagram")}${fig(2, "Photograph of a rash")}${fig(3, "Forest plot of the trials")}${fig(4, "Bar chart of scores", "")}</body></article>`);
  it("are all kept that may be shown, with the numbers they have in the paper", () => {
    const p = applyOa(paper, meta, three);
    expect(figuresOf(p).map((f) => [f.label, f.caption])).toEqual([["Fig. 1", "Flow diagram"], ["Fig. 3", "Forest plot of the trials"], [undefined, "Bar chart of scores"]]);
    expect(passages(p, "figure")).toEqual(["Flow diagram", "Forest plot of the trials", "Bar chart of scores"]);
    expect(cardFigure(p)?.caption).toBe("Forest plot of the trials");
  });
  it("leave a chart of how studies or people were chosen off the card, and nothing else", () => {
    const one = (caption: string) => cardFigure({ ...paper, figure: { url: "x", caption, license: "CC BY", attribution: "Invented" } });
    for (const c of ["CONSORT flow diagram. ITT, intention to treat.", "PRISMA 2020 flowchart", "Flow-chart of the study", "Literature review process.", "Selection process of the eligible papers", "Data selection", "Search strategy.", "Screening of studies", "Flow of participants"]) expect(one(c), c).toBeNull();
    for (const c of ["Forest plot of the selected trials", "Simplified selection of a homeopathic remedy", "Primary screening of 26 homeopathic medicines", "Blood flow after 10 minutes", "Workflow of the preparation", "Number of studies per year"]) expect(one(c), c).not.toBeNull();
  });
  it("are none on a retracted paper, a case report, or under a NonCommercial licence", () => {
    for (const p of [applyOa({ ...paper, isRetracted: true }, meta, three), applyOa({ ...paper, studyType: "case-report" }, meta, three), applyOa(paper, { ...meta, license_code: "CC BY-NC" }, three)]) expect([figuresOf(p), p.moreFigures]).toEqual([[], undefined]);
  });
  it("leave out scans of tumours, also when the caption names a chart", () => {
    expect(canUseFigure("Three-dimensional CT reconstruction and graph of metastatic burden", paper)).toBe(false);
  });
});

describe("conflict statements", () => {
  it("keep only the part about competing interests", () => {
    for (const [from, to] of [
      ["Declarations. Ethics approval and consent to participate: Approved by a board. Consent for publication: Not applicable. Competing interests: The authors declare none.", "The authors declare none."],
      ["Human subjects: Consent was obtained by all. Conflicts of interest: One author sells remedies. Other relationships: None.", "One author sells remedies. Other relationships: None."],
      ["The authors declare no conflict. Key messages: It works.", "The authors declare no conflict."],
      ["Conflict of Interest One author is paid by a maker.", "One author is paid by a maker."],
      ["Declaration of conflicting interestsThe authors declared none.", "The authors declared none."], ["Conflict of interestNone of us has any.", "None of us has any."],
      ["StatementThe authors declare none.", "The authors declare none."], ["Declaration of Interests: One author sells remedies.", "One author sells remedies."],
      ["Source of support: Nil Conflict of interest: One author sells remedies.", "One author sells remedies."], ["Statements by one author were paid for.", "Statements by one author were paid for."],
      ["Ethics approval: Granted. Consent to participate: Given.", null], ["", null], [null, null],
      ["All authors have read and approved the final manuscript.", null], ["All authors read and approved it. One author sells remedies.", "One author sells remedies."],
      ["The authors have read the policy on conflicts of interest and declare none.", "The authors have read the policy on conflicts of interest and declare none."],
      ["the authors declare none.", "The authors declare none."], ["maker of remedies paid one author.", "… maker of remedies paid one author."],
      ["The disclosure of this trial was funding: none.", "The disclosure of this trial was funding: none."],
    ] as const) expect(onlyInterests(from), String(from)).toBe(to);
    const said = `One author is paid. ${"More words here. ".repeat(100)}And by a maker of remedies.`;
    expect(onlyInterests(said)).toBe(said); // who paid is often at the end
    expect(onlyInterests(said.repeat(9))).toMatch(/\[Shortened\. The rest is at the source\.\]$/);
  });
  it("leave who paid without a heading, and nothing where the record breaks off", () => {
    for (const [from, to] of [
      ["Funding: The authors received none.", "The authors received none."], ["Funding Information This work was paid for by a maker.", "This work was paid for by a maker."], ["Funding None.", "None."], ["Sources of funding: None.", "None."],
      ["Funding for this study came from a maker.", "Funding for this study came from a maker."], ["Funding/Support:A maker paid.", "A maker paid."], ["funded by", null], ["This study was supported by", null], ["Supported by a maker.", "Supported by a maker."], ["Boiron", "Boiron"], [null, null], ["of Invented University; Error! Hyperlink reference not valid.", "Invented University"], ["the state paid.", "The state paid."],
    ] as const) expect(onlyFunding(from), String(from)).toBe(to);
  });
  it("are found under their own title in a block of declarations", () => {
    const back = (x: string) => readJats(`<article><back>${x}</back></article>`).conflicts;
    expect(back('<notes><title>Declarations</title><notes id="a"><title>Ethics approval</title><p>Approved.</p></notes><notes notes-type="COI-statement"><title>Competing interests</title><p>None.</p></notes></notes>')).toBe("None.");
    expect(back('<fn-group><fn fn-type="COI-statement"><p><bold>Human subjects:</bold> Consent was obtained.</p><p><bold>Conflicts of interest:</bold> One author sells remedies.</p></fn></fn-group>')).toBe("One author sells remedies.");
    expect(back('<sec sec-type="COI-statement"><title>Declarations</title><sec><title>Ethics approval</title><p>Approved.</p></sec><sec><title>Competing interests</title><p>None.</p></sec></sec>')).toBe("None.");
    // In the body, "Disclosure" can be a part of the paper itself.
    const body = (x: string) => readJats(`<article><body><sec><title>Results</title><p>${"Invented. ".repeat(20)}</p></sec>${x}</body></article>`).conflicts;
    expect(body("<sec><title>Disclosure</title><p>Disclosure theory sets out why patients tell their doctors.</p></sec>")).toBeNull();
    expect(body("<sec><title>Disclosure</title><p>The authors have no financial interests to disclose.</p></sec>")).toBe("The authors have no financial interests to disclose.");
    expect(body("<sec><title>Conflicts of interest</title><p>One author sells remedies.</p></sec>")).toBe("One author sells remedies.");
    expect(back("<sec><title>Disclosure</title><p>One author sells remedies.</p></sec>")).toBe("One author sells remedies.");
    expect(back('<sec sec-type="COI-statement"><sec><title>Key messages</title><p>It works.</p></sec></sec>')).toBeNull();
  });
});

describe("figures", () => {
  it("are charts and diagrams only", () => {
    const p = { studyType: "rct" as const, title: "A trial", isRetracted: false };
    for (const ok of ["PRISMA flow diagram.", "Severity of complaints (mean ± standard deviation).", "Forest plot showing odds ratio"]) expect(canUseFigure(ok, p), ok).toBe(true);
    for (const no of ["Pitting oedema in the lower right limb", "Percentage of necrotic tissue at biopsy", "Number of cells seen by microscopy", "Portrait of the author", "Page 1", "Map of the distribution of clinics"]) expect(canUseFigure(no, p), no).toBe(false);
  });
});

describe("summaries", () => {
  it("are not attempted from an excerpt or a stub", () => {
    const p = normalizeRecord(record)!;
    const long = { ...p, abstract: [{ label: null, text: "x".repeat(400) }] };
    expect(canSummarize(p)).toBe(false);
    expect(canSummarize(long)).toBe(true);
    expect(canSummarize({ ...long, abstractIsExcerpt: true })).toBe(false);
    expect(canSummarize({ ...long, isRetracted: true })).toBe(false);
  });
});

describe("participants", () => {
  it.each([
    ["105 piglets (54 castrated males, 51 females)", null],
    ["99 studies (85 controlled trials)", null],
    ["62 participants (23 Galphimia glauca)", 105],
    ["134 enrolled; 74 completed; blood samples from 20", 105],
    [null, 105],
  ])("%s", (sampleSize, expected) => {
    expect(peopleOnly({ participants: 105, sampleSize }).participants).toBe(expected);
  });
});

describe("institution names", () => {
  it.each([
    ["Dept. of Repertory, D. N. De Homoeopathic Medical College and Hospital, Kolkata, India.", "D. N. De Homoeopathic Medical College and Hospital"],
    ["D.N. De Homoeopathic Medical College & Hospital, Kolkata, India.", "D. N. De Homoeopathic Medical College and Hospital"],
    ["Department of Medicine. University of Exeter. UK", "University of Exeter"],
  ])("%s", (raw, name) => expect(parseAffiliation(raw)?.name).toBe(name));
});

describe("keyword matches", () => {
  const about = (abstract: string) => aboutHomeopathy("Herbal medicine use in one city", "A journal", ["Homeopathy"], abstract);
  it("need the abstract to name homeopathy too", () => {
    expect(about("People used herbs.")).toBe(false);
    expect(about("People used herbs and homeopathic remedies.")).toBe(true);
    expect(about("")).toBe(true);
    expect(aboutHomeopathy("Oscillococcinum for colds", "A journal", ["Homeopathy"], "A cohort.")).toBe(true);
  });
});

describe("study types from the text", () => {
  it.each([
    ["rct", "Homeopathy as Add-on to Institutional Management Protocol for Encephalitis: An Open-Label Randomized Placebo-Controlled Trial", ""],
    ["rct", "Testum for pain", "Background. This double-blind, randomised, placebo-controlled trial enrolled 40 patients."],
    ["other", "Testum for pain", "Randomised trials are needed to confirm these observations."],
    ["protocol", "Testum for pain", "A randomised, placebo-controlled, parallel-group trial will be conducted in 40 patients."],
    ["protocol", "Homeopathy for rhinitis: rationale, design and methods of the three-armed randomized trial", ""],
    ["observational", "Views of homeopaths", "Semi-structured interviews with 14 patients were analysed."],
    ["other", "Genus epidemicus and entanglement", "It goes beyond the one-to-one in-depth interview."],
    ["observational", "Use of complementary medicine", "Data came from the National Health Interview Survey."],
    ["case-report", "Homeopathic treatment of hypothyroidism: a series of 19 cases", ""],
    ["laboratory", "Solvatochromic dyes track a preparation", ""],
    ["other", "The nanostructure theory of dilution", ""],
    ["other", "The N-of-1 Clinical Trial: A Timely Research Opportunity", ""],
    ["observational", "Testum in tinea: a multicentric, open-label, prospective, observational study", ""],
    ["laboratory", "Testum on duckweed", "All experiments were randomised."],
    ["laboratory", "Effects of Testum on the growth of Lemna gibba L.: a randomised experiment", ""],
    ["laboratory", "Stability of Testum 30x", "A cress bioassay was used, and the bioassay was repeated."],
    ["rct", "Testum for pain", "It was a randomised controlled double-blind clinical trial of 20 patients."],
    ["rct", "Response to Testum Treatment for Depression in Women: A Randomized Trial", ""],
    ["other", "Testum for infections", "This protocol template will be used for later systematic reviews."],
  ])("%s: %s", (type, title, abstract) => expect(classifyStudy([], title, abstract)).toBe(type));

  it("a notice about a trial is not a trial, but a retracted trial still is", () => {
    for (const t of ["Retraction Note: Testum for pain, a randomised controlled trial", "Retraction of: Testum, a randomised trial", "Expression of Concern: Testum, a randomised trial", "Corrigendum to \"Testum, a randomised trial\"", "Response to \"Testum, a randomised trial\"", "Response to the Letter: Testum, a randomised trial", "Testum in practice. Comment on Exemplo et al. A randomised trial", "Peer Review of \"Testum: a randomised trial\"", "Rebuttal of the commentary on a randomised trial"]) {
      expect(classifyStudy(["Randomized Controlled Trial"], t, "")).toBe("commentary");
      expect(recheckStudy("rct", t, "")).toBe("commentary");
    }
    expect(recheckStudy("rct", "RETRACTED ARTICLE: Testum for pain, a randomised trial", "")).toBe("rct");
  });
  it("a trial the index calls a clinical trial is randomised when its abstract says so", () => {
    expect(classifyStudy(["Clinical Trial"], "Testum for pain", "Patients were randomly assigned to two groups.")).toBe("rct");
    expect(classifyStudy(["Clinical Trial"], "Testum for pain", "Patients were not randomised.")).toBe("clinical-trial");
    expect(classifyStudy(["Clinical Trial"], "Testum for pain: a non-randomised study", "Patients were randomly assigned to two groups.")).toBe("clinical-trial");
  });
  it("types settled by hand each quote their paper, and stop counting when the paper no longer says so", () => {
    const papers = new Map(readPapers("data/papers.ndjson").map((p) => [p.id, p])), list = Object.entries(CHECKED);
    expect(list.length).toBeGreaterThan(100);
    for (const [id, e] of list) { expect(Object.keys(STUDY_TYPES)).toContain(e.type); expect(papers.get(id)?.studyType, id).toBe(e.type); }
    expect(papers.get("41626199")!.studyType).toBe("observational"); // interviews held inside a randomised trial
    const file = join(tmpdir(), `hx-types-${process.pid}.ndjson`), p = papers.get("34140910")!;
    writeFileSync(file, [p, { ...p, doi: null, abstract: [{ label: null, text: "Rewritten." }] }].map((x) => JSON.stringify({ ...x, studyType: "rct" })).join("\n"));
    expect(readPapers(file).map((x) => x.studyType)).toEqual(["other", "rct"]);
    rmSync(file);
  });
  it("a stored label is changed only where the text contradicts it", () => {
    expect(recheckStudy("rct", "Testum for pain", "")).toBe("rct");
    expect(recheckStudy("review", "Testum on mice", "")).toBe("review");
    expect(recheckStudy("other", "Testum on mice", "")).toBe("laboratory");
    expect(recheckStudy("rct", "Testum in piglets", "")).toBe("laboratory");
    // By the index a trial, by its title observational, and by its methods randomised after all.
    expect(recheckStudy("clinical-trial", "Testum in the clinic: an observational study", "Patients were seen twice.")).toBe("observational");
    expect(recheckStudy("clinical-trial", "Testum in the clinic: an observational study", "Patients were randomized into two groups.")).toBe("rct");
  });
  it("a cohort study is one, even when it calls itself open-label or an index files it as a trial", () => {
    const title = "Testum in the prevention of fever: a prospective, open-label, community-based, parallel cohort study";
    expect([classifyStudy([], title, ""), classifyStudy(["Clinical Trial"], title, ""), recheckStudy("clinical-trial", title, "")]).toEqual(["observational", "observational", "observational"]);
    expect(classifyStudy([], "Testum for pain: a randomised trial within a cohort study", "")).toBe("rct");
    expect(classifyStudy([], "Testum for pain: an open-label study", "")).toBe("clinical-trial");
  });
  it("chemists and surgeons use the word for something else", () => {
    expect(aboutHomeopathy("Towards \"homeopathic\" palladium-catalysed coupling", "Chem")).toBe(false);
    expect(aboutHomeopathy("Homeopathic traction reduction of fractures", "Injury")).toBe(false);
    expect(aboutHomeopathy("Homeopathic Arnica after fractures", "Injury")).toBe(true);
  });
});

describe("summary rules", () => {
  const good = {
    tldr: "Randomised trial of 60 adults; the authors report lower pain scores than placebo.", studyDesign: "Randomised trial", sampleSize: "60 adults", participants: 60,
    blinding: "Double-blind", control: "Placebo", primaryOutcome: "Pain score", question: "Q", methods: "M", findings: "F", limitations: ["Small sample."], reportedResult: "favours-homeopathy",
  };
  it("accepts a good reply", () => expect(checkSummary(good)).toMatchObject(good));
  it("an empty answer is not talk about our copy", () => expect(checkSummary({ ...good, question: "" }).question).toBe(""));
  it("turns written-out blanks into real ones, and keeps real text", () => {
    expect(checkSummary({ ...good, primaryOutcome: "Null", blinding: "Not stated", control: "None stated." })).toMatchObject({ primaryOutcome: null, blinding: null, control: null });
    expect(checkSummary({ ...good, primaryOutcome: "Not stated; sleep scores were measured" }).primaryOutcome).toBe("Not stated; sleep scores were measured");
  });
  it.each([
    ["a result in the site's own voice", { tldr: "Trial of 60 adults; homeopathic medicines beat placebo." }],
    ["a one-liner that would be cut off", { tldr: `The authors report ${"many ".repeat(50)}things.` }],
    ["no limitations", { limitations: [] }],
    ["a difference from placebo called a placebo effect", { tldr: "Meta-analysis; the authors report a placebo effect of g = 0.18." }],
    ["the word null in front of text", { primaryOutcome: "Null. The source does not name a primary outcome, which was looked for in the whole of the text." }],
  ])("refuses %s", (_, change) => expect(() => checkSummary({ ...good, ...change })).toThrow());
  it("refuses talk about our copy of the paper in any field, and names all of it", () => {
    expect(() => checkSummary({ ...good, sampleSize: "60 adults; group sizes not stated in the text provided", limitations: ["Small sample.", "The source text refers to a table that is not included."] })).toThrow(/"the text provided", "source text"/);
    for (const words of ["The supplied text omits the results table.", "The source does not say who paid for the study.", "Doses are not stated in the source.", "The text given does not state funding."]) expect(() => checkSummary({ ...good, limitations: [words] })).toThrow("the text you were given");
  });
  it.each(["The abstract does not state how patients were allocated.", "The abstract gives 86 patients, while the full text says 84.", "The authors did not look for the source of infection.", "Most data come from the source trial, which was open label.", "Parents recalled little of the text given to them.", "Only 12 of 30 articles had their full text available."])("accepts: %s", (words) => {
    expect(checkSummary({ ...good, limitations: [words] }).limitations).toEqual([words]);
  });
  it("reviews, laboratory work and study plans show no number of people, and trials that fell short of their plan do", () => {
    const s = { ...fixturePapers.find((p) => p.summary)!.summary!, participants: 100 }, n = (type: Parameters<typeof countsPeople>[1], sampleSize: string) => countsPeople({ ...s, sampleSize }, type).participants;
    expect([n("systematic-review", "100 participants in 3 trials"), n("laboratory", "100 people gave blood"), n("protocol", "100 planned participants")]).toEqual([null, null, null]);
    expect([n("rct", "100 enrolled (140 planned)"), n("other", "100 participants")]).toEqual([100, 100]);
    expect([n("other", "100 people from an earlier trial; the model simulates a hypothetical population"), n("other", "100 pharmacists, each visited by simulated patients")]).toEqual([null, 100]);
  });
  it("uses full text only under a licence that allows it", () => {
    const paper = normalizeRecord(record)!;
    expect(["CC BY", "CC0", "CC BY-SA", "CC BY-NC", "CC BY-ND", null].filter((license) => canUseFullText({ ...paper, license }))).toEqual(["CC BY", "CC0", "CC BY-SA"]);
  });
});

describe("names as printed", () => {
  it("sets a title printed in capitals in sentence case, and leaves every other title alone", () => {
    expect(sentenceCase("USE OF TESTUM IN THE RUSSIAN FEDERATION AND UKRAINE: COVID-19 AND DNA")).toBe("Use of testum in the Russian Federation and Ukraine: COVID-19 and DNA");
    for (const t of ["AYUSH for COVID-19: Science or Superstition?", "HIV AND AIDS", "PITCH"]) expect(sentenceCase(t)).toBe(t);
  });
  it("repairs journal names", () => {
    expect(journalName("La Revue D'Home´opathie")).toBe("La Revue D'Homéopathie");
    expect(journalName("Homeopathy : the journal")).toBe("Homeopathy: the journal");
  });
});
