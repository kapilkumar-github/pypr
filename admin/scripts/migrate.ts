// Apply db/migrations/*.sql in order, once each (recorded in pypr_admin.schema_migrations). Additive SQL only.
// Usage: pnpm db:migrate            (uses DATABASE_URL from admin/.env.local)
import fs from "node:fs";
import path from "node:path";
import { db, loadEnv } from "../src/lib/db.ts";

loadEnv();
const dir = path.join(import.meta.dirname, "../db/migrations");
const q = db();
await q.query("create schema if not exists pypr_admin");
await q.query("create table if not exists pypr_admin.schema_migrations (version text primary key, applied_at timestamptz not null default now())");
const done = new Set((await q.query("select version from pypr_admin.schema_migrations")).rows.map((r) => r.version));
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
  if (done.has(f)) { console.log(`= ${f}`); continue; }
  const c = await q.connect();
  try {
    await c.query("begin");
    await c.query(fs.readFileSync(path.join(dir, f), "utf8"));
    await c.query("insert into pypr_admin.schema_migrations (version) values ($1)", [f]);
    await c.query("commit");
    console.log(`+ ${f}`);
  } catch (e) {
    await c.query("rollback");
    console.error(`! ${f}: ${(e as Error).message}`);
    process.exitCode = 1;
    break;
  } finally { c.release(); }
}
await q.end();
