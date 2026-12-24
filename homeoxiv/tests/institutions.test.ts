import { describe, expect, it } from "vitest";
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
    ["Regional Research Institute for Homoeopathy", "Regional Research Institute (Homeopathy)", "Regional Research Institute of Homoeopathy"],
    ["D.P. Rastogi Central Research Institute (Homoeopathy)", "DP Rastogi Central Research Institute for Homeopathy"],
    ["Universidade Federal de São Carlos", "Federal University of Sao Carlos", "Federal University of São Carlos-UFSCAR"],
    ["Universidade Paulista", "University Paulista-UNIP", "Paulista University (UNIP)"],
    ["Università di Verona", "Università degli studi di Verona", "University of Verona"],
    ["All India Institute of Medical Sciences", "All India Institute of Medical Sciences (AIIMS)"],
    ["National Institute of Homoeopathy", "and National Institute of Homeopathy"],
  ])("%s", (...names) => expect(new Set(names.map(id)).size).toBe(1));

  it("keeps different places apart", () => {
    for (const [a, b] of [
      ["York University", "University of York"], ["University of Washington", "Washington University"], ["University of Bern", "Bern University Hospital"],
      ["University College London", "University of London"], ["Indian Institute of Technology", "Indian Institute of Technology (Indian School of Mines)"],
      ["Institute for Applied Epistemology and Medical Methodology at the University of Witten/Herdecke", "University of Witten/Herdecke"],
      ["Regional Research Institute for Homoeopathy", "Central Research Institute for Homoeopathy"],
    ]) expect(id(a)).not.toBe(id(b));
  });

  it("leaves out what does not name a place", () => {
    for (const s of ["Hospital", "University Hospital", "Government Medical College", "555 University Avenue Toronto", "Independent Researcher", "Sample Journal of Homeopathic Medicine"]) expect(institution(s, null)).toBeNull();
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
