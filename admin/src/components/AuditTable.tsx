import { listAudit } from "@/lib/audit.ts";
import { Pager, Panel, State, fmtDate } from "./ui";

/** Audit rows, newest first. Before/after are already redacted when stored. */
export async function AuditTable({ base, search, product }: { base: string; search: Record<string, string | undefined>; product?: string }) {
  const page = Math.max(1, Number(search.page) || 1), size = 50;
  const { rows, total } = await listAudit({ product, action: search.action || undefined, page, size });
  return (
    <Panel flush title={search.action ? `Action: ${search.action}` : "All actions"}>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Product</th><th>Target</th><th>Reason</th><th>Change</th><th>IP</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}>
                <td className="num whitespace-nowrap text-muted">{fmtDate(r.at)}</td>
                <td className="whitespace-nowrap">{r.adminEmail ?? "–"}</td>
                <td><a className="font-mono text-[12px] hover:underline" href={`${base}?action=${encodeURIComponent(r.action)}`}>{r.action}</a></td>
                <td className="text-muted">{r.product ?? "–"}</td>
                <td className="max-w-48 truncate text-muted" title={r.targetId ?? ""}>{r.targetType ? `${r.targetType}${r.targetId ? `: ${r.targetId}` : ""}` : "–"}</td>
                <td className="max-w-56 text-muted">{r.reason ?? "–"}</td>
                <td className="max-w-80">{r.before || r.after ? (
                  <details><summary className="cursor-pointer text-muted">view</summary>
                    <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-surface-2 p-2 font-mono text-[11px]">{JSON.stringify({ before: r.before ?? undefined, after: r.after ?? undefined }, null, 1)}</pre>
                  </details>) : <span className="text-faint">–</span>}</td>
                <td className="num text-faint">{r.ip ?? "–"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="p-3"><State kind="empty">No audit entries match.</State></div>}
      <Pager base={base} search={search} page={page} size={size} total={total} />
    </Panel>
  );
}
