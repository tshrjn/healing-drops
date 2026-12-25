import { join } from "node:path";
import { db } from "../../db";
import { readPapers } from "../store";
import { memoryCatalog } from "./memory";
import { postgresCatalog } from "./postgres";
import type { Catalog } from "./types";

export * from "./types";
export const catalog: Catalog = db ? postgresCatalog(db) : memoryCatalog(readPapers(join(process.cwd(), "data/papers.ndjson")));
