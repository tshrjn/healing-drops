import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

export function connect(url: string): Db {
  return drizzle(new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 }), { schema });
}

// Kept on globalThis so hot reload in development does not open a new pool each time.
const g = globalThis as unknown as { homeoxivDb?: Db };

/** Null when DATABASE_URL is not set. The site then runs read-only from data/papers.ndjson. */
export const db: Db | null = process.env.DATABASE_URL ? (g.homeoxivDb ??= connect(process.env.DATABASE_URL)) : null;
