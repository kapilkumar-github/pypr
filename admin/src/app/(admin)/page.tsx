import Link from "next/link";
import { Suspense } from "react";
import { requirePermission } from "@/lib/auth.ts";
import { can, canGlobal, canOpenApp } from "@/lib/rbac.ts";
import { costTotals, syncState } from "@/lib/reports.ts";
import { summaries } from "@/lib/portfolio.ts";
import { listAudit } from "@/lib/audit.ts";
import { formatMicros, sumMicros } from "@/lib/money.ts";
import { APPLICATIONS } from "@/registry/applications";
import { Badge, fmtDate, fmtInt, Metric, MetricGrid, PageHeader, Panel, State, type MetricState } from "@/components/ui";
import { SyncButton } from "@/components/SyncButton";
import { syncNowAction } from "./sync-action";

export const metadata = { title: "Overview" };
const NA_BILLING = { na: "not_available", why: "No product takes payments yet." } as const;

/** Portfolio overview (docs 6). Global totals need a grant covering every product; cards show only products in scope. */
export default async function Portfolio() {
  const s = await requirePermission("portfolio.view");
  const global = canGlobal(s.grants, "portfolio.view");
  return (
    <>
      <PageHeader title="Overview" scope="Global" sub="Every Pypr product in this environment."
        actions={canGlobal(s.grants, "costs.sync") ? <SyncButton action={syncNowAction} /> : undefined} />
      <Suspense fallback={<Skeleton rows={2} />}>
        {global ? <Totals finance={canGlobal(s.grants, "finance.view")} /> : <p className="mb-5 text-muted">Portfolio totals are shown to admins whose role covers every product.</p>}
      </Suspense>
      <h2 className="mb-2 mt-6 text-[13px] font-medium">Applications</h2>
      <Suspense fallback={<Skeleton rows={1} />}>
        <Cards grants={s.grants} />
      </Suspense>
      {canGlobal(s.grants, "audit.view") && (
        <div className="mt-6"><Suspense fallback={<Skeleton rows={1} />}><Activity /></Suspense></div>
      )}
    </>
  );
}

async function Totals({ finance }: { finance: boolean }) {
  const [sum, costs, sync] = await Promise.all([summaries(), costTotals(), syncState()]);
  const ok = Object.values(sum).flatMap((r) => (r.state === "ok" ? [r.data] : []));
  const connected = ok.length, total = APPLICATIONS.length;
  const users = ok.map((x) => x.users?.total).filter((x): x is number => typeof x === "number");
  const failed = ok.reduce((n, x) => n + (x.jobs?.failed ?? 0), 0);
  const warnings = ok.reduce((n, x) => n + x.warnings.length, 0);
  const cost = (k: "today" | "month") => (finance ? { value: formatMicros(sumMicros(costs.map((c) => c[k]))), hint: costs.length ? "internal provider + infrastructure" : "no cost events yet" } : { na: "no_permission" as const });
  const lastSync = sync.map((x) => x.lastOkAt).filter(Boolean).sort().at(-1);
  const m: [string, MetricState][] = [
    ["Total users", users.length ? { value: fmtInt(users.reduce((a, b) => a + b, 0)), hint: `${connected} of ${total} products connected; not de-duplicated` } : { na: "not_connected" }],
    ["Active users", { na: "not_measured", why: "No product reports activity yet." }],
    ["New users", { na: "not_measured", why: "No product reports sign-up dates yet." }],
    ["Subscriptions", NA_BILLING], ["MRR", NA_BILLING], ["Usage revenue", NA_BILLING],
    ["AI + infra cost today", cost("today")], ["AI + infra cost this month", cost("month")],
    ["Gross profit", { na: "not_available", why: "Needs revenue." }], ["Gross margin", { na: "not_available", why: "Needs revenue." }],
    ["Failed jobs", connected ? { value: fmtInt(failed), hint: "steps waiting on Retry" } : { na: "not_connected" }],
    ["Warnings", connected ? { value: fmtInt(warnings), hint: "from product Admin APIs" } : { na: "not_connected" }],
  ];
  return (
    <>
      <MetricGrid cols={6}>{m.map(([l, v]) => <Metric key={l} label={l} m={v} />)}</MetricGrid>
      <p className="mt-2 text-[12px] text-faint">Costs from the ledger{lastSync ? `, last synced ${fmtDate(lastSync)}` : ", never synced"}. Revenue figures appear when a billing source is connected.</p>
    </>
  );
}

