import { describe, expect, it } from "vitest";
import { nameProblem, reserved, tidyName } from "../src/lib/display-name";

describe("a reader's name", () => {
  it("cannot pass for the doctor, the site or its staff", () => {
    for (const n of [
      "Dr Sheetal Jain", "sheetal jain", "SheetalJain", "Jain, Sheetal", "Dr. Sheetal K. Jain", "Dr Sheetal", "Prof. Sheetal", "Shéétal Jäin", "Sheeetal  Jainn", "S h e e t a l J a i n", "S.h.e.e.t.a.l_J.a.i.n", "SheetaI Jain", "5heeta1 Ja1n", "Sheet\u0430l J\u0430in", "ＳｈｅｅｔａｌＪａｉｎ", "𝐒𝐡𝐞𝐞𝐭𝐚𝐥 𝐉𝐚𝐢𝐧", "शीतल जैन", "डॉ. शीतल जैन",
      "HomeoXiv", "Homeo Xiv team", "homoeoxiv", "Horneoxiv", "Healing Drops", "healing-drops clinic", "The HealingDrops Doctor",
      "Admin", "admin1", "Site Admin", "ADMINISTRATOR", "a d m i n", "4dm1n", "Moderator", "SiteModerator", "Mod", "Editor", "Chief Editor", "Staff", "Official", "\u0430dmin", "संपादक",
    ]) expect(reserved(tidyName(n)), n).toBe(true);
  });
  it("can be anyone else's", () => {
    for (const n of ["Ana Exemplo", "S. Jain", "Dr S. K. Jain", "Sheetal Kumar", "Sheetal", "Anil Jain", "Dr Anil Jain", "Badminton Fan", "Vladimir Modi", "Modupe Ade", "Edith Orr", "Аня Иванова", "Ελένη Ω", "अनिल जैन", "王小明", "محمد علي", "O'Brien-Søndergård", "Reader", "Homeopath in Pune", "Drops of Jupiter", "Olga Stafford", "José Ñandú 2"])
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
