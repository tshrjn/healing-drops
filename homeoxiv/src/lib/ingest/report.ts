import { BRAND } from "../brand";
import { day, plural } from "../format";
import type { Paper, Sources } from "../types";

const LISTED = 60;
/** Titles come from outside. Inside a code span they can hold no link, no mark-up and no name that GitHub would send a notice to. */
const quoted = (s: string) => `\`${s.replace(/[`\s]+/g, " ").trim().slice(0, 240)}\``;
const link = (p: Paper) => `[${p.id}](${p.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(p.pmid)}/` : `https://europepmc.org/article/PMC/${encodeURIComponent(p.pmcid ?? p.id)}`})`;
const line = (p: Paper, more = "") => `- ${link(p)} ${quoted(p.title)} (${p.publishedAt.slice(0, 4)})${more}`;

/**
 * What a check of the sources changed, as the title and text of a pull request. Retractions come first, because they are what a
 * reader must not miss. Both lists are as `readPapers` gives them, so a summary that the site would no longer show counts as gone.
 */
export function sourcesReport(before: Paper[], after: Paper[], { checked, missed }: Sources, { tests, run }: { /** Whether the tests pass on the new data. */ tests: boolean; run?: string }): { title: string; body: string } {
  const old = new Map(before.map((p) => [p.id, p])), was = (p: Paper) => old.get(p.id) ?? (p.also ?? []).flatMap((id) => old.get(id) ?? [])[0];
  const here = new Set(after.flatMap((p) => [p.id, ...(p.also ?? [])]));
  const added = after.filter((p) => !was(p)), known = after.filter(was), text = (p: Paper) => JSON.stringify([p.title, p.abstract]);
  const retracted = known.filter((p) => p.isRetracted && !was(p)!.isRetracted), back = known.filter((p) => !p.isRetracted && was(p)!.isRetracted);
  const trial = after.filter((p) => p.retractedTrial && !was(p)?.retractedTrial), lost = known.filter((p) => !p.isRetracted && !p.summary && was(p)!.summary);
  const reworded = known.filter((p) => text(p) !== text(was(p)!)).length, gone = before.filter((p) => !here.has(p.id));

  const list = (title: string, note: string, papers: Paper[], more?: (p: Paper) => string) => (papers.length ? [`## ${title}: ${papers.length}`, note, [...papers.slice(0, LISTED).map((p) => line(p, more?.(p))), ...(papers.length > LISTED ? [`- and ${papers.length - LISTED} more`] : [])].join("\n")] : []);
  const notice = (p: Paper) => { const url = p.retractionNotice?.url; return `${url && /^https:\/\/[^\s<>()]+$/.test(url) ? `, [notice](${url})` : ", no link to a notice"}${was(p)?.summary ? ", its summary goes" : ""}`; };
  const news = [retracted.length && `${retracted.length} NEW ${retracted.length === 1 ? "RETRACTION" : "RETRACTIONS"}`, back.length && `${back.length} no longer marked as retracted`, plural(added.length, "new paper"), !tests && "tests fail"].filter(Boolean).join(", ");
  return {
    title: `${BRAND.name} sources, ${day(checked)}: ${news}`,
    body: [
      `Europe PMC and PubMed were asked again on ${day(checked)}. ${retracted.length ? `**${plural(retracted.length, "paper")} here ${retracted.length === 1 ? "has" : "have"} been retracted since the last check.**` : "No paper here has been retracted since the last check."}`,
      ...list("Retracted since the last check", "Look for other reports of the same trial. When one does not print the trial's number, add it to `homeoxiv/src/lib/retracted-trials.json`.", retracted, notice),
      ...list("No longer marked as retracted", "Check these by hand before merging. A source can drop a mark by mistake.", back),
      ...list("Another report of the same trial was retracted", "Their pages will say so, and their result is no longer shown.", trial),
      ...list("Summary taken away", "The abstract or the full paper has changed since it was written.", lost),
      ...list("No longer in the file", "These would be hidden at the next load.", gone),
      ...list("New papers", "They go in without a summary. `npm run summarize` writes one, which costs money, so that is left to a person.", added, (p) => (p.isRetracted ? ", **retracted**" : "")),
      "## The rest",
      [`- ${plural(reworded, "paper")} with a changed title or abstract. Citation counts and links change every week.`, ...(missed ? [`- ${plural(missed, "paper")} could not be looked up in either source. The log of the run names them, and /about gives the number.`] : []),
        `- ${tests ? "The tests pass on this data." : "**The tests fail on this data.** See the run before merging."} GitHub starts no checks by itself on a pull request that an Action has opened, so they ran ${run && /^https:\/\/[^\s<>()]+$/.test(run) ? `in [the run](${run})` : "in the run"}.`].join("\n"),
      "After merging, run `npm run db:load`. The site shows the old list until then. This text and the branch are written anew at each check, unless somebody else has added a commit to the branch.",
    ].join("\n\n"),
  };
}
