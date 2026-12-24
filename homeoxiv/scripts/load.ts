/** Copies data/papers.ndjson into Postgres. Safe to run again after every ingest or summarize. */
import { connect } from "../src/db";
import { loadCatalogue } from "../src/lib/load";
import { readPapers } from "../src/lib/store";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL first.");
const papers = readPapers("data/papers.ndjson");
if (!papers.length) throw new Error("data/papers.ndjson is empty. Run npm run ingest first.");
const { added, total } = await loadCatalogue(connect(url), papers);
console.log(`Loaded ${total} papers, ${added} of them new.`);
process.exit(0);
