"use server";

import { revalidatePath } from "next/cache";
import { actorOf, sessionFor } from "@/lib/auth.ts";
import { audit } from "@/lib/audit.ts";
import { tx } from "@/lib/db.ts";
import { checkHighRisk } from "@/lib/rbac.ts";
import { environment } from "@/lib/env.ts";
import { APPLICATIONS } from "@/registry/applications";

type S = { ok: boolean; message: string | null };

/** Deactivate, reactivate, end sessions, or set a role. Each ends the admin's sessions (session_version) and is audited. */
export async function adminAction(adminId: string, _p: S, f: FormData): Promise<S> {
  const s = await sessionFor("admins.manage");
  const reason = String(f.get("reason") ?? ""), op = String(f.get("op") ?? "");
  const bad = checkHighRisk({ reason, confirm: String(f.get("confirm") ?? "") }, environment(), "admins");
  if (bad) return { ok: false, message: bad };
  if (adminId === s.admin.id && op !== "revoke") return { ok: false, message: "You can't change your own access. Ask another super admin." };
  try {
    return await tx(async (c) => {
      const before = (await c.query("select email, status from admin_users where id = $1 for update", [adminId])).rows[0];
      if (!before) return { ok: false, message: "No such admin." };
      if (op === "deactivate" || op === "reactivate") {
        const status = op === "deactivate" ? "deactivated" : "active";
        if (op === "deactivate") {
          const supers = Number((await c.query("select count(*) n from admin_users u join admin_role_assignments a on a.admin_id = u.id where a.role_id = 'super_admin' and u.status = 'active' and u.id <> $1", [adminId])).rows[0].n);
          if (!supers) return { ok: false, message: "This is the last active super admin." };
        }
        await c.query("update admin_users set status = $2, deactivated_at = case when $2 = 'active' then null else now() end, session_version = session_version + 1 where id = $1", [adminId, status]);
        await audit(actorOf(s), { action: `admin.${op}`, targetType: "admin", targetId: adminId, before: { status: before.status }, after: { status }, reason }, c);
      } else if (op === "revoke") {
        await c.query("update admin_users set session_version = session_version + 1 where id = $1", [adminId]);
        await audit(actorOf(s), { action: "admin.sessions_revoked", targetType: "admin", targetId: adminId, reason }, c);
      } else if (op === "role") {
        const role = String(f.get("role") ?? ""), scopeIn = f.getAll("scope").map(String);
        const scope = scopeIn.includes("*") || !scopeIn.length ? ["*"] : scopeIn.filter((x) => APPLICATIONS.some((a) => a.id === x));
        const ok = (await c.query("select 1 from admin_roles where id = $1", [role])).rowCount;
        if (!ok) return { ok: false, message: "Pick a role." };
        const prev = (await c.query("select role_id, product_scope from admin_role_assignments where admin_id = $1", [adminId])).rows;
        await c.query("delete from admin_role_assignments where admin_id = $1", [adminId]);
        await c.query("insert into admin_role_assignments (admin_id, role_id, product_scope) values ($1, $2, $3)", [adminId, role, scope]);
        await c.query("update admin_users set session_version = session_version + 1 where id = $1", [adminId]);
        await audit(actorOf(s), { action: "admin.role_set", targetType: "admin", targetId: adminId, before: prev, after: { role, scope }, reason }, c);
      } else return { ok: false, message: "Unknown action." };
      revalidatePath("/administrators");
      return { ok: true, message: "Done. Their open sessions have ended." };
    });
  } catch (e) { return { ok: false, message: (e as Error).message }; }
}
