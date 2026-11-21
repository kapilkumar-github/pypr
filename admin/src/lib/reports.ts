import "server-only";
import { db } from "./db.ts";
import { environment } from "./env.ts";

/**
 * Reports over the cost ledger (docs 9, 13). Every query is scoped to this deployment's environment. Money comes back as
 * bigint micros. "cost" = the effective cost: actual when the provider reported it, else the registry estimate, else the
 * product's estimate (see pricing-calc effectiveCost; the SQL below is the same rule).
 */
const EFFECTIVE = "coalesce(case when not reported_is_estimate then reported_cost_micros end, estimated_cost_micros, reported_cost_micros)";
const b = (x: unknown) => (x === null || x === undefined ? null : BigInt(x as string));

export type Range = "today" | "7d" | "30d" | "90d" | "all";
export const RANGES: { id: Range; label: string }[] = [{ id: "today", label: "Today" }, { id: "7d", label: "7 days" }, { id: "30d", label: "30 days" }, { id: "90d", label: "90 days" }, { id: "all", label: "All time" }];
export const rangeOf = (s?: string): Range => (RANGES.some((r) => r.id === s) ? (s as Range) : "30d");
/** start of the range in UTC (the admin's time zone is UTC in Phase 1) */
function since(r: Range): string {
  if (r === "all") return "epoch";
  const d = new Date();
  if (r === "today") return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
  const days = r === "7d" ? 7 : r === "30d" ? 30 : 90;
  return new Date(d.getTime() - days * 86400_000).toISOString();
}

export async function syncState(product?: string) {
  const r = await db().query("select product, cursor, last_run_at, last_ok_at, last_error, events_total from sync_state where environment = $1" + (product ? " and product = $2" : ""), product ? [environment(), product] : [environment()]);
  return r.rows.map((x) => ({ product: x.product as string, lastRunAt: x.last_run_at as Date | null, lastOkAt: x.last_ok_at as Date | null, lastError: x.last_error as string | null, events: Number(x.events_total) }));
}

/** Cost today and this calendar month (UTC), per product. */
export async function costTotals(product?: string) {
  const r = await db().query(
    `select product,
       sum(${EFFECTIVE}) filter (where occurred_at >= date_trunc('day', now() at time zone 'UTC') at time zone 'UTC') as today,
       sum(${EFFECTIVE}) filter (where occurred_at >= date_trunc('month', now() at time zone 'UTC') at time zone 'UTC') as month,
       sum(${EFFECTIVE}) as total,
       count(*) filter (where status not in ('ok', 'unknown')) as failures,
       count(*) filter (where status <> 'unknown') as known,
       count(*) filter (where ${EFFECTIVE} is null) as unpriced,
       count(*) filter (where not reported_is_estimate and reported_cost_micros is not null) as actual,
       count(*) as events
     from cost_events where environment = $1 ${product ? "and product = $2" : ""} group by product`, product ? [environment(), product] : [environment()]);
  return r.rows.map((x) => ({ product: x.product as string, today: b(x.today) ?? 0n, month: b(x.month) ?? 0n, total: b(x.total) ?? 0n, failures: Number(x.failures), known: Number(x.known), unpriced: Number(x.unpriced), actual: Number(x.actual), events: Number(x.events) }));
}

export interface Breakdown { key: string; label2?: string; events: number; failures: number; retries: number; cost: bigint; estimated: bigint | null; actual: bigint | null; p50Ms: number | null; videos: number }
/** Group the ledger by operation | provider | model | day | video, within a range and optional filters. */
export async function breakdown(product: string, by: "operation" | "provider" | "model" | "day" | "video", f: { range: Range; provider?: string; model?: string; operation?: string }): Promise<Breakdown[]> {
  const key = by === "model" ? "provider || ' · ' || coalesce(model, '–')" : by === "day" ? "to_char(occurred_at at time zone 'UTC', 'YYYY-MM-DD')" : by === "video" ? "coalesce(video_ref, '–')" : by;
  const args: unknown[] = [environment(), product, since(f.range)];
  const where = ["environment = $1", "product = $2", "occurred_at >= $3"];
  for (const k of ["provider", "model", "operation"] as const) if (f[k]) { args.push(f[k]); where.push(`${k} = $${args.length}`); }
  const r = await db().query(
    `select ${key} k, ${by === "model" ? "string_agg(distinct operation, ', ')" : "null"} l2, count(*) events,
       count(*) filter (where status not in ('ok', 'unknown')) failures, count(*) filter (where attempt > 1) retries,
       coalesce(sum(${EFFECTIVE}), 0) cost, sum(estimated_cost_micros) est,
       sum(reported_cost_micros) filter (where not reported_is_estimate) act,
       percentile_cont(0.5) within group (order by latency_ms) p50, count(distinct video_ref) videos
     from cost_events where ${where.join(" and ")} group by 1 order by ${by === "day" ? "1 desc" : "cost desc, events desc"} limit 200`, args);
  return r.rows.map((x) => ({ key: x.k, label2: x.l2 ?? undefined, events: Number(x.events), failures: Number(x.failures), retries: Number(x.retries), cost: BigInt(x.cost), estimated: b(x.est), actual: b(x.act), p50Ms: x.p50 === null ? null : Math.round(Number(x.p50)), videos: Number(x.videos) }));
}

