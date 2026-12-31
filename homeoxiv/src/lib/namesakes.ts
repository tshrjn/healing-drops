import type { Db } from "../db";
import { authors } from "../db/schema";
import { nameWords } from "./display-name";

/**
 * Readers choose their own names, so a reader can have the name of an author here, by chance or to pass for them. These are the
 * forms under which a name is looked up: surname with first name, with a first initial, and with all the initials.
 */
function forms(name: string): { surname: string; given: string[] }[] {
  const words = nameWords(name);
  if (words.length < 2) return [];
  // Written either way round, as in "Mathie Robert".
  return [{ surname: words.at(-1)!, given: words.slice(0, -1) }, { surname: words[0], given: words.slice(1) }];
}
const first = (w: string) => [...w][0], initials = (given: string[]) => given.map(first).join("");

export type Names = Set<string>;
export function namesOf(list: string[]): Names {
  const out: Names = new Set();
  for (const name of list) {
    const [f] = forms(name);
    if (f) for (const key of [`${f.surname} ${f.given[0]}`, `${f.surname} .${first(f.given[0])}`, `${f.surname} #${initials(f.given)}`]) out.add(key);
  }
  return out;
}
/** "Robert Mathie", "R. Mathie", "RT Mathie" and "Dr Mathie Robert" all pass for the author Robert T Mathie. "Rita Mathie" does not. */
export const namesake = (name: string, known: Names): boolean => forms(name).some(({ surname, given }) => {
  const one = [...given[0]].length === 1;
  return known.has(`${surname} ${one ? "." : ""}${given[0]}`) || known.has(`${surname} #${one ? initials(given) : given[0]}`);
});

const FOR = 10 * 60_000;
let held: { at: number; names: Promise<Names> } | undefined;
/** The names of every author, read once in ten minutes. If they cannot be read, no reader is marked. */
export function authorNames(db: Db): Promise<Names> {
  if (!held || Date.now() - held.at > FOR) held = { at: Date.now(), names: db.select({ name: authors.name }).from(authors).then((r) => namesOf(r.map((a) => a.name)), (e) => { console.error("the names of authors could not be read", e); held = undefined; return new Set(); }) };
  return held.names;
}
/** For tests, which change the authors. */
export const forgetNames = () => { held = undefined; };
