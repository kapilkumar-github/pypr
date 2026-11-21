import type pg from "pg";
import { tx, db } from "./db.ts";
import { environment } from "./env.ts";
import { audit, type Actor } from "./audit.ts";
import { balance, plan, type CreditEntry, type EntryType } from "./credits-calc.ts";

/** Customer credit ledger storage (append-only; separate from internal cost). Rules live in credits-calc.ts. */
const entries = async (c: Pick<pg.PoolClient, "query">, product: string, account: string): Promise<CreditEntry[]> =>
  (await c.query("select entry_type, amount, related_ref, idempotency_key from credit_ledger where product = $1 and environment = $2 and account_ref = $3 order by id", [product, environment(), account]))
    .rows.map((x: Record<string, string>) => ({ entryType: x.entry_type as EntryType, amount: BigInt(x.amount), relatedRef: x.related_ref, idempotencyKey: x.idempotency_key }));

export async function accountBalance(product: string, account: string) {
  return balance(await entries(db(), product, account));
}

/** Append one entry after checking it; the account's rows are locked so two writers can't overspend. */
export async function appendCredit(actor: Actor, product: string, account: string, req: { entryType: EntryType; amount: bigint; relatedRef?: string | null; idempotencyKey: string; reason: string }) {
  return tx(async (c) => {
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [`credits:${product}:${environment()}:${account}`]);
    const list = await entries(c, product, account);
    const before = balance(list);
    const p = plan(list, req);
    if (!p.ok) throw new Error(p.error);
    if (p.duplicate) return { duplicate: true, balance: before };
    await c.query("insert into credit_ledger (product, environment, account_ref, entry_type, amount, idempotency_key, related_ref, reason, admin_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [product, environment(), account, req.entryType, p.entry.amount, req.idempotencyKey, req.relatedRef ?? null, req.reason, actor.id]);
    const after = balance([...list, p.entry]);
    await audit(actor, { action: "credits.adjust", product, targetType: "credit_account", targetId: account, before: { available: before.available }, after: { available: after.available, entry: req.entryType, amount: p.entry.amount }, reason: req.reason }, c);
    return { duplicate: false, balance: after };
  });
}

export async function recentCredits(product: string, limit = 50) {
  const r = await db().query("select id, at, account_ref, entry_type, amount, related_ref, reason from credit_ledger where product = $1 and environment = $2 order by id desc limit $3", [product, environment(), limit]);
  return r.rows.map((x) => ({ id: String(x.id), at: x.at as Date, account: x.account_ref as string, type: x.entry_type as string, amount: BigInt(x.amount), related: x.related_ref as string | null, reason: x.reason as string | null }));
}
