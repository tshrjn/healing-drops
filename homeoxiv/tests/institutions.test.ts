import { describe, expect, it } from "vitest";
import { parseAffiliation } from "../src/lib/affiliations";
import NAMES from "../src/lib/institution-names.json";
import { institution, joinInstitutions } from "../src/lib/institutions";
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

  it("uses the spelling and country most papers print, and links the authors to the joined page", () => {
    const out = joinInstitutions([
      paper(1, ["Universität Bern", null], ["Hospital", "India"]), paper(2, ["University of Bern", "Switzerland"]), paper(3, ["University of Bern", "Switzerland"]), paper(4, ["University of Bern", "Germany"], ["Universität Bern", "Germany"]),
    ]);
    const bern = { id: "university-of-bern", name: "University of Bern" };
    for (const p of out) { expect(p.institutions).toEqual([{ ...bern, country: p.institutions[0].country }]); expect(p.authors[0].institutionIds).toEqual([bern.id]); }
    expect(joinInstitutions([paper(1, ["Alpha University", "India"]), paper(2, ["Alpha University", "Ghana"])])[0].institutions[0].country).toBeNull();
  });
});
