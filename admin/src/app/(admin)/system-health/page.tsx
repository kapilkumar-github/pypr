import Link from "next/link";
import { requirePermission } from "@/lib/auth.ts";
import { canOpenApp } from "@/lib/rbac.ts";
import { db } from "@/lib/db.ts";
import { summaries } from "@/lib/portfolio.ts";
import { syncState } from "@/lib/reports.ts";
import { APPLICATIONS } from "@/registry/applications";
import { Badge, fmtDate, PageHeader, Panel } from "@/components/ui";

export const metadata = { title: "System health" };

async function pingDb() {
  const t0 = performance.now();
  const dbOk = await db().query("select 1").then(() => true, () => false);
  return { dbOk, dbMs: Math.round(performance.now() - t0) };
}

/** What the admin can check itself: its database, each product's Admin API, and the cost sync. */
export default async function Health() {
  const s = await requirePermission("portfolio.view");
  const apps = APPLICATIONS.filter((a) => canOpenApp(s.grants, a.id));
  const { dbOk, dbMs } = await pingDb();
  const [sum, sync] = await Promise.all([summaries(apps.map((a) => a.id)), syncState()]);
  return (
    <>
      <PageHeader title="System health" sub="Checks the admin can run itself. Product uptime and queues come from each product's Admin API." />
      <Panel flush>
        <table className="data"><thead><tr><th>Component</th><th>State</th><th>Detail</th></tr></thead>
          <tbody>
            <tr><td>Admin database</td><td>{dbOk ? <Badge tone="ok">ok</Badge> : <Badge tone="danger">down</Badge>}</td><td className="num text-muted">{dbMs} ms</td></tr>
            {apps.map((a) => { const r = sum[a.id], y = sync.find((x) => x.product === a.id); return (
              <tr key={a.id}><td><Link className="hover:underline" href={a.route}>{a.name}</Link> Admin API</td>
                <td>{r.state === "ok" ? <Badge tone="ok">ok</Badge> : r.state === "not_connected" ? <Badge>not connected</Badge> : <Badge tone="danger">unreachable</Badge>}</td>
                <td className="text-muted">{r.state === "ok" ? `answered at ${fmtDate(r.data.generatedAt)}; cost sync ${y?.lastOkAt ? fmtDate(y.lastOkAt) : "never"}${y?.lastError ? ` (last error: ${y.lastError})` : ""}` : r.message}</td></tr>); })}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
