// Database guarantees (needs DATABASE_URL; skipped without it). Each test runs in a transaction that is rolled back.
import { test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { loadEnv } from "../src/lib/db.ts";

loadEnv();
const url = process.env.DATABASE_URL;
const opts = { skip: !url && "no DATABASE_URL" };

async function inTx(fn: (c: pg.PoolClient) => Promise<void>) {
  const pool = new pg.Pool({ connectionString: url, options: "-c search_path=pypr_admin", max: 1 });
  const c = await pool.connect();
  try { await c.query("begin"); await fn(c); } finally { await c.query("rollback").catch(() => {}); c.release(); await pool.end(); }
}
const rejects = async (c: pg.PoolClient, sql: string, args: unknown[] = []) => {
  await c.query("savepoint s");
  await assert.rejects(c.query(sql, args), /append-only|not allowed|only|immutable|never/i);
  await c.query("rollback to savepoint s");
};

test("audit_events, cost_events and credit_ledger refuse UPDATE and DELETE", opts, () => inTx(async (c) => {
  const a = (await c.query("insert into audit_events (environment, action) values ('test', 't.test') returning id")).rows[0].id;
  await rejects(c, "update audit_events set action = 'x' where id = $1", [a]);
  await rejects(c, "delete from audit_events where id = $1", [a]);
  const e = (await c.query(`insert into cost_events (product, environment, source_id, occurred_at, operation, provider, status, reported_is_estimate) values ('t', 'test', 's1', now(), 'chat', 'p', 'ok', false) returning id`)).rows[0].id;
  await rejects(c, "update cost_events set status = 'failed' where id = $1", [e]);
  await rejects(c, "delete from cost_events where id = $1", [e]);
  const l = (await c.query(`insert into credit_ledger (product, environment, account_ref, entry_type, amount, idempotency_key) values ('t', 'test', 'a', 'grant', 5, 'k1') returning id`)).rows[0].id;
  await rejects(c, "update credit_ledger set amount = 500 where id = $1", [l]);
  await rejects(c, "delete from credit_ledger where id = $1", [l]);
}));

test("cost events are idempotent per product, environment and source id", opts, () => inTx(async (c) => {
  const ins = `insert into cost_events (product, environment, source_id, occurred_at, operation, provider, status, reported_is_estimate) values ('t', $1, 'dup', now(), 'chat', 'p', 'ok', false) on conflict (product, environment, source_id) do nothing`;
  assert.equal((await c.query(ins, ["test"])).rowCount, 1);
  assert.equal((await c.query(ins, ["test"])).rowCount, 0);
  assert.equal((await c.query(ins, ["test-2"])).rowCount, 1, "another environment is a different row, never merged");
}));

test("a pricing version can be closed but its price never edited", opts, () => inTx(async (c) => {
  const id = (await c.query(`insert into pricing_versions (provider, model, operation, unit_kind, unit_size, unit_price, currency, region, effective_from, source, last_verified_at)
    values ('t', 'm', '*', 'requests', 1, '0.01', 'USD', 'global', '2026-01-01', 'test fixture', now()) returning id`)).rows[0].id;
  await c.query("update pricing_versions set effective_to = '2026-02-01', active = false where id = $1", [id]);
  await rejects(c, "update pricing_versions set unit_price = '0.02' where id = $1", [id]);
  await rejects(c, "delete from pricing_versions where id = $1", [id]);
}));

test("money columns are integers (no floats in the ledger)", opts, () => inTx(async (c) => {
  const r = await c.query(`select table_name, column_name, data_type from information_schema.columns where table_schema = 'pypr_admin'
    and (column_name like '%micros%' or (table_name = 'credit_ledger' and column_name = 'amount'))`);
  assert.ok(r.rows.length >= 3);
  for (const x of r.rows) assert.equal(x.data_type, "bigint", `${x.table_name}.${x.column_name}`);
}));
