import { db, tx } from "./db.ts";
import { environment } from "./env.ts";
import { toMicros } from "./money.ts";
import { estimate, priceFor } from "./pricing-calc.ts";
import { listPrices } from "./pricing.ts";
import { adapterGet } from "./adapter-client.ts";
import { CONNECTIONS } from "../registry/connections.ts";

/**
 * Pull new cost events from a product's Admin API into the append-only ledger (docs 3, 13). Incremental by cursor,
 * idempotent on (product, environment, source_id), priced with the version in force when the usage happened. Events
 * from another environment are refused, so test usage never lands in production totals.
 */
interface Dto {
  sourceId: string; occurredAt: string; environment: string; userRef: string | null; orgRef: string | null; seriesRef: string | null; videoRef: string | null;
  videoVersion: number | null; sceneRef: string | null; jobRef: string | null; operation: string; provider: string; model: string | null; modelVersion: string | null;
  requestId: string | null; attempt: number | null; status: string; failureReason: string | null; unitKind: string | null; inputUnits: number | null;
  outputUnits: number | null; cachedUnits: number | null; images: number | null; audioSeconds: number | null; videoSeconds: number | null;
  renderSeconds: number | null; storageBytes: number | null; latencyMs: number | null; reportedCost: string | null; reportedIsEstimate: boolean;
  currency: string; startedAt: string | null; completedAt: string | null; meta: Record<string, unknown>;
}
const big = (n: number | null) => (n === null || n === undefined || !Number.isFinite(n) ? null : BigInt(Math.round(n)));

export interface SyncResult { product: string; added: number; skipped: number; state: "ok" | "not_connected" | "unavailable" | "error"; message?: string }

export async function syncProduct(product: string): Promise<SyncResult> {
  const conn = CONNECTIONS[product];
  const env = environment();
  if (!conn) return { product, added: 0, skipped: 0, state: "not_connected", message: "No Admin API registered." };
  const st = (await db().query("select cursor from sync_state where product = $1 and environment = $2", [product, env])).rows[0];
  let cursor: string | null = st?.cursor ?? "0";
  let added = 0, skipped = 0;
  const prices = await listPrices();
  try {
    for (let page = 0; page < 200 && cursor !== null; page++) {
      const r = await adapterGet<{ events: Dto[]; next: string | null }>({ url: process.env[conn.urlEnv], token: process.env[conn.tokenEnv] }, `/cost-events?after=${encodeURIComponent(cursor)}&limit=500`, { timeoutMs: 20000 });
      if (r.state !== "ok") {
        await db().query(`insert into sync_state (product, environment, last_run_at, last_error) values ($1,$2,now(),$3)
          on conflict (product, environment) do update set last_run_at = now(), last_error = $3`, [product, env, r.message]);
        return { product, added, skipped, state: r.state, message: r.message };
      }
      const { events, next } = r.data;
      await tx(async (c) => {
        for (const e of events) {
          if (e.environment !== env) { skipped++; continue; }
          const occurredAt = new Date(e.occurredAt);
          const units = { provider: e.provider, model: e.model, operation: e.operation, occurredAt, unitKind: e.unitKind, inputUnits: big(e.inputUnits), outputUnits: big(e.outputUnits), cachedUnits: big(e.cachedUnits), images: e.images, renderSeconds: e.renderSeconds };
          const p = priceFor(prices, units);
          const est = p && p.currency === (e.currency || "USD") ? estimate(p, units) : null;
          const ins = await c.query(
            `insert into cost_events (product, environment, source_id, occurred_at, user_ref, org_ref, series_ref, video_ref, video_version, scene_ref, job_ref, operation, provider, model,
               model_version, request_id, attempt, status, failure_reason, unit_kind, input_units, output_units, cached_units, images, audio_seconds, video_seconds, render_seconds,
               storage_bytes, latency_ms, reported_cost_micros, reported_is_estimate, estimated_cost_micros, pricing_version_id, currency, started_at, completed_at, meta)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37)
             on conflict (product, environment, source_id) do nothing`,
            [product, env, e.sourceId, occurredAt, e.userRef, e.orgRef, e.seriesRef, e.videoRef, e.videoVersion, e.sceneRef, e.jobRef, e.operation, e.provider, e.model,
              e.modelVersion, e.requestId, e.attempt, e.status || "unknown", e.failureReason, e.unitKind, units.inputUnits, units.outputUnits, units.cachedUnits, e.images,
              e.audioSeconds, e.videoSeconds, e.renderSeconds, big(e.storageBytes), e.latencyMs === null ? null : Math.round(e.latencyMs), toMicros(e.reportedCost),
              !!e.reportedIsEstimate, est, est !== null ? p!.id : null, e.currency || "USD", e.startedAt, e.completedAt, JSON.stringify(e.meta ?? {})]);
          if (ins.rowCount) added++; else skipped++;
        }
        await c.query(`insert into sync_state (product, environment, cursor, last_run_at, last_ok_at, last_error, events_total) values ($1,$2,$3,now(),now(),null,$4)
          on conflict (product, environment) do update set cursor = $3, last_run_at = now(), last_ok_at = now(), last_error = null, events_total = sync_state.events_total + $4`,
          [product, env, next ?? String(Number(cursor) + events.length), events.length]);
      });
      cursor = next;
    }
    if (added) await db().query("refresh materialized view concurrently cost_daily");
    return { product, added, skipped, state: "ok" };
  } catch (e) {
    const msg = (e as Error).message.slice(0, 300);
    await db().query(`insert into sync_state (product, environment, last_run_at, last_error) values ($1,$2,now(),$3)
      on conflict (product, environment) do update set last_run_at = now(), last_error = $3`, [product, env, msg]).catch(() => undefined);
    return { product, added, skipped, state: "error", message: msg };
  }
}

export const connectedProducts = () => Object.keys(CONNECTIONS);
export async function syncAll(): Promise<SyncResult[]> {
  const out: SyncResult[] = [];
  for (const p of connectedProducts()) out.push(await syncProduct(p));
  return out;
}
