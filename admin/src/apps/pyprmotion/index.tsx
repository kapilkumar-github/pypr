import Link from "next/link";
import type { AppContext } from "@/registry/types.ts";
import { can } from "@/lib/rbac.ts";
import { environment } from "@/lib/env.ts";
import { formatMicros, sumMicros } from "@/lib/money.ts";
import { effectiveCost } from "@/lib/pricing-calc.ts";
import { listPrices } from "@/lib/pricing.ts";
import { accountBalance, recentCredits } from "@/lib/credits.ts";
import { breakdown, costByVideo, costTotals, dailyCost, rangeOf, RANGES, syncState, videoEvents, type Breakdown } from "@/lib/reports.ts";
import { Badge, fmtDate, fmtInt, fmtMs, fmtPct, Metric, MetricGrid, PageHeader, Pager, Panel, State, Tabs, withParam, type MetricState } from "@/components/ui";
import { CostBars, DailyColumns } from "@/components/charts";
import { RiskForm } from "@/components/RiskForm";
import { motionGet, opLabel, OPERATIONS, type MotionSeries, type MotionVideo, type MotionVideoDetail } from "./api";
import { adjustCreditsAction, retryVideoAction } from "./actions";

const APP = "pyprmotion";
const ACCENT = "var(--motion)";
const crumbs = (ctx: AppContext, extra: { href: string; label: string }[] = []) => [{ href: ctx.app.route, label: ctx.app.name }, ...extra];
const JOB_TONE = { failed: "danger", held: "warn", running: "brand", queued: "neutral", review: "neutral", idle: "neutral", done: "ok" } as const;
const JOB_TEXT = { failed: "Failed", held: "Held", running: "Running", queued: "Queued", review: "Waiting for review", idle: "Idle", done: "Done" } as const;

function Unreachable({ r }: { r: { state: string; message?: string } }) {
  return <State kind={r.state === "not_connected" ? "not_connected" : "unavailable"}>{r.message}</State>;
}

// ── Overview ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function Overview({ ctx }: { ctx: AppContext }) {
  const fin = can(ctx.session.grants, "finance.view", APP);
  const [sum, totals, ops, daily, sync, perVideo] = await Promise.all([
    motionGet<{ users: { total: number | null } | null; counts: Record<string, number>; jobs: Record<string, number>; warnings: string[]; generatedAt: string }>("/summary", 60_000),
    fin ? costTotals(APP) : Promise.resolve([]),
    fin ? breakdown(APP, "operation", { range: "30d" }) : Promise.resolve([] as Breakdown[]),
    fin ? dailyCost(APP, 30) : Promise.resolve([]),
    syncState(APP),
    fin ? breakdown(APP, "video", { range: "30d" }) : Promise.resolve([] as Breakdown[]),
  ]);
  const t = totals[0];
  const d = sum.state === "ok" ? sum.data : null;
  const live = (v: number | undefined, hint?: string): MetricState => (d ? { value: fmtInt(v ?? 0), hint } : { na: sum.state === "not_connected" ? "not_connected" : "unavailable" });
  const money = (v: bigint | undefined, hint?: string): MetricState => (fin ? { value: formatMicros(v ?? 0n), hint } : { na: "no_permission" });
  const videos30 = perVideo.filter((v) => v.key !== "–");
  const costed = videos30.length;
  const month = t?.month ?? 0n;
  const m: [string, MetricState][] = [
    ["Users", d?.users?.total != null ? { value: fmtInt(d.users.total), hint: "studio accounts" } : live(undefined)],
    ["Series", live(d?.counts.series)],
    ["Videos", live(d?.counts.videos, d ? `${d.counts.long} long · ${d.counts.shorts} shorts · ${d.counts.posts} posts` : undefined)],
    ["Published", live(d?.counts.published)],
    ["Scheduled", live(d?.counts.scheduled)],
    ["Waiting for review", live(d?.jobs.review)],
    ["Queued or running", live(d ? (d.jobs.queued ?? 0) + (d.jobs.running ?? 0) : undefined)],
    ["Failed", live(d?.jobs.failed, d?.jobs.held ? `${d.jobs.held} held by spending limit` : undefined)],
    ["AI + render cost today", money(t?.today)],
    ["AI + render cost this month", money(month)],
    ["Cost per video (30 days)", fin ? (costed ? { value: formatMicros(sumMicros(videos30.map((v) => v.cost)) / BigInt(costed)), hint: `average over ${costed} videos with spend` } : { value: "–", hint: "no spend yet" }) : { na: "no_permission" }],
    ["Revenue", { na: "not_available", why: "Motion takes no payments yet." }],
  ];
  const s = sync[0];
  return (
    <>
      <PageHeader title="PyprMotion overview" scope="Product" sub={ctx.app.description} />
      <MetricGrid cols={6}>{m.map(([l, v]) => <Metric key={l} label={l} m={v} accent={ACCENT} />)}</MetricGrid>
      <p className="mt-2 text-[12px] text-faint">
        Live counts from Motion{d ? ` at ${fmtDate(d.generatedAt)}` : ""}. Costs from the ledger, {s?.lastOkAt ? `synced ${fmtDate(s.lastOkAt)}` : "never synced"}
        {t ? ` · ${fmtInt(t.actual)} of ${fmtInt(t.events)} events carry the provider's actual charge, ${fmtInt(t.unpriced)} could not be priced` : ""}.
      </p>
      {s?.lastError && <p role="alert" className="mt-1 text-[12px] text-danger">Last sync failed: {s.lastError}</p>}
      {d?.warnings.map((w) => <p key={w} className="mt-1 text-[12px] text-warn">{w}</p>)}
      {sum.state !== "ok" && <div className="mt-4"><Unreachable r={sum} /></div>}
      {fin && (
        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <Panel title="Cost per day (30 days)">{daily.length ? <DailyColumns data={daily} color={ACCENT} /> : <State kind="empty">No spend in the last 30 days.</State>}</Panel>
          <Panel title="Where the money goes (30 days)" actions={<Link className="text-[12px] text-muted hover:text-foreground" href={`${ctx.app.route}/costs`}>Cost intelligence</Link>}>
            {ops.length ? <CostBars rows={ops.map((o) => ({ key: o.key, label: opLabel(o.key), cost: o.cost, sub: `${fmtInt(o.events)} calls` }))} /> : <State kind="empty">No spend in the last 30 days.</State>}
          </Panel>
        </div>
      )}
    </>
  );
}

