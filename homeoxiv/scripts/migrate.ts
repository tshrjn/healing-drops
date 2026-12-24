import { migrate } from "drizzle-orm/node-postgres/migrator";
import { connect } from "../src/db";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL first.");
const db = connect(url);
await migrate(db, { migrationsFolder: "drizzle" });
console.log("Database is up to date.");
process.exit(0);
