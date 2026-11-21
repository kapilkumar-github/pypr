// Provision an administrator (there is no sign-up). The password comes from PYPR_ADMIN_PASSWORD, never the command line.
// Usage: PYPR_ADMIN_PASSWORD='…' pnpm admin:create --email you@pypr.work --name "Your Name" --role super_admin [--scope pyprmotion,pyprapply]
// An existing email gets its password reset (all its sessions end) and the role added.
import { parseArgs } from "node:util";
import { db, loadEnv } from "../src/lib/db.ts";
import { hashPassword, passwordProblem } from "../src/lib/passwords.ts";
import { audit } from "../src/lib/audit.ts";

loadEnv();
const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "read_only_analyst" }, scope: { type: "string", default: "*" } } });
const email = values.email?.trim().toLowerCase();
const pw = process.env.PYPR_ADMIN_PASSWORD ?? "";
if (!email || !/^[^@\s]+@[^@\s]+$/.test(email)) { console.error("--email is required"); process.exit(1); }
const problem = passwordProblem(pw);
if (problem) { console.error(`PYPR_ADMIN_PASSWORD: ${problem}`); process.exit(1); }
const q = db();
const role = (await q.query("select id from pypr_admin.admin_roles where id = $1", [values.role])).rows[0];
if (!role) { console.error(`Unknown role ${values.role}. Roles: ${(await q.query("select id from pypr_admin.admin_roles")).rows.map((r) => r.id).join(", ")}`); process.exit(1); }
const scope = values.scope === "*" ? ["*"] : values.scope!.split(",").map((s) => s.trim()).filter(Boolean);
const r = await q.query(
  `insert into pypr_admin.admin_users (email, name, password_hash) values ($1, $2, $3)
   on conflict (email) do update set password_hash = excluded.password_hash, session_version = pypr_admin.admin_users.session_version + 1, status = 'active', deactivated_at = null
   returning id, (xmax = 0) as created`, [email, values.name?.trim() || email, hashPassword(pw)]);
const { id, created } = r.rows[0];
await q.query(`insert into pypr_admin.admin_role_assignments (admin_id, role_id, product_scope) values ($1, $2, $3)
  on conflict (admin_id, role_id) do update set product_scope = excluded.product_scope`, [id, values.role, scope]);
await q.query("set search_path = pypr_admin");
await audit({ id: null, email: "cli:create-admin" }, { action: created ? "admin.create" : "admin.reset", targetType: "admin", targetId: id, after: { email, role: values.role, scope } });
console.log(`${created ? "Created" : "Updated"} ${email} as ${values.role} (${scope.join(",")}).`);
await q.end();