// ── Series ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function Series({ ctx }: { ctx: AppContext }) {
  const r = await motionGet<{ rows: MotionSeries[] }>("/series", 30_000);
  return (
    <>
      <PageHeader title="Series" scope="Product" crumbs={crumbs(ctx)} />
      {r.state !== "ok" ? <Unreachable r={r} /> : r.data.rows.length === 0 ? <State kind="empty">No series yet.</State> : (
        <Panel flush>
          <div className="overflow-x-auto"><table className="data">
            <thead><tr><th>Series</th><th>Style</th><th>State</th><th>Autopilot</th><th className="r">Videos</th><th className="r">Published</th><th className="r">Failed</th><th>Created</th></tr></thead>
            <tbody>{r.data.rows.map((x) => (
              <tr key={x.id}>
                <td><Link className="hover:underline" href={`${ctx.app.route}/videos?series=${x.id}`}>{x.title}</Link><div className="font-mono text-[11px] text-faint">{x.id}</div></td>
                <td className="text-muted">{x.style}</td><td><Badge>{x.status}</Badge></td><td>{x.autopilot ? <Badge tone="warn">on</Badge> : <span className="text-faint">off</span>}</td>
                <td className="num r">{x.videos}</td><td className="num r">{x.published}</td><td className="num r">{x.failed ? <span className="text-danger">{x.failed}</span> : 0}</td>
                <td className="num text-muted">{fmtDate(x.createdAt, false)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </Panel>
      )}
    </>
  );
}

// ── Videos (list and detail) ─────────────────────────────────────────────────────────────────────────────────────────
export async function Videos({ ctx }: { ctx: AppContext }) {
  if (ctx.params[1]) return <VideoDetail ctx={ctx} id={ctx.params[1]} />;
  const sp = ctx.search, page = Math.max(1, Number(sp.page) || 1), size = 25;
  const q = new URLSearchParams({ page: String(page), size: String(size) });
  for (const k of ["q", "status", "format", "series"] as const) if (sp[k]) q.set(k, sp[k]!);
  const fin = can(ctx.session.grants, "finance.view", APP);
  const [r, costs] = await Promise.all([motionGet<{ total: number; rows: MotionVideo[] }>(`/videos?${q}`), fin ? costByVideo(APP) : Promise.resolve(new Map())]);
  const base = `${ctx.app.route}/videos`;
  return (
    <>
      <PageHeader title="Videos" scope="Product" crumbs={crumbs(ctx)} sub={sp.series ? <>Series <span className="font-mono">{sp.series}</span> · <Link className="underline" href={withParam(base, sp, "series", null)}>clear</Link></> : undefined} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <form action={base} className="flex gap-2">
          {Object.entries(sp).filter(([k, v]) => v && k !== "q" && k !== "page").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Title or id" aria-label="Search videos" className="input !w-56" />
          <button className="btn" type="submit">Search</button>
        </form>
        <Tabs base={base} search={sp} param="status" value={sp.status ?? ""} options={[{ id: "", label: "All" }, { id: "review", label: "Review" }, { id: "queued", label: "Queued" }, { id: "running", label: "Running" }, { id: "failed", label: "Failed" }]} />
        <Tabs base={base} search={sp} param="format" value={sp.format ?? ""} options={[{ id: "", label: "Any format" }, { id: "long", label: "Long" }, { id: "short", label: "Short" }, { id: "post", label: "Post" }]} />
      </div>
      {r.state !== "ok" ? <Unreachable r={r} /> : (
        <Panel flush>
          {r.data.rows.length ? (
            <div className="overflow-x-auto"><table className="data">
              <thead><tr><th>Video</th><th>Series</th><th>Format</th><th>Status</th><th>Job</th><th>Created</th>{fin && <th className="r">Cost</th>}{fin && <th className="r">Calls</th>}</tr></thead>
              <tbody>{r.data.rows.map((v) => {
                const c = costs.get(v.id);
                return (
                  <tr key={v.id}>
                    <td className="max-w-80"><Link className="hover:underline" href={`${base}/${v.id}`}>{v.title}</Link><div className="truncate font-mono text-[11px] text-faint">{v.id}</div></td>
                    <td className="text-muted">{v.series?.title ?? <span className="text-faint">standalone</span>}</td>
                    <td className="text-muted">{v.format}</td>
                    <td>{v.statusLabel}</td>
                    <td><Badge tone={JOB_TONE[v.job]}>{JOB_TEXT[v.job]}</Badge></td>
                    <td className="num whitespace-nowrap text-muted">{fmtDate(v.createdAt, false)}</td>
                    {fin && <td className="num r">{c ? formatMicros(c.cost) : <span className="text-faint">–</span>}</td>}
                    {fin && <td className="num r text-muted">{c ? fmtInt(c.events) : "–"}</td>}
                  </tr>
                );
              })}</tbody>
            </table></div>
          ) : <div className="p-3"><State kind="empty">No videos match these filters.</State></div>}
          <Pager base={base} search={sp} page={page} size={size} total={r.data.total} />
        </Panel>
      )}
    </>
  );
}

async function VideoDetail({ ctx, id }: { ctx: AppContext; id: string }) {
  const fin = can(ctx.session.grants, "finance.view", APP);
  const [r, events] = await Promise.all([motionGet<MotionVideoDetail>(`/videos/${encodeURIComponent(id)}`), fin ? videoEvents(APP, id) : Promise.resolve([])]);
  const base = `${ctx.app.route}/videos`;
  if (r.state !== "ok") return <><PageHeader title={id} scope="Product" crumbs={crumbs(ctx, [{ href: base, label: "Videos" }])} /><Unreachable r={r} /></>;
  const v = r.data;
  const rows = events.map((e) => ({ e, eff: effectiveCost(e.reported, e.reportedIsEstimate, e.estimated) }));
  const total = sumMicros(rows.map((x) => x.eff.micros));
  const byOp = OPERATIONS.map((o) => {
    const xs = rows.filter((x) => x.e.operation === o.id);
    return { ...o, cost: sumMicros(xs.map((x) => x.eff.micros)), n: xs.length, failed: xs.filter((x) => !["ok", "unknown"].includes(x.e.status)).length, retries: xs.filter((x) => (x.e.attempt ?? 1) > 1).length };
  }).filter((o) => o.n);
  const other = rows.filter((x) => !OPERATIONS.some((o) => o.id === x.e.operation));
  const canRetry = v.failed && can(ctx.session.grants, "jobs.retry", APP);
  const BASIS = { actual: "actual", registry: "registry estimate", product_estimate: "product estimate", none: "unpriced" } as const;
  return (
    <>
      <PageHeader title={v.title} scope="Product" crumbs={crumbs(ctx, [{ href: base, label: "Videos" }])}
        sub={<span className="flex flex-wrap items-center gap-2"><span className="font-mono text-[12px]">{v.id}</span><Badge>{v.format}</Badge><Badge>v{v.version}</Badge><span>{v.statusLabel}</span><Badge tone={JOB_TONE[v.job]}>{JOB_TEXT[v.job]}</Badge>{v.series && <Link className="underline" href={`${base}?series=${v.series.id}`}>{v.series.title}</Link>}</span>} />
      {v.error && <p role="alert" className="mb-4 rounded-md border border-danger/40 px-3 py-2 text-danger">{v.error}</p>}
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-4">
          {fin ? (
            <>
              <MetricGrid cols={4}>
                <Metric label="Total cost" accent={ACCENT} m={{ value: formatMicros(total), hint: "all versions, all attempts" }} />
                <Metric label="Provider calls" m={{ value: fmtInt(rows.length) }} />
                <Metric label="Failed or retried" m={{ value: `${fmtInt(rows.filter((x) => !["ok", "unknown"].includes(x.e.status)).length)} / ${fmtInt(rows.filter((x) => (x.e.attempt ?? 1) > 1).length)}` }} />
                <Metric label="Actual vs estimated" m={{ value: `${fmtInt(rows.filter((x) => x.eff.basis === "actual").length)} / ${fmtInt(rows.filter((x) => x.eff.basis !== "actual").length)}`, hint: "calls billed / calls estimated" }} />
              </MetricGrid>
              <Panel title="Cost waterfall by pipeline step">
                {byOp.length || other.length ? <CostBars color={ACCENT} rows={[...byOp.map((o) => ({ key: o.id, label: o.label, cost: o.cost, sub: `${o.n} calls${o.failed ? ` · ${o.failed} failed` : ""}${o.retries ? ` · ${o.retries} retries` : ""}` })),
                  ...(other.length ? [{ key: "other", label: "Other", cost: sumMicros(other.map((x) => x.eff.micros)), sub: `${other.length} calls` }] : [])]} /> : <State kind="empty">No cost events for this video yet. Run a sync if it was built recently.</State>}
              </Panel>
              <Panel flush title="Provider requests">
                {rows.length ? (
                  <div className="overflow-x-auto"><table className="data">
                    <thead><tr><th>When</th><th>Step</th><th>Provider · model</th><th>Request</th><th className="r">Try</th><th>Status</th><th className="r">In</th><th className="r">Out</th><th className="r">Time</th><th className="r">Cost</th><th>Basis</th></tr></thead>
                    <tbody>{rows.map(({ e, eff }) => (
                      <tr key={e.id} id={`req-${e.id}`} className="target:bg-surface-2">
                        <td className="num whitespace-nowrap text-muted">{fmtDate(e.occurredAt)}</td>
                        <td>{opLabel(e.operation)}{e.sceneRef && <div className="font-mono text-[11px] text-faint">{e.sceneRef}</div>}</td>
                        <td className="whitespace-nowrap">{e.provider}<div className="font-mono text-[11px] text-faint">{e.model ?? "–"}</div></td>
                        <td className="max-w-40 truncate font-mono text-[11px] text-muted" title={e.requestId ?? ""}>{e.requestId ?? "–"}</td>
                        <td className="num r">{e.attempt ?? "–"}</td>
                        <td>{e.status === "ok" ? <span className="text-ok">ok</span> : e.status === "unknown" ? <span className="text-faint">unknown</span> : <span className="text-danger" title={e.failureReason ?? ""}>{e.status}</span>}</td>
                        <td className="num r text-muted">{e.inputUnits?.toLocaleString("en-US") ?? "–"}</td>
                        <td className="num r text-muted">{e.outputUnits?.toLocaleString("en-US") ?? (e.renderSeconds != null ? `${e.renderSeconds}s` : "–")}</td>
                        <td className="num r text-muted">{fmtMs(e.latencyMs)}</td>
                        <td className="num r">{formatMicros(eff.micros)}</td>
                        <td className="whitespace-nowrap text-[12px] text-muted" title={e.pricingVersionId ? `pricing version #${e.pricingVersionId}` : undefined}>{BASIS[eff.basis]}{eff.basis === "registry" && e.pricingVersionId ? ` #${e.pricingVersionId}` : ""}</td>
                      </tr>
                    ))}</tbody>
                  </table></div>
                ) : <div className="p-3"><State kind="empty">No provider requests recorded.</State></div>}
              </Panel>
            </>
          ) : <State kind="forbidden">Costs need the finance permission for PyprMotion.</State>}
        </div>
        <div className="space-y-4">
          {canRetry && (
            <Panel title="Retry the failed step">
              <RiskForm action={retryVideoAction.bind(null, v.id)} label="Retry" production={environment() === "production"} confirmWord={APP} />
            </Panel>
          )}
          <Panel title="Status history" flush>
            <ol className="divide-y divide-border">{[...v.history].reverse().map((h, i) => (
              <li key={i} className="px-3 py-2"><div className="flex justify-between gap-2"><span className="font-mono text-[12px]">{h.status}</span><span className="num text-[12px] text-faint">{fmtDate(h.at)}</span></div>{h.note && <div className="text-[12px] text-muted">{h.note}</div>}</li>
            ))}</ol>
          </Panel>
          <Panel title={`Scenes (${v.scenes.length})`} flush>
            {v.scenes.length ? <ul className="divide-y divide-border">{v.scenes.map((s) => <li key={s.id} className="flex justify-between gap-2 px-3 py-1.5"><span className="truncate">{s.heading ?? s.id}</span><span className="font-mono text-[11px] text-muted">{s.state ?? s.status ?? "–"}</span></li>)}</ul> : <p className="p-3 text-muted">No scenes yet.</p>}
          </Panel>
          {v.published && <Panel title="Published"><p>{fmtDate(v.published.at)}</p>{v.published.url && <a className="underline" href={v.published.url} target="_blank" rel="noreferrer">{v.published.url}</a>}</Panel>}
        </div>
      </div>
    </>
  );
}

// ── Generation jobs ──────────────────────────────────────────────────────────────────────────────────────────────────
export async function Jobs({ ctx }: { ctx: AppContext }) {
  const status = ctx.search.status ?? "";
  const r = await motionGet<{ rows: MotionVideo[] }>(`/jobs${status ? `?status=${encodeURIComponent(status)}` : ""}`);
  const base = `${ctx.app.route}/generation-jobs`;
  return (
    <>
      <PageHeader title="Generation jobs" scope="Product" crumbs={crumbs(ctx)} sub="Steps that are queued, running, waiting for review, failed or held." />
      <div className="mb-3"><Tabs base={base} search={ctx.search} param="status" value={status} options={[{ id: "", label: "All open" }, { id: "running", label: "Running" }, { id: "queued", label: "Queued" }, { id: "review", label: "Review" }, { id: "failed", label: "Failed" }, { id: "held", label: "Held" }]} /></div>
      {r.state !== "ok" ? <Unreachable r={r} /> : r.data.rows.length === 0 ? <State kind="empty">No open jobs.</State> : (
        <Panel flush><div className="overflow-x-auto"><table className="data">
          <thead><tr><th>Video</th><th>Step</th><th>Status</th><th>Job</th><th>Error</th><th>Created</th></tr></thead>
          <tbody>{r.data.rows.map((v) => (
            <tr key={v.id}>
              <td className="max-w-80"><Link className="hover:underline" href={`${ctx.app.route}/videos/${v.id}`}>{v.title}</Link></td>
              <td className="text-muted">{v.stage}</td><td>{v.statusLabel}</td><td><Badge tone={JOB_TONE[v.job]}>{JOB_TEXT[v.job]}</Badge></td>
              <td className="max-w-72 truncate text-danger" title={v.error ?? ""}>{v.error ?? ""}</td>
              <td className="num whitespace-nowrap text-muted">{fmtDate(v.createdAt, false)}</td>
            </tr>
          ))}</tbody>
        </table></div></Panel>
      )}
    </>
  );
}

// ── Cost intelligence, providers, models ─────────────────────────────────────────────────────────────────────────────
function BreakdownTable({ rows, keyLabel, label = (k) => k, href }: { rows: Breakdown[]; keyLabel: string; label?: (k: string) => string; href?: (k: string) => string | null }) {
  const total = sumMicros(rows.map((r) => r.cost));
  if (!rows.length) return <div className="p-3"><State kind="empty">No cost events in this range.</State></div>;
  return (
    <div className="overflow-x-auto"><table className="data">
      <thead><tr><th>{keyLabel}</th><th className="r">Calls</th><th className="r">Failed</th><th className="r">Retries</th><th className="r">Median time</th><th className="r">Videos</th><th className="r">Actual</th><th className="r">Estimated</th><th className="r">Cost</th><th className="r">Share</th></tr></thead>
      <tbody>{rows.map((r) => { const h = href?.(r.key); return (
        <tr key={r.key}>
          <td>{h ? <Link className="hover:underline" href={h}>{label(r.key)}</Link> : label(r.key)}{r.label2 && <div className="text-[11px] text-faint">{r.label2}</div>}</td>
          <td className="num r">{fmtInt(r.events)}</td><td className={`num r ${r.failures ? "text-danger" : "text-muted"}`}>{fmtInt(r.failures)}</td><td className="num r text-muted">{fmtInt(r.retries)}</td>
          <td className="num r text-muted">{fmtMs(r.p50Ms)}</td><td className="num r text-muted">{fmtInt(r.videos)}</td>
          <td className="num r text-muted">{formatMicros(r.actual)}</td><td className="num r text-muted">{formatMicros(r.estimated)}</td>
          <td className="num r">{formatMicros(r.cost)}</td><td className="num r text-muted">{total > 0n ? fmtPct(Number((r.cost * 10000n) / total) / 10000) : "–"}</td>
        </tr>); })}</tbody>
      <tfoot><tr><td className="font-medium">Total</td><td className="num r">{fmtInt(rows.reduce((n, r) => n + r.events, 0))}</td><td colSpan={7} /><td className="num r font-medium">{formatMicros(total)}</td></tr></tfoot>
    </table></div>
  );
}

export async function Costs({ ctx }: { ctx: AppContext }) {
  const sp = ctx.search, range = rangeOf(sp.range);
  const by = (["operation", "provider", "model", "day", "video"] as const).find((x) => x === sp.by) ?? "operation";
  const rows = await breakdown(APP, by, { range, provider: sp.provider, model: sp.model, operation: sp.operation });
  const base = `${ctx.app.route}/costs`;
  const filters = (["provider", "model", "operation"] as const).filter((k) => sp[k]);
  return (
    <>
      <PageHeader title="Cost intelligence" scope="Product" crumbs={crumbs(ctx)} sub="Internal cost of making videos: provider charges and render time. Not what customers pay." />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs base={base} search={sp} param="range" value={range} options={RANGES} />
        <Tabs base={base} search={sp} param="by" value={by} options={[{ id: "operation", label: "Step" }, { id: "provider", label: "Provider" }, { id: "model", label: "Model" }, { id: "day", label: "Day" }, { id: "video", label: "Video" }]} />
        {filters.map((k) => <Link key={k} href={withParam(base, sp, k, null)} className="btn !h-7 text-[12px]">{k}: {sp[k]} ✕</Link>)}
      </div>
      <Panel flush>
        <BreakdownTable rows={rows} keyLabel={{ operation: "Step", provider: "Provider", model: "Provider · model", day: "Day (UTC)", video: "Video" }[by]}
          label={by === "operation" ? opLabel : undefined}
          href={(k) => by === "video" ? (k !== "–" ? `${ctx.app.route}/videos/${k}` : null) : by === "operation" ? withParam(base, sp, "operation", k) : by === "provider" ? withParam(base, sp, "provider", k) : null} />
      </Panel>
      <p className="mt-2 text-[12px] text-faint">Cost = the provider&apos;s actual charge when it reported one, else the pricing registry&apos;s estimate for the version in force at the time, else Motion&apos;s own estimate. Claude CLI figures are list-price equivalents.</p>
    </>
  );
}

export async function Providers({ ctx }: { ctx: AppContext }) {
  const range = rangeOf(ctx.search.range);
  const rows = await breakdown(APP, "provider", { range });
  return (
    <>
      <PageHeader title="Providers" scope="Product" crumbs={crumbs(ctx)} sub="AI and compute providers Motion called, from the cost ledger." />
      <div className="mb-3"><Tabs base={`${ctx.app.route}/providers`} search={ctx.search} param="range" value={range} options={RANGES} /></div>
      <Panel flush><BreakdownTable rows={rows} keyLabel="Provider" href={(k) => `${ctx.app.route}/costs?by=model&provider=${encodeURIComponent(k)}&range=${range}`} /></Panel>
      <p className="mt-2 text-[12px] text-faint">Provider credentials and routing are managed inside Motion (Settings &gt; AI &amp; models); the admin does not hold or show keys.</p>
    </>
  );
}

export async function Models({ ctx }: { ctx: AppContext }) {
  const range = rangeOf(ctx.search.range);
  const [rows, prices] = await Promise.all([breakdown(APP, "model", { range }), listPrices()]);
  const priced = (k: string) => { const [p, m] = k.split(" · "); return prices.some((x) => x.provider === p && x.model === m && x.active); };
  return (
    <>
      <PageHeader title="Models" scope="Product" crumbs={crumbs(ctx)} sub="Usage and cost per model. A model without a pricing version is costed from Motion's own figure." />
      <div className="mb-3 flex items-center gap-2"><Tabs base={`${ctx.app.route}/models`} search={ctx.search} param="range" value={range} options={RANGES} /><Link className="btn !h-7 text-[12px]" href="/costs/pricing">Pricing registry</Link></div>
      <Panel flush><BreakdownTable rows={rows} keyLabel="Provider · model" label={(k) => `${k}${priced(k) ? "" : "  (no registry price)"}`} /></Panel>
    </>
  );
}

// ── Credits ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function Credits({ ctx }: { ctx: AppContext }) {
  const [rows, studio] = await Promise.all([recentCredits(APP, 50), accountBalance(APP, "studio")]);
  const adjust = can(ctx.session.grants, "credits.adjust", APP);
  return (
    <>
      <PageHeader title="Credits" scope="Product" crumbs={crumbs(ctx)} sub="Customer credits: what customers spend. Kept apart from internal cost. Append-only; whole credits only." />
      <p className="mb-4 rounded-md border border-border px-3 py-2 text-muted">Motion shows credit estimates but does not charge credits yet, so this ledger holds only admin grants and adjustments. Reservations and charges arrive when Motion bills jobs.</p>
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <MetricGrid cols={3}>
            <Metric label="studio: available" accent={ACCENT} m={{ value: studio.available.toLocaleString("en-US") }} />
            <Metric label="studio: reserved" m={{ value: studio.reserved.toLocaleString("en-US") }} />
            <Metric label="Ledger entries" m={{ value: fmtInt(rows.length), hint: "latest 50" }} />
          </MetricGrid>
          <Panel flush title="Ledger">
            {rows.length ? <div className="overflow-x-auto"><table className="data">
              <thead><tr><th>When</th><th>Account</th><th>Entry</th><th className="r">Credits</th><th>Related</th><th>Reason</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.id}><td className="num whitespace-nowrap text-muted">{fmtDate(r.at)}</td><td className="font-mono text-[12px]">{r.account}</td><td>{r.type}</td><td className={`num r ${r.amount < 0n ? "text-danger" : "text-ok"}`}>{r.amount > 0n ? "+" : ""}{r.amount.toLocaleString("en-US")}</td><td className="font-mono text-[11px] text-muted">{r.related ?? "–"}</td><td className="text-muted">{r.reason ?? "–"}</td></tr>)}</tbody>
            </table></div> : <div className="p-3"><State kind="empty">No credit entries yet.</State></div>}
          </Panel>
        </div>
        {adjust && (
          <Panel title="Grant or adjust credits">
            <RiskForm action={adjustCreditsAction} label="Record" production={environment() === "production"} confirmWord={APP} resetKey={crypto.randomUUID()}>
              <div className="grid grid-cols-2 gap-2">
                <label className="col-span-2 space-y-1"><span className="text-[12px] text-muted">Account</span><input name="account" defaultValue="studio" required className="input" /></label>
                <label className="space-y-1"><span className="text-[12px] text-muted">Entry</span><select name="type" className="input" defaultValue="grant"><option value="grant">Grant (+)</option><option value="refund">Refund (+)</option><option value="adjust">Adjust (±)</option></select></label>
                <label className="space-y-1"><span className="text-[12px] text-muted">Credits</span><input name="amount" inputMode="numeric" pattern="-?\d+" required className="input num" /></label>
              </div>
            </RiskForm>
          </Panel>
        )}
      </div>
    </>
  );
}
