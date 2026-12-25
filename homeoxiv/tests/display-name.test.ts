import { describe, expect, it } from "vitest";
import { nameProblem, reserved, tidyName } from "../src/lib/display-name";
import { namesake, namesOf } from "../src/lib/namesakes";

describe("a reader with the name of an author here", () => {
  const known = namesOf(["Robert T Mathie", "Klaus Linde", "J Clausen", "Harald Walach", "Shang Aijing", "Müller-Lüdenscheidt Eva"]);
  it("is found however the name is written", () => {
    for (const n of ["Robert T Mathie", "robert mathie", "Dr Robert Mathie", "R. T. Mathie", "R Mathie", "RT Mathie", "Mathie Robert", "Klaus Lindé", "J. Clausen", "Aijing Shang", "Κlaus Linde"]) expect(namesake(n, known), n).toBe(true);
  });
  it("is not anyone who shares only a surname or a first name", () => {
    for (const n of ["Jürgen Clausen", "Rita Mathie", "Robert Smith", "Mathie", "Reader", "Harald", "S Linde", "Klaus L", "Dr Linde"]) expect(namesake(n, known), n).toBe(false);
  });
});

describe("a reader's name", () => {
  it("cannot pass for the doctor, the site or its staff", () => {
    for (const n of [
      "Dr Sheetal Jain", "sheetal jain", "SheetalJain", "Jain, Sheetal", "Dr. Sheetal K. Jain", "Dr Sheetal", "Prof. Sheetal", "Shéétal Jäin", "Sheeetal  Jainn", "S h e e t a l J a i n", "S.h.e.e.t.a.l_J.a.i.n", "SheetaI Jain", "5heeta1 Ja1n", "Sheet\u0430l J\u0430in", "ＳｈｅｅｔａｌＪａｉｎ", "𝐒𝐡𝐞𝐞𝐭𝐚𝐥 𝐉𝐚𝐢𝐧", "शीतल जैन", "डॉ. शीतल जैन",
      "HomeoXiv", "Homeo Xiv team", "homoeoxiv", "Horneoxiv", "Healing Drops", "healing-drops clinic", "The HealingDrops Doctor",
      "Admin", "admin1", "Site Admin", "ADMINISTRATOR", "a d m i n", "4dm1n", "Moderator", "SiteModerator", "Dr S Jain, Clinic Doctor", "Dr Jain", "Dr. Jain", "DrJain", "drjain", "Dr S. K. Jain", "Dr SK Jain", "Jain, Dr", "Prof Jain", "Doctor Jain", "Dr Jain MD", "S. Jain, BHMS", "Jain Clinic", "Dr Jain's Clinic", "Jain Homeopathy Clinic", "Homeopath Jain", "डॉ. जैन", "Dr. S. Jain (Founder)", "D\u0433 Jain", "Clinic Team", "Clinic", "The Clinic", "Team", "Founder", "The Founder", "Doctor", "Your Doctor", "Clinic Doctor", "Dr S", "Dr S. J.", "Dr", "Mod", "Editor", "Chief Editor", "Staff", "Official", "\u0430dmin", "संपादक",
    ]) expect(reserved(tidyName(n)), n).toBe(true);
  });
  it("can be anyone else's", () => {
    for (const n of ["Ana Exemplo", "S. Jain", "Jain", "Mr Jain", "Dr Om Jain", "Jain, Dr Anil", "Dr Anil K. Jain, BHMS", "Priya Jain, Homeopath", "Sheetal Kumar", "Sheetal", "Anil Jain", "Dr Anil Jain", "Badminton Fan", "Vladimir Modi", "Modupe Ade", "Edith Orr", "Аня Иванова", "Ελένη Ω", "अनिल जैन", "王小明", "محمد علي", "O'Brien-Søndergård", "Reader", "Homeopath in Pune", "Drops of Jupiter", "Dr K", "Dr Rao", "Dr Smith", "Dr. Rao's Clinic", "Team Arnica", "Research Team", "Dr Sarah", "Doctor Who", "Homeopath", "Teamare Ono", "Drew Jainers", "Dr Jaina Patel", "Clinica Santos", "Sandra Jain", "Draupadi Jain", "Olga Stafford", "José Ñandú 2"])
      expect(nameProblem(tidyName(n)), n).toBeNull();
  });
  it("is one line of visible text", () => {
    expect(tidyName("  Ana\u202e\u200b \n Exemplo\u0000 ")).toBe("Ana Exemplo");
    expect(tidyName("<b>Ana</b>")).toBe("bAna/b");
    expect(tidyName(`A${"\u0301".repeat(40)}na`).length).toBeLessThan(8);
    expect(tidyName("क्‍ष")).toBe("क्‍ष"); // a joiner that belongs to the spelling
    expect(tidyName("x".repeat(500))).toHaveLength(80);
    for (const empty of ["", "\u200b\u202e", "12345", "...", "\u3164"]) expect(nameProblem(tidyName(empty)), JSON.stringify(empty)).toMatch(/^Enter the name/);
    expect(nameProblem("a@b.example")).toMatch(/email/);
    expect(nameProblem("P\u0430ul")).toMatch(/one alphabet/);
  });
  it("is free for the people named as staff", () => {
    expect(nameProblem("Dr Sheetal Jain", true)).toBeNull();
    expect(nameProblem("Dr Sheetal Jain")).toMatch(/taken for this site/);
  });
});
