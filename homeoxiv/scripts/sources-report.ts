/** Says what a run of ingest changed, for a pull request: title.txt and body.md in the folder `--out`. Used by the workflow homeoxiv-sources. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { sourcesReport } from "../src/lib/ingest/report";
import { readPapers, readSources } from "../src/lib/store";

const { values: a } = parseArgs({ options: { before: { type: "string" }, data: { type: "string", default: "data" }, tests: { type: "string" }, run: { type: "string" }, out: { type: "string" } } });
if (!a.before || !a.out) throw new Error("Give --before, the file as it was, and --out, a folder.");
const before = readPapers(a.before), after = readPapers(join(a.data, "papers.ndjson")), sources = readSources(join(a.data, "sources.json"));
if (!before.length || !after.length || !sources) throw new Error("One of the files is missing or empty.");
const { title, body } = sourcesReport(before, after, sources, { tests: a.tests === "success", run: a.run });
mkdirSync(a.out, { recursive: true });
writeFileSync(join(a.out, "title.txt"), `${title}\n`);
writeFileSync(join(a.out, "body.md"), `${body}\n`);
console.log(title);