async function Cards({ grants }: { grants: Parameters<typeof can>[0] }) {
  const apps = APPLICATIONS.filter((a) => canOpenApp(grants, a.id, a.permissions));
  if (!apps.length) return <State kind="forbidden">No products are assigned to your role. Ask a super admin.</State>;
  const [sum, costs] = await Promise.all([summaries(apps.map((a) => a.id)), costTotals()]);
  return (
    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {apps.map((a) => {
        const r = sum[a.id];
        const c = costs.find((x) => x.product === a.id);
        const fin = can(grants, "finance.view", a.id);
        const d = r.state === "ok" ? r.data : null;
        const health = r.state === "ok" ? (d!.jobs.failed ? { t: "Needs attention", tone: "warn" as const } : { t: "Healthy", tone: "ok" as const }) : r.state === "not_connected" ? { t: "Not connected", tone: "neutral" as const } : { t: "Unreachable", tone: "danger" as const };
        const row = (label: string, v: string, faint = false) => <div className="flex justify-between gap-2 py-1"><dt className="text-muted">{label}</dt><dd className={`num ${faint ? "text-faint" : ""}`}>{v}</dd></div>;
        return (
          <li key={a.id} className="flex flex-col rounded-md border border-border bg-surface">
            <div className="flex items-start gap-2 border-b border-border p-3">
              <a.icon className="mt-0.5 size-4 shrink-0" aria-hidden style={{ color: a.accentColor }} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><h3 className="font-medium">{a.name}</h3><Badge>{a.status}</Badge></div>
                <p className="truncate text-[12px] text-muted">{a.description}</p>
              </div>
              <Badge tone={health.tone}>{health.t}</Badge>
            </div>
            <dl className="flex-1 px-3 py-2 text-[12px]">
              {row("Users", d?.users?.total != null ? fmtInt(d.users.total) : r.state === "ok" ? "Not reported" : "–", !d?.users)}
              {row("Active users (30 days)", d?.users?.active30d != null ? fmtInt(d.users.active30d) : "Not measured", true)}
              {row("Paid customers", "Not available", true)}
              {row("Revenue", "Not available", true)}
              {row("Internal cost this month", !fin ? "Hidden" : c ? formatMicros(c.month) : r.state === "not_connected" ? "–" : formatMicros(0n), !fin || !c)}
              {row("Gross margin", "Not available", true)}
              {row("Recent growth", "Not measured", true)}
            </dl>
            {(r.state !== "ok" || d!.warnings.length > 0) && (
              <div className="border-t border-border px-3 py-2 text-[12px]">
                {r.state !== "ok" ? <span className="text-muted">{r.message}</span> : d!.warnings.map((w) => <div key={w} className="text-warn">{w}</div>)}
              </div>
            )}
            <div className="border-t border-border p-2"><Link href={a.route} className="btn w-full justify-center">Open {a.name}</Link></div>
          </li>
        );
      })}
    </ul>
  );
}

async function Activity() {
  const { rows } = await listAudit({ size: 8 });
  return (
    <Panel title="Recent administrative activity" actions={<Link href="/audit" className="text-[12px] text-muted hover:text-foreground">Audit log</Link>} flush>
      {rows.length ? (
        <table className="data"><tbody>{rows.map((r) => (
          <tr key={r.id}><td className="num w-44 text-muted">{fmtDate(r.at)}</td><td className="font-mono text-[12px]">{r.action}</td><td className="text-muted">{r.adminEmail ?? "–"}</td><td className="text-muted">{r.product ?? ""}</td></tr>
        ))}</tbody></table>
      ) : <div className="p-3"><State kind="empty">No admin activity recorded yet.</State></div>}
    </Panel>
  );
}

function Skeleton({ rows = 1 }: { rows?: number }) {
  return <div aria-busy className="space-y-2">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-20 animate-pulse rounded-md bg-surface-2" />)}</div>;
}
