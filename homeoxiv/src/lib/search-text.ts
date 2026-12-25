import { acronym } from "./find";
import { TOPIC_BY_ID } from "./taxonomy";
import type { Paper } from "./types";

/** "The authors declare no conflict of interest", in its many forms. It stands on hundreds of papers and says nothing that a search is after. "No. 393" is a number. */
const NOTHING = /\b(?:no(?!\.)|not|none|nil|without)\b[^.;]*\b(?:conflicts?|compet\w+|interests?|disclos\w+|declar\w+|funding|financial|grants?|support)\b|\b(?:conflicts?|interests?|funding|support)\b[^.;]*\b(?:none|nil|no(?!\.)|not)\b/i;
const telling = (s: string | null) => (s ?? "").split(/(?<=[.;])\s+/).filter((x) => !NOTHING.test(x)).join(" ");

/**
 * What a search looks through, from what counts most to what counts least: the title, the people and topics, the journal and places, and the
 * rest of the text. Funding and conflicts of interest are among that rest, so that a funder or a company can be looked up by name.
 */
export const searchText = (p: Paper): [title: string, people: string, places: string, rest: string] => [
  p.title,
  [...p.authors.map((a) => a.name), ...p.topics.map((t) => TOPIC_BY_ID.get(t)?.name ?? "")].join(" "),
  [p.journal, ...p.institutions.map((i) => `${i.name} ${acronym(i.name)}`), p.doi ?? "", p.id, p.publishedAt.slice(0, 4)].join(" "),
  [p.summary?.tldr, ...p.abstract.map((s) => s.text), p.summary?.findings, p.summary?.methods, ...(p.summary?.limitations ?? []), telling(p.funding), telling(p.conflicts)].filter(Boolean).join(" "),
];
