/** Copies data/papers.ndjson into Postgres. Safe to run again after every ingest or summarize. A paper no longer in the file is hidden. */
import { connect } from "../src/db";
import { loadCatalogue } from "../src/lib/load";
import { readPapers, readSources } from "../src/lib/store";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL first.");
const papers = readPapers("data/papers.ndjson");
if (!papers.length) throw new Error("data/papers.ndjson is empty. Run npm run ingest first.");
const { added, total, hidden, joined } = await loadCatalogue(connect(url), papers, { allowRemovals: process.argv.includes("--allow-removals"), sources: readSources("data/sources.json") });
console.log(`Loaded ${total} papers, ${added} of them new.${joined ? ` ${joined} joined with another record of the same paper.` : ""}${hidden ? ` ${hidden} hidden because they left the file.` : ""}`);
process.exit(0);
