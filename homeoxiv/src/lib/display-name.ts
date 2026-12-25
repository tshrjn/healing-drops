import { BRAND } from "./brand";

/** Letters drawn alike in another alphabet, as the Latin letter they pass for. */
const ALIKE = new Map(Object.entries({
  а: "a", в: "b", с: "c", ԁ: "d", е: "e", ё: "e", ғ: "f", ɡ: "g", һ: "h", н: "h", і: "i", ї: "i", ӏ: "l", ј: "j", к: "k", қ: "k", м: "m", п: "n", о: "o", р: "p", ԛ: "q", г: "r", ѕ: "s", т: "t", υ: "u", ѵ: "v", ԝ: "w", х: "x", у: "y",
  α: "a", β: "b", ε: "e", η: "n", ι: "i", κ: "k", ν: "v", ο: "o", ρ: "p", σ: "o", τ: "t", χ: "x", ω: "w", γ: "y", ɑ: "a", ı: "i", ɩ: "i", ʟ: "l", ɴ: "n", ᴏ: "o", ꜱ: "s", ᴛ: "t", ᴀ: "a", ᴇ: "e", ʜ: "h", ᴊ: "j", ᴅ: "d", ᴍ: "m", ʀ: "r", ɢ: "g", ø: "o", đ: "d", ł: "l", ħ: "h", æ: "ae", œ: "oe", ß: "ss",
  0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", "@": "a", $: "s", "!": "i", "|": "i", "€": "e",
}));

/** Words with everything a reader's eye passes over taken out: case, accents, look-alike letters and which of i and l it is. */
function plain(s: string): string[] {
  const split = s.normalize("NFKD").replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2").toLowerCase().replace(/[\u0300-\u036f]/g, "");
  return [...split].map((c) => ALIKE.get(c) ?? c).join("").replace(/l/g, "i").replace(/rn/g, "m").replace(/ci/g, "d").match(/[\p{L}\p{M}]+/gu) ?? [];
}
const joined = (s: string) => plain(s).join("").replace(/(.)\1+/gu, "$1");

const OWNER = BRAND.owner.map((o) => plain(o));
const OURS = [BRAND.name, BRAND.name.replace(/^homeo/i, "Homoeo"), BRAND.parent, ...BRAND.owner, ...BRAND.owner.map((o) => o.split(" ").reverse().join(" "))].map(joined);
const TITLE = new Set(["dr", "doctor", "doc", "prof", "professor", "vaidya", "डॉ", "डॉक्टर"].flatMap((t) => plain(t)));
/** Whole words only, so that a surname such as Badminton is left alone. */
const ROLE = new Set(["admin", "admins", "administrator", "administrators", "moderator", "moderators", "mod", "mods", "editor", "editors", "editorial", "staff", "official", "support", "helpdesk", "webmaster", "sysadmin", "owner", "एडमिन", "संपादक", "मॉडरेटर"].flatMap((t) => plain(t).join("")));
const LONG_ROLE = ["administrator", "moderator", "webmaster", "sysadmin", "siteadmin", "adminteam"].map(joined);

/** Whether a name could be taken for this site, the doctor whose clinic runs it, or its staff. */
export function reserved(name: string): boolean {
  // Letters set apart, as in "a d m i n", are read as one word. A number after a word hides nothing.
  const all = [plain(name), plain(name.replace(/\p{N}+/gu, " "))].map((w) => w.join(" ").replace(/(?<=(?:^| )\p{L}\p{M}*) (?=\p{L}\p{M}*(?: |$))/gu, "").split(" "));
  const whole = joined(name);
  return OURS.some((o) => whole.includes(o)) || LONG_ROLE.some((r) => whole.includes(r))
    || all.some((words) => words.some((w) => ROLE.has(w)) || ROLE.has(words.join(""))
      || OWNER.some((o) => o.every((x) => words.includes(x)) || (words.some((w) => TITLE.has(w)) && words.filter((w) => !TITLE.has(w)).join(" ") === o[0])));
}

/** One line of ordinary text. Hidden characters, those that turn the writing direction round and stacked accents are taken out. */
export function tidyName(raw: string): string {
  const s = raw.normalize("NFKC")
    // A joiner between two letters or signs belongs to the spelling in Indian languages.
    .replace(/(?<=[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gujarati}\p{Script=Gurmukhi}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Oriya}\p{Script=Sinhala}\p{Script=Tamil}\p{Script=Telugu}])[\u200c\u200d](?=\p{L})/gu, (c) => (c === "\u200c" ? "\ue000" : "\ue001"))
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ").replace(/[\p{Cf}\p{Cs}\p{Cn}\u115f\u1160\u3164\uffa0]/gu, "").replace(/\ue000/g, "\u200c").replace(/\ue001/g, "\u200d").replace(/\p{Co}/gu, "")
    .replace(/[<>]/g, "").replace(/(\p{M}{3})\p{M}+/gu, "$1").replace(/\s+/g, " ").trim();
  return [...s].slice(0, 80).join("").trim();
}

const mixed = (name: string) => (name.match(/[\p{L}\p{M}]+/gu) ?? []).some((w) => /\p{Script=Latin}/u.test(w) && /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(w));

/** Why a tidied name cannot be used, or null. `staff` are the ids in ADMIN_USER_IDS, who may use the site's own names. */
export function nameProblem(name: string, staff = false): string | null {
  if (!/\p{L}/u.test(name)) return "Enter the name to show beside your comments, up to 80 characters.";
  if (name.includes("@")) return "Your name is public, so it cannot be an email address.";
  if (staff) return null;
  if (mixed(name)) return "Please write each word of your name in one alphabet.";
  return reserved(name) ? "That name could be taken for this site, its doctor or its staff. Use another one, such as your initials and surname." : null;
}
