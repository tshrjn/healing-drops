import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseAffiliation } from "../src/lib/affiliations";
import NAMES from "../src/lib/institution-names.json";
import COUNTRIES from "../src/lib/institution-countries.json";
import PAIRS from "../src/lib/institution-pairs.json";
import { institution, institutionsIn, joinInstitutions } from "../src/lib/institutions";
import { renamedPlaces } from "../src/lib/people";
import { MAKERS, REMEDY_COMPANIES, remedyMakers } from "../src/lib/remedy-companies";
import { readPapers } from "../src/lib/store";
import { fixturePapers } from "./fixtures/papers";

const id = (name: string) => institution(name, null)?.id;
const paper = (n: number, ...places: [string, string | null][]) => {
  const institutions = places.map(([name, country], i) => ({ id: `raw-${i}`, name, country }));
  return { ...fixturePapers[0], id: `${n}`, institutions, authors: [{ id: "a", name: "A Sample", orcid: null, institutionIds: institutions.map((i) => i.id) }] };
};

describe("one institution, one page", () => {
  it.each([
    ["University of Witten/Herdecke", "Universität Witten/Herdecke", "Witten/Herdecke University", "University Witten/Herdecke"],
    ["Regional Research Institute for Homoeopathy, Puri", "Regional Research Institute (Homeopathy) Puri", "Regional Research Institute (H) Puri"],
    ["D.P. Rastogi Central Research Institute (Homoeopathy)", "DP Rastogi Central Research Institute for Homeopathy"],
    ["Universidade Federal de São Carlos", "Federal University of Sao Carlos", "Federal University of São Carlos-UFSCAR"],
    ["Universidade Paulista", "University Paulista-UNIP", "Paulista University (UNIP)"],
    ["Università di Verona", "Università degli studi di Verona", "University of Verona"],
    ["All India Institute of Medical Sciences, New Delhi", "All India Institute of Medical Sciences (AIIMS) Delhi"],
    ["Yale University", "Yale University School of Medicine"],
    ["Southwestern University", "History Department/Southwestern University"],
    ["National Institute of Homoeopathy", "and National Institute of Homeopathy"],
    ["Center for Homeopathy Research", "Centre of Homeopathy Research"],
    ["Royal London Hospital for Integrated Medicine", "Royal London Homoeopathic Hospital", "Royal London Homeopathic Hospital"], // renamed in 2010
    ["Central Council for Research in Homoeopathy", "Under Central Council for Research in Homeopathy"],
    ["University of Genoa", "Università degli Studi di Genova"],
  ])("%s", (...names) => expect(new Set(names.map(id)).size).toBe(1));

  it("keeps different places apart", () => {
    for (const [a, b] of [
      ["York University", "University of York"], ["University of Washington", "Washington University"], ["University of Bern", "Bern University Hospital"],
      ["University College London", "University of London"], ["Indian Institute of Technology, Dhanbad", "Indian Institute of Technology (Indian School of Mines)"],
      ["Institute for Applied Epistemology and Medical Methodology at the University of Witten/Herdecke", "University of Witten/Herdecke"],
      ["Regional Research Institute for Homoeopathy, Jaipur", "Central Research Institute for Homoeopathy, Jaipur"],
      ["Regional Research Institute for Homoeopathy, Puri", "Regional Research Institute for Homoeopathy, Guwahati"],
      ["All India Institute of Medical Sciences, Bhopal", "All India Institute of Medical Sciences, Raipur"],
      ["Central Council for Research in Homoeopathy", "Central Council of Homoeopathy"], // research, and the regulator of the profession
      ["Centre for Classical Homeopathy", "H3 Centre of Classical Homeopathy"], ["University of London", "University College London Medical School"],
    ]) expect(id(a)).not.toBe(id(b));
  });

  it("names the city of an institute that has branches, or leaves it out", () => {
    const name = (raw: string) => parseAffiliation(raw)?.name;
    expect(name("Department of Clinical Research, Regional Research Institute (Homeopathy), Guwahati, Assam, India")).toBe("Regional Research Institute for Homoeopathy, Guwahati");
    expect(name("Regional Research Institute (H), Kharghar, Navi Mumbai, Maharashtra, India")).toBe("Regional Research Institute for Homoeopathy, Navi Mumbai");
    expect(name("Pediatric Surgery, All India Institute of Medical Sciences, Raebareli, IND")).toBe("All India Institute of Medical Sciences, Rae Bareli");
    expect(name("Government Medical College, Srinagar, Jammu and Kashmir, India")).toBe("Government Medical College, Srinagar");
    expect(name("Central Research Institute (Homoeopathy), Some Road, India")).toBeUndefined();
    // Reading a stored name again changes nothing.
    expect(institution("Regional Research Institute for Homoeopathy, Guwahati", null)).toMatchObject({ id: "regional-research-institute-of-homeopathy-guwahati", name: "Regional Research Institute for Homoeopathy, Guwahati" });
  });

  it("keeps saints and doctors in the name, and leaves out departments and postcodes", () => {
    const name = (raw: string) => parseAffiliation(raw)?.name;
    expect(name("St. George's Hospital, Fort, Mumbai, India")).toBe("St. George's Hospital");
    expect(name("Pediatric Dentistry, Dr. D. Y. Patil Dental College and Hospital, Pune, IN")).toBe("Dr. D. Y. Patil Dental College and Hospital");
    expect(name("Neurology Department Cluj County Emergency Clinical Hospital, Cluj, Romania")).toBe("Cluj County Emergency Clinical Hospital");
    expect(name("Homoeopathic Drug Research Institute Lucknow-226010, Uttar Pradesh, India")).toBe("Homoeopathic Drug Research Institute");
    expect(name("Alpha Medical College 560012, India")).toBe("Alpha Medical College");
    expect(name("University College of Conventional Medicine, Bahawalpur")).toBe("University College of Conventional Medicine");
  });

  it("gives every reviewed name the page and the name it should have", () => {
    const pages = Object.keys(NAMES).map(id);
    expect(new Set(pages).size).toBe(pages.length);
    for (const [name, others] of Object.entries(NAMES)) for (const x of [name, ...others]) expect(institution(x, null)).toMatchObject({ id: id(name), name });
  });

  it("leaves out what does not name a place", () => {
    for (const s of ["Hospital", "University Hospital", "Government Medical College", "555 University Avenue Toronto", "Klinik für Naturheilkunde", "Oncology Institute", "Medical College PO", "Director of the Homeopathic Clinic", "Independent Researcher", "Sample Journal of Homeopathic Medicine"]) expect(institution(s, null)).toBeNull();
    expect(institution("National University of Health Sciences", null)?.name).toBe("National University of Health Sciences");
  });

  it("never shows a person's name or job as part of an institution", () => {
    expect(institution("Sample and Exemplo are with the Larkin Community Hospital", null)?.name).toBe("Larkin Community Hospital");
    expect(institution("University of Queensland (TS Sample)", null)?.name).toBe("University of Queensland");
    expect(institution("Nurse and professor of the Programa de Saúde at the Universidade Santo Amaro (Unisa)", null)?.name).toBe("University of Santo Amaro");
  });

  it("gives two places named in one address a page each, and an old address the first of them", () => {
    const before = [paper(1, ["Otto Wagner Hospital and Sigmund Freud University", "Austria"], ["Technische Universität/Ludwig-Maximillans-Universität", "Germany"])], [out] = joinInstitutions(before);
    expect(out.institutions.map((i) => i.name)).toEqual(["Otto Wagner Hospital", "Sigmund Freud University Vienna", "Technical University of Munich", "Ludwig Maximilian University of Munich"]);
    expect(out.authors[0].institutionIds).toEqual(out.institutions.map((i) => i.id));
    const old = before.map((p) => ({ ...p, institutions: p.institutions.map((i) => ({ ...i, id: institution(i.name, null)!.id })), authors: [{ ...p.authors[0], institutionIds: p.institutions.map((i) => institution(i.name, null)!.id) }] }));
    expect(Object.fromEntries(renamedPlaces(old, [out]))).toEqual({ "otto-wagner-hospital-and-sigmund-freud-university": "otto-wagner-hospital", "technische-universitat-ludwig-maximillans-universitat": "technical-university-of-munich" });
    for (const [name, both] of Object.entries(PAIRS)) expect(institutionsIn(name, null).map((i) => i.name)).toEqual(both);
    expect(institutionsIn("Lady Hardinge Medical College and SSK Hospital", "India")).toHaveLength(1); // one place
  });

  it("reads the country from a code, a former spelling or the end of the address", () => {
    const country = (raw: string) => parseAffiliation(raw)?.country;
    expect(country("Surgery, Sample University, Karachi, PAK")).toBe("Pakistan");
    expect(country("Medicine, Sample Hospital, Watford, GBR.")).toBe("United Kingdom");
    expect(country("Department of Homeopathy, Sample State University, Cheboksary, Russian Federation")).toBe("Russia");
    expect(country("Facultad de Medicina, Universidad de Ejemplo, Valencia, España")).toBe("Spain");
    expect(country("Sample College of Pharmacy, AND")).toBeNull();
    expect(country("Indiana University, Bloomington")).toBeNull();
  });

  it("holds a country only for institutions that are in the catalogue, each once", () => {
    const known = new Set(joinInstitutions(readPapers("data/papers.ndjson")).flatMap((p) => p.institutions.map((i) => i.id))), ids = Object.values(COUNTRIES).flat();
    expect(ids.filter((x) => !known.has(x))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("calls a company a remedy company only with the words of its name or of a paper here", () => {
    const papers = new Map(readPapers("data/papers.ndjson").map((p) => [p.id, p])), places = new Set(joinInstitutions([...papers.values()]).flatMap((p) => p.institutions.map((i) => i.id)));
    for (const place of Object.keys(REMEDY_COMPANIES)) expect(places.has(place), place).toBe(true);
    for (const { name, id, why, says, paper, inText } of MAKERS) {
      expect(why).not.toMatch(/\b(biased|vested|unreliable|profit|unfortunately)\b/i);
      if (!paper) { expect(id, name).toMatch(/homeopath/); continue; }
      const p = papers.get(paper)!, text = `.cache/fulltext/${paper}.txt`;
      // Words of a full text are checked where the text is at hand. It is not kept in the repository.
      if (inText) { expect(p.license, name).toMatch(/^CC BY/); if (existsSync(text)) expect(readFileSync(text, "utf8").replace(/\s+/g, " "), name).toContain(says); }
      else expect([p.funding, p.conflicts, ...p.abstract.map((s) => s.text)].join(" "), name).toContain(says);
    }
  });

  it("says when a remedy maker paid for a paper or employs an author, or is only an address, whatever the paper found", () => {
    const papers = new Map(joinInstitutions(readPapers("data/papers.ndjson")).map((p) => [p.id, p])), of = (id: string) => remedyMakers(papers.get(id)!);
    // Named as the funder, as a funder only in the conflicts, by an address, by an employee, and by a post that it pays for.
    expect(of("30194492")).toBe("Boiron is named as a funder. This is a company that makes homeopathic medicines.");
    expect(of("32823347")).toBe("Heel is named as a funder. This is a company that makes homeopathic medicines.");
    expect(of("40827368")).toBe("Dr. Willmar Schwabe India is the address that an author gave. This is a company that makes homeopathic medicines.");
    expect(of("34349821")).toBe("Boiron is named as the employer of an author. This is a company that makes homeopathic medicines.");
    expect(of("39778535")).toBe("Deutsche Homöopathie-Union (DHU) is named as a funder, and is named as the employer of an author. This is a company that makes homeopathic medicines.");
    expect(["21241504", "19370613", "42843797"].map((id) => /^(?:Heel|Weleda) is /.test(of(id)!))).toEqual([true, true, true]);
    // A fee, or advice given to a company on other work, is in the declared conflicts and is not called funding or employment.
    expect(["37907242", "42865583", "34798672", "31434111", "23088629", "28340607"].map(of)).toEqual([null, null, null, null, null, null]);
    // "Employer" is never said from an address, or of a company that is only in the same sentence.
    for (const [id, p] of papers) if (/employer/.test(remedyMakers(p) ?? "")) expect(p.conflicts, id).toMatch(/employ|Director of Research for/);
    expect(remedyMakers({ funding: null, conflicts: "A and B are employees of the University of X, which has received research support from DHU.", institutions: [] })).toBeNull();
    expect(remedyMakers({ funding: null, conflicts: null, institutions: [{ id: "heel-university-hospital", name: "Heel University Hospital" }] as never })).toBeNull();
    expect(remedyMakers({ funding: null, conflicts: "The study was not funded by Boiron. No author is employed by Heel.", institutions: [] })).toBeNull();
    expect(remedyMakers({ funding: "Weleda AG; Laboratoires Boiron", conflicts: null, institutions: [] })).toBe("Boiron and Weleda are named as funders. These are companies that make homeopathic or anthroposophic medicines.");
  });

  it("uses the spelling and country most papers print, and links the authors to the joined page", () => {
    const out = joinInstitutions([
      paper(1, ["Universität Bern", null], ["Hospital", "India"]), paper(2, ["University of Bern", "Switzerland"]), paper(3, ["University of Bern", "Switzerland"]), paper(4, ["University of Bern", "Germany"], ["Universität Bern", "Germany"]),
    ]);
    const bern = { id: "university-of-bern", name: "University of Bern" };
    for (const p of out) { expect(p.institutions).toEqual([{ ...bern, country: p.institutions[0].country }]); expect(p.authors[0].institutionIds).toEqual([bern.id]); }
    expect(joinInstitutions([paper(1, ["Alpha University", "India"]), paper(2, ["Alpha University", "Ghana"])])[0].institutions[0].country).toBeNull();
  });
});
