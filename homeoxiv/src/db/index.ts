import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient, type PoolConfig } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const LOST = new Set(["ECONNRESET", "ECONNREFUSED", "EPIPE", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN", "57P01", "57P02", "57P03", "08000", "08003", "08006", "53300"]);
/** The connection failed, as opposed to the database refusing what was asked. */
export const lostConnection = (e: unknown): boolean => {
  const { code, message, cause } = (e ?? {}) as { code?: string; message?: string; cause?: unknown };
  return LOST.has(code ?? "") || /connection terminated|timeout exceeded when trying to connect|connection timeout/i.test(message ?? "") || (!!cause && cause !== e && lostConnection(cause));
};

/** When the database last answered a question, and when it last failed to answer whether it is there. */
const pulse = { good: 0, bad: 0 };
const lost = <T,>(e: T): T => { if (lostConnection(e)) pulse.good = 0; return e; };

type Connected = (err: Error | undefined, client: PoolClient | undefined, release: (e?: Error | boolean) => void) => void;

/**
 * A pool that tries once more. Opening a connection can always be tried again, because nothing has been asked of the database yet.
 * A statement is repeated only if it reads, since a write could have been carried out before the connection was lost.
 */
export class SteadyPool extends Pool {
  constructor(config: PoolConfig) {
    super(config);
    // A resting connection that the server closes reports it here. Unheard, the error would stop the whole process.
    this.on("error", (e) => { lost(e); console.error("a resting database connection was closed:", e.message); });
  }
  override connect(): Promise<PoolClient>;
  override connect(done: Connected): void;
  override connect(done?: Connected): Promise<PoolClient> | void {
    const once = () => super.connect();
    const client = once().catch((e) => { if (!lostConnection(e)) throw e; return once().catch((again) => { throw Object.assign(again as Error, { opening: true }); }); });
    if (!done) return client;
    client.then((c) => done(undefined, c, c.release), (e) => done(e, undefined, () => {}));
  }
  // The library's own types list a dozen ways to call this. Drizzle uses one: a statement, its values, and a promise.
  override query = ((...args: unknown[]) => {
    const run = () => (super.query as (...a: unknown[]) => Promise<unknown>).apply(this, args).then((r) => { pulse.good = Date.now(); return r; });
    const text = typeof args[0] === "string" ? args[0] : (args[0] as { text?: string })?.text ?? "";
    if (typeof args.at(-1) === "function") return (super.query as (...a: unknown[]) => unknown).apply(this, args);
    if (!/^\s*\(*\s*select\b/i.test(text)) return run().catch((e) => { throw lost(e); });
    return run().catch((e: Error & { opening?: boolean }) => { if (e.opening || !lostConnection(e)) throw lost(e); return run().catch((again) => { throw lost(again); }); });
  }) as Pool["query"];
}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
const code = (e: unknown): string | undefined => { const { code: own, cause } = (e ?? {}) as { code?: string; cause?: unknown }; return own ?? (cause && cause !== e ? code(cause) : undefined); };
/**
 * A transaction. When two wait for each other, Postgres stops one of them (40P01) and undoes all it did, so it is run again. The order in
 * which rows are locked should keep that from happening, so each time is written to the log.
 */
export async function atomically<T>(db: Db, work: (tx: Tx) => Promise<T>, tries = 3): Promise<T> {
  try { return await db.transaction(work); } catch (e) {
    if (tries < 2 || code(e) !== "40P01") throw e;
    console.warn("two transactions waited for each other, so one of them is run again");
    return atomically(db, work, tries - 1);
  }
}

export function connect(url: string): Db {
  return drizzle(new SteadyPool({ connectionString: url, max: 10, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 6_000 }), { schema });
}

// Kept on globalThis so hot reload in development does not open a new pool each time.
const g = globalThis as unknown as { homeoxivDb?: Db };

/** Null when DATABASE_URL is not set. The site then runs read-only from data/papers.ndjson. */
export const db: Db | null = process.env.DATABASE_URL ? (g.homeoxivDb ??= connect(process.env.DATABASE_URL)) : null;

/** An answer is good for so long, a failure keeps everyone from asking for so long, and nobody waits longer than so long. */
const TRUST = 2_000, REST = 5_000, PATIENCE = 4_000;
let asking: Promise<boolean> | undefined;
/**
 * Whether the database answers now. Pages ask this first, so that they can be shown without it. When it answered a moment ago it is not asked
 * again, and all who ask at the same time share one question. A database that was asleep may take a second or two to wake.
 */
export async function answers(of: Db | null = db): Promise<boolean> {
  if (!of) return false;
  if (Date.now() - pulse.good < TRUST) return true;
  if (Date.now() - pulse.bad < REST) return false;
  const failed = (why: unknown) => { pulse.bad = Date.now(); console.error("the database does not answer, so pages are shown from the file:", why); return false; };
  asking ??= of.execute(sql`select 1`).then(() => true, (e: { message?: string; cause?: { message?: string } }) => failed(e.cause?.message ?? e.message)).finally(() => { asking = undefined; });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<boolean>((done) => { timer = setTimeout(() => done(failed(`no answer in ${PATIENCE / 1000} seconds`)), PATIENCE); });
  return Promise.race([asking, late]).finally(() => clearTimeout(timer));
}
