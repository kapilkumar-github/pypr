import type pg from "pg";
import { db } from "./db.ts";
import { environment } from "./env.ts";

/**
 * Immutable audit trail (docs 12). A DB trigger rejects UPDATE and DELETE on audit_events. Payloads are redacted before
 * they are stored: secrets, tokens, passwords and prompts never reach the log.
 */
const SECRET = /pass(word)?|secret|token|api[-_]?key|authorization|cookie|prompt|narration|hash/i;
export function redact(v: unknown, depth = 0): unknown {
  if (v === null || v === undefined) return v ?? null;
  if (typeof v === "string") return v.length > 500 ? `${v.slice(0, 500)}…` : v;
  if (typeof v === "bigint") return v.toString();
  if (typeof v !== "object") return v;
  if (depth > 4) return "[…]";
  if (Array.isArray(v)) return v.slice(0, 50).map((x) => redact(x, depth + 1));
  return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, SECRET.test(k) ? "[redacted]" : redact(x, depth + 1)]));
}

export interface Actor { id: string | null; email: string | null; sessionId?: string | null; ip?: string | null; userAgent?: string | null }
export interface AuditInput { action: string; product?: string | null; targetType?: string | null; targetId?: string | null; before?: unknown; after?: unknown; reason?: string | null }

export async function audit(actor: Actor, e: AuditInput, client: Pick<pg.PoolClient, "query"> = db()): Promise<void> {
  await client.query(
    `insert into audit_events (environment, admin_id, admin_email, action, product, target_type, target_id, before, after, reason, ip, user_agent, session_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [environment(), actor.id, actor.email, e.action, e.product ?? null, e.targetType ?? null, e.targetId ?? null,
      e.before === undefined ? null : JSON.stringify(redact(e.before)), e.after === undefined ? null : JSON.stringify(redact(e.after)),
      e.reason?.slice(0, 1000) ?? null, actor.ip?.slice(0, 80) ?? null, actor.userAgent?.slice(0, 300) ?? null, actor.sessionId ? actor.sessionId.slice(0, 12) : null],
  );
}

export interface AuditRow { id: string; at: string; adminEmail: string | null; action: string; product: string | null; targetType: string | null; targetId: string | null; before: unknown; after: unknown; reason: string | null; ip: string | null }
export async function listAudit(f: { product?: string; action?: string; page?: number; size?: number }): Promise<{ rows: AuditRow[]; total: number }> {
  const where = ["environment = $1"], args: unknown[] = [environment()];
  if (f.product) { args.push(f.product); where.push(`product = $${args.length}`); }
  if (f.action) { args.push(f.action); where.push(`action = $${args.length}`); }
  const size = Math.min(100, f.size ?? 50), page = Math.max(1, f.page ?? 1);
  const total = Number((await db().query(`select count(*) n from audit_events where ${where.join(" and ")}`, args)).rows[0].n);
  const r = await db().query(`select id, at, admin_email, action, product, target_type, target_id, before, after, reason, ip from audit_events where ${where.join(" and ")} order by at desc, id desc limit ${size} offset ${(page - 1) * size}`, args);
  return { total, rows: r.rows.map((x) => ({ id: String(x.id), at: x.at.toISOString(), adminEmail: x.admin_email, action: x.action, product: x.product, targetType: x.target_type, targetId: x.target_id, before: x.before, after: x.after, reason: x.reason, ip: x.ip })) };
}