export interface CostEventRow {
  id: string; occurredAt: Date; operation: string; provider: string; model: string | null; modelVersion: string | null; requestId: string | null; attempt: number | null;
  status: string; failureReason: string | null; inputUnits: bigint | null; outputUnits: bigint | null; cachedUnits: bigint | null; images: number | null; renderSeconds: number | null;
  latencyMs: number | null; reported: bigint | null; reportedIsEstimate: boolean; estimated: bigint | null; pricingVersionId: number | null; currency: string;
  jobRef: string | null; videoRef: string | null; videoVersion: number | null; seriesRef: string | null; sceneRef: string | null; orgRef: string | null; userRef: string | null; meta: Record<string, unknown>;
}
const evRow = (x: Record<string, unknown>): CostEventRow => ({
  id: String(x.id), occurredAt: x.occurred_at as Date, operation: String(x.operation), provider: String(x.provider), model: (x.model as string) ?? null, modelVersion: (x.model_version as string) ?? null,
  requestId: (x.request_id as string) ?? null, attempt: (x.attempt as number) ?? null, status: String(x.status), failureReason: (x.failure_reason as string) ?? null,
  inputUnits: b(x.input_units), outputUnits: b(x.output_units), cachedUnits: b(x.cached_units), images: (x.images as number) ?? null,
  renderSeconds: x.render_seconds === null ? null : Number(x.render_seconds), latencyMs: (x.latency_ms as number) ?? null, reported: b(x.reported_cost_micros),
  reportedIsEstimate: !!x.reported_is_estimate, estimated: b(x.estimated_cost_micros), pricingVersionId: x.pricing_version_id === null ? null : Number(x.pricing_version_id),
  currency: String(x.currency), jobRef: (x.job_ref as string) ?? null, videoRef: (x.video_ref as string) ?? null, videoVersion: (x.video_version as number) ?? null,
  seriesRef: (x.series_ref as string) ?? null, sceneRef: (x.scene_ref as string) ?? null, orgRef: (x.org_ref as string) ?? null, userRef: (x.user_ref as string) ?? null, meta: (x.meta as Record<string, unknown>) ?? {},
});

/** Every cost event of one video, oldest first (the drill-down's leaves). */
export async function videoEvents(product: string, videoRef: string): Promise<CostEventRow[]> {
  return (await db().query("select * from cost_events where environment = $1 and product = $2 and video_ref = $3 order by occurred_at, id", [environment(), product, videoRef])).rows.map(evRow);
}
/** Cost per video (for the Videos list), keyed by video ref. */
export async function costByVideo(product: string): Promise<Map<string, { cost: bigint; events: number; failures: number }>> {
  const r = await db().query(`select video_ref, coalesce(sum(${EFFECTIVE}), 0) cost, count(*) events, count(*) filter (where status not in ('ok', 'unknown')) failures
    from cost_events where environment = $1 and product = $2 and video_ref is not null group by 1`, [environment(), product]);
  return new Map(r.rows.map((x) => [x.video_ref, { cost: BigInt(x.cost), events: Number(x.events), failures: Number(x.failures) }]));
}
/** Daily cost for a sparkline/columns chart (from the rollup view). */
export async function dailyCost(product: string | null, days = 30): Promise<{ day: string; cost: bigint }[]> {
  const r = await db().query(`select to_char(day, 'YYYY-MM-DD') d, sum(cost_micros) c from cost_daily where environment = $1 ${product ? "and product = $3" : ""} and day > (now() at time zone 'UTC')::date - $2::int group by 1 order by 1`,
    product ? [environment(), days, product] : [environment(), days]);
  return r.rows.map((x) => ({ day: x.d, cost: BigInt(x.c ?? 0) }));
}
/** Search provider requests by request id or video (global search). */
export async function findRequests(q: string, limit = 5) {
  const r = await db().query("select id, product, video_ref, request_id, operation, model from cost_events where environment = $1 and (request_id = $2 or video_ref ilike $3) order by occurred_at desc limit $4", [environment(), q, `%${q}%`, limit]);
  return r.rows.map((x) => ({ id: String(x.id), product: x.product as string, videoRef: x.video_ref as string | null, requestId: x.request_id as string | null, operation: x.operation as string, model: x.model as string | null }));
}
