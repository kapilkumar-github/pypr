import { requireGlobal } from "@/lib/auth.ts";
import { db } from "@/lib/db.ts";
import { environment } from "@/lib/env.ts";
import { APPLICATIONS } from "@/registry/applications";
import { Badge, fmtDate, PageHeader, Panel } from "@/components/ui";
import { RiskForm } from "@/components/RiskForm";
import { PERMISSIONS } from "@/lib/rbac.ts";
import { adminAction } from "./actions";

export const metadata = { title: "Administrators" };

export default async function Administrators() {
  const s = await requireGlobal("admins.manage");
  const [admins, roles] = await Promise.all([
    db().query(`select u.id, u.email, u.name, u.status, u.last_login_at, u.created_at, u.mfa is not null mfa,
        coalesce(json_agg(json_build_object('role', a.role_id, 'scope', a.product_scope)) filter (where a.role_id is not null), '[]') grants,
        (select count(*) from admin_sessions x where x.admin_id = u.id and x.revoked_at is null and x.expires_at > now() and x.version = u.session_version) sessions
      from admin_users u left join admin_role_assignments a on a.admin_id = u.id group by u.id order by u.created_at`),
    db().query("select id, name, description, permissions from admin_roles order by array_length(permissions, 1) desc"),
  ]);
  const prod = environment() === "production";
  return (
    <>
      <PageHeader title="Administrators" scope="Global" sub={<>Admins are provisioned from the terminal: <code className="font-mono text-[12px]">PYPR_ADMIN_PASSWORD=… pnpm admin:create --email … --role …</code>. There is no sign-up.</>} />
      <div className="space-y-3">
        {admins.rows.map((a) => (
          <Panel key={a.id} title={<span id={a.id} className="flex flex-wrap items-center gap-2">{a.name}<span className="font-normal text-muted">{a.email}</span>{a.status === "active" ? <Badge tone="ok">active</Badge> : <Badge tone="danger">deactivated</Badge>}{a.id === s.admin.id && <Badge>you</Badge>}{!a.mfa && <Badge>MFA not set</Badge>}</span>}>
            <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
              <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-[12px]">
                <dt className="text-muted">Roles</dt><dd>{(a.grants as { role: string; scope: string[] }[]).map((g) => <span key={g.role} className="mr-2"><span className="font-mono">{g.role}</span> <span className="text-muted">({g.scope.join(", ")})</span></span>)}</dd>
                <dt className="text-muted">Open sessions</dt><dd className="num">{a.sessions}</dd>
                <dt className="text-muted">Last sign-in</dt><dd className="num">{fmtDate(a.last_login_at)}</dd>
                <dt className="text-muted">Created</dt><dd className="num">{fmtDate(a.created_at)}</dd>
              </dl>
              <details>
                <summary className="cursor-pointer text-muted">Change access</summary>
                <div className="mt-2">
                  <RiskForm action={adminAction.bind(null, a.id)} label="Apply" production={prod} confirmWord="admins" danger>
                    <label className="block space-y-1"><span className="text-[12px] text-muted">Action</span>
                      <select name="op" className="input" defaultValue="revoke"><option value="revoke">End all sessions</option><option value="role">Set role (below)</option>{a.status === "active" ? <option value="deactivate">Deactivate</option> : <option value="reactivate">Reactivate</option>}</select></label>
                    <label className="block space-y-1"><span className="text-[12px] text-muted">Role</span><select name="role" className="input" defaultValue={(a.grants as { role: string }[])[0]?.role}>{roles.rows.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
                    <fieldset className="flex flex-wrap gap-3 text-[12px]"><legend className="mb-1 text-muted">Products</legend>
                      {[{ id: "*", name: "All" }, ...APPLICATIONS].map((p) => <label key={p.id} className="flex items-center gap-1"><input type="checkbox" name="scope" value={p.id} defaultChecked={p.id === "*"} />{p.name}</label>)}</fieldset>
                  </RiskForm>
                </div>
              </details>
            </div>
          </Panel>
        ))}
      </div>
      <Panel className="mt-6" title="Permission matrix" flush>
        <div className="overflow-x-auto"><table className="data">
          <thead><tr><th>Permission</th>{roles.rows.map((r) => <th key={r.id} className="text-center" title={r.description}>{r.name}</th>)}</tr></thead>
          <tbody>{PERMISSIONS.map((p) => <tr key={p}><td className="font-mono text-[12px]">{p}</td>{roles.rows.map((r) => <td key={r.id} className="text-center">{(r.permissions as string[]).includes(p) ? <span aria-label="yes">●</span> : <span className="text-faint" aria-label="no">·</span>}</td>)}</tr>)}</tbody>
        </table></div>
      </Panel>
    </>
  );
}
