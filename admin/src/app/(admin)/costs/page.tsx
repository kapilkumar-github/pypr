import Link from "next/link";
import { requireGlobal } from "@/lib/auth.ts";
import { formatMicros, sumMicros } from "@/lib/money.ts";
import { costTotals, dailyCost, syncState } from "@/lib/reports.ts";
import { APPLICATIONS } from "@/registry/applications";
import { fmtDate, fmtInt, Metric, MetricGrid, PageHeader, Panel, State } from "@/components/ui";
import { CostBars, DailyColumns } from "@/components/charts";

export const metadata = { title: "Costs" };

/** Pypr-wide internal cost (finance.view across every product). This environment only. */
export default async function Costs() {
  await requireGlobal("finance.view");
  const [totals, daily, sync] = await Promise.all([costTotals(), dailyCost(null, 30), syncState()]);
  const month = sumMicros(totals.map((t) => t.month));
  return (
    <>
      <PageHeader title="Costs" scope="Global" sub="Internal cost of running the products (AI providers, rendering). Customer revenue and credits are separate."
        actions={<Link className="btn" href="/costs/pricing">Pricing registry</Link>} />
      <MetricGrid cols={4}>
        <Metric label="Today" m={{ value: formatMicros(sumMicros(totals.map((t) => t.today))) }} />
        <Metric label="This month" m={{ value: formatMicros(month) }} />
        <Metric label="All time" m={{ value: formatMicros(sumMicros(totals.map((t) => t.total))), hint: `${fmtInt(totals.reduce((n, t) => n + t.events, 0))} events` }} />
        <Metric label="Unpriced events" m={{ value: fmtInt(totals.reduce((n, t) => n + t.unpriced, 0)), hint: "no actual charge and no registry price" }} />
      </MetricGrid>
      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <Panel title="Per day, all products (30 days)">{daily.length ? <DailyColumns data={daily} /> : <State kind="empty">No spend in the last 30 days.</State>}</Panel>
        <Panel title="This month by product">
          <CostBars rows={APPLICATIONS.map((a) => { const t = totals.find((x) => x.product === a.id); return { key: a.id, label: a.name, cost: t?.month ?? 0n, sub: t ? undefined : a.adapter ? "no events" : "not connected" }; })} />
        </Panel>
      </div>
      <Panel className="mt-4" title="Ledger sync" flush>
        <table className="data"><thead><tr><th>Product</th><th>Last success</th><th>Last run</th><th className="r">Events</th><th>Error</th></tr></thead>
          <tbody>{APPLICATIONS.map((a) => { const s = sync.find((x) => x.product === a.id); return (
            <tr key={a.id}><td><Link className="hover:underline" href={`${a.route}/costs`}>{a.name}</Link></td><td className="num text-muted">{s ? fmtDate(s.lastOkAt) : a.adapter ? "never" : "not connected"}</td><td className="num text-muted">{fmtDate(s?.lastRunAt)}</td><td className="num r">{fmtInt(s?.events ?? 0)}</td><td className="text-danger">{s?.lastError ?? ""}</td></tr>); })}</tbody>
        </table>
      </Panel>
    </>
  );
}
