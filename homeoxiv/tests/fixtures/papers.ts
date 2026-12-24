import { normalizeRecord, type EpmcRecord } from "../../src/lib/ingest/europepmc";
import type { Paper } from "../../src/lib/types";

/** FIXTURES. Every paper, person and institution here is invented. Never load these into a real database. */
const person = (first: string, last: string, place?: string, orcid?: string) => ({
  firstName: first, lastName: last, ...(orcid ? { authorId: { type: "ORCID", value: orcid } } : {}),
  authorAffiliationDetailsList: { authorAffiliation: place ? [{ affiliation: place }] : [] },
});
const A = "Alpha University, Berlin, Germany", B = "Beta Hospital, Delhi, India";
const make = (n: number, title: string, date: string, extra: Partial<EpmcRecord>): Paper => normalizeRecord({
  id: String(n), source: "MED", pmid: String(n), title, firstPublicationDate: date,
  journalInfo: { journal: { title: "Fixture Journal" } }, abstractText: `Invented abstract number ${n}.`, ...extra,
})!;

export const fixturePapers: Paper[] = [
  make(9001, "Homoeopathy for asthma: a randomised trial", "2025-01-10", { citedByCount: 5, isOpenAccess: "Y", authorList: { author: [person("Ana", "Exemplo", A, "0000-0000-0000-0001"), person("Bo", "Sample", B)] } }),
  make(9002, "Asthma and allergy survey", "2024-06-01", { citedByCount: 50, authorList: { author: [person("Ana", "Exemplo", A)] } }),
  make(9003, "Eczema: a case report", "2023-03-01", { authorList: { author: [person("Cy", "Muster", B)] } }),
  make(9004, "Eczema in children: systematic review", "2010-03-01", { citedByCount: 200, authorList: { author: [person("Ana", "Exemplo", B)] } }),
  make(9005, "Retracted: warts and 100% dilution", "2022-01-01", { pubTypeList: { pubType: ["Retracted Publication"] } }),
];
