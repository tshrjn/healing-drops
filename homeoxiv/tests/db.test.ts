import { createServer, connect as open, type AddressInfo, type Server, type Socket } from "node:net";
import { sql } from "drizzle-orm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { connect, lostConnection } from "../src/db";

const base = process.env.TEST_DATABASE_URL;

/** Passes connections on to the test database, except those it is told to drop: at once, or when a statement matching `cut` arrives. */
async function unsteady(drop: number, cut?: { at: RegExp; times: number }) {
  const to = new URL(base!), seen = { opened: 0, statements: [] as string[] }, sockets = new Set<Socket>();
  const server: Server = createServer((from) => {
    seen.opened++; sockets.add(from); from.on("error", () => {});
    if (drop-- > 0) return void from.destroy();
    const db = open(Number(to.port || 5432), to.hostname); sockets.add(db);
    db.on("error", () => from.destroy()); db.on("close", () => from.destroy()); from.on("close", () => db.destroy());
    from.on("data", (d) => {
      const text = d.toString("latin1");
      if (/(select|insert)/i.test(text)) seen.statements.push(text);
      if (cut && cut.times > 0 && cut.at.test(text)) { cut.times--; return void from.destroy(); }
      db.write(d);
    });
    db.on("data", (d) => from.write(d));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const url = new URL(base!); url.hostname = "127.0.0.1"; url.port = String((server.address() as AddressInfo).port);
  stop.push(() => { for (const s of sockets) s.destroy(); server.close(); });
  return { db: connect(url.toString()), seen };
}
const stop: (() => void)[] = [];
afterEach(() => { for (const f of stop.splice(0)) f(); });

describe.skipIf(!base)("a database that drops connections", () => {
  it("opens a connection a second time, for reads, writes and transactions", async () => {
    for (const run of [(d: ReturnType<typeof connect>) => d.execute(sql`select 1 as n`), (d: ReturnType<typeof connect>) => d.transaction((tx) => tx.execute(sql`select 1 as n`))]) {
      const { db, seen } = await unsteady(1);
      expect((await run(db)).rows).toEqual([{ n: 1 }]);
      expect(seen.opened).toBe(2);
    }
  });
  it("gives up after the second time, and says it was the connection", async () => {
    const { db, seen } = await unsteady(9);
    const e = await db.execute(sql`select 1`).catch((x) => x);
    expect(lostConnection(e)).toBe(true);
    expect(seen.opened).toBe(2);
  });
  it("repeats a read that was cut off, and never a write", async () => {
    const read = await unsteady(0, { at: /select 7/, times: 1 });
    expect((await read.db.execute(sql`select 7 as n`)).rows).toEqual([{ n: 7 }]);
    const write = await unsteady(0, { at: /insert into nowhere/, times: 1 });
    await expect(write.db.execute(sql`insert into nowhere values (1)`)).rejects.toThrow();
    expect(write.seen.statements.filter((s) => /insert into nowhere/.test(s))).toHaveLength(1);
  });
  it("does not repeat what the database refused", async () => {
    const { db, seen } = await unsteady(0);
    const e = await db.execute(sql`select * from no_such_table`).catch((x) => x);
    expect(lostConnection(e)).toBe(false);
    expect(seen.statements).toHaveLength(1);
  });
  it("outlives a resting connection that the server closes", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const db = connect(base!), [{ pid }] = (await db.execute<{ pid: number }>(sql`select pg_backend_pid() as pid`)).rows;
    await connect(base!).execute(sql`select pg_terminate_backend(${pid})`);
    await vi.waitFor(() => expect(quiet).toHaveBeenCalled());
    expect((await db.execute(sql`select 1 as n`)).rows).toEqual([{ n: 1 }]);
    quiet.mockRestore();
  });
});
