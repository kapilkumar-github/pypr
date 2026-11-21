import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db.ts";
import { audit, type Actor } from "./audit.ts";
import { burnTime, verifyPassword } from "./passwords.ts";
import { assertCan, can, canGlobal, canOpenApp, Forbidden, type Grant, type Permission } from "./rbac.ts";
import { environment } from "./env.ts";

/**
 * Admin sign-in and sessions (docs 6). Server-side sessions: the cookie holds a random token, the DB holds only
 * sha256(token + pepper). A session ends at 8 h, after 60 min idle, on sign-out, or when the admin is deactivated or their
 * roles or password change (session_version). Admins are a separate population from any product's customers.
 */
export const SESSION_COOKIE = "pypr_admin_session";
const ABSOLUTE_MS = 8 * 3600_000, IDLE_MS = 60 * 60_000;
const WINDOW = "15 minutes", MAX_PER_EMAIL = 5, MAX_PER_IP = 30;

const pepper = () => {
  const p = process.env.PYPR_ADMIN_SESSION_PEPPER;
  if (!p || p.length < 32) throw new Error("PYPR_ADMIN_SESSION_PEPPER must be set (32+ chars)");
  return p;
};
const sessionId = (token: string) => crypto.createHash("sha256").update(token + pepper()).digest("hex");

export async function requestMeta(): Promise<{ ip: string | null; userAgent: string | null }> {
  const h = await headers();
  return { ip: (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim() || null, userAgent: h.get("user-agent") };
}

export type SignInResult = { ok: true } | { ok: false; error: string };
const GENERIC = "Email or password is wrong, or the account is not active.";

export async function signIn(emailIn: string, password: string): Promise<SignInResult> {
  const email = emailIn.trim().toLowerCase().slice(0, 200);
  const meta = await requestMeta();
  const anon: Actor = { id: null, email, ...meta };
  const q = db();
  const ipFails = meta.ip ? Number((await q.query(`select count(*) n from login_attempts where ip = $1 and not ok and at > now() - interval '${WINDOW}'`, [meta.ip])).rows[0].n) : 0;
  // failures since the last success, inside the window
  const emailFails = Number((await q.query(
    `select count(*) n from login_attempts where email = $1 and not ok and at > now() - interval '${WINDOW}'
       and at > coalesce((select max(at) from login_attempts where email = $1 and ok), 'epoch')`, [email])).rows[0].n);
  if (ipFails >= MAX_PER_IP || emailFails >= MAX_PER_EMAIL) {
    burnTime(password);
    await q.query("insert into login_attempts (email, ip, ok) values ($1, $2, false)", [email, meta.ip]);
    if (emailFails === MAX_PER_EMAIL || ipFails === MAX_PER_IP) await audit(anon, { action: "admin.locked", targetType: "admin", targetId: email, after: { emailFails, ipFails } });
    return { ok: false, error: "Too many attempts. Wait 15 minutes and try again." };
  }
  const r = await q.query("select id, email, password_hash, status, session_version from admin_users where email = $1", [email]);
  const u = r.rows[0];
  const ok = u ? verifyPassword(password, u.password_hash) && u.status === "active" : (burnTime(password), false);
  await q.query("insert into login_attempts (email, ip, ok) values ($1, $2, $3)", [email, meta.ip, ok]);
  if (!ok) {
    await audit(anon, { action: "admin.login_failed", targetType: "admin", targetId: email, after: { reason: !u ? "no such admin" : u.status !== "active" ? "deactivated" : "wrong password" } });
    return { ok: false, error: GENERIC };
  }
  const token = crypto.randomBytes(32).toString("base64url");
  const id = sessionId(token);
  await q.query("insert into admin_sessions (id, admin_id, version, expires_at, ip, user_agent) values ($1, $2, $3, now() + $4 * interval '1 millisecond', $5, $6)",
    [id, u.id, u.session_version, ABSOLUTE_MS, meta.ip, meta.userAgent?.slice(0, 300) ?? null]);
  await q.query("update admin_users set last_login_at = now() where id = $1", [u.id]);
  await audit({ id: u.id, email: u.email, sessionId: id, ...meta }, { action: "admin.login", targetType: "admin", targetId: u.id });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "strict", secure: environment() !== "development", path: "/", maxAge: ABSOLUTE_MS / 1000 });
  return { ok: true };
}

export interface Session {
  id: string;
  admin: { id: string; email: string; name: string };
  grants: Grant[];
  ip: string | null;
  userAgent: string | null;
}

/** The current admin, or null. Memoised per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const id = sessionId(token);
  const r = await db().query(
    `select s.id, s.last_seen_at, u.id uid, u.email, u.name from admin_sessions s join admin_users u on u.id = s.admin_id
      where s.id = $1 and s.revoked_at is null and s.expires_at > now() and s.last_seen_at > now() - $2 * interval '1 millisecond'
        and u.status = 'active' and s.version = u.session_version`, [id, IDLE_MS]);
  const row = r.rows[0];
  if (!row) return null;
  if (Date.now() - new Date(row.last_seen_at).getTime() > 60_000) await db().query("update admin_sessions set last_seen_at = now() where id = $1", [id]);
  const g = await db().query(
    `select a.role_id, a.product_scope, r.permissions from admin_role_assignments a join admin_roles r on r.id = a.role_id where a.admin_id = $1`, [row.uid]);
  const meta = await requestMeta();
  return { id, admin: { id: row.uid, email: row.email, name: row.name }, grants: g.rows.map((x) => ({ roleId: x.role_id, permissions: x.permissions, scope: x.product_scope })), ...meta };
});

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/signin");
  return s;
}
export const actorOf = (s: Session): Actor => ({ id: s.admin.id, email: s.admin.email, sessionId: s.id, ip: s.ip, userAgent: s.userAgent });

/** Page guard: signed in and allowed, else the shared "not allowed" page (never a silent empty page). */
export async function requirePermission(perm: Permission, appId?: string): Promise<Session> {
  const s = await requireSession();
  if (!can(s.grants, perm, appId)) redirect(`/forbidden?need=${encodeURIComponent(perm)}${appId ? `&app=${appId}` : ""}`);
  return s;
}
export async function requireGlobal(perm: Permission): Promise<Session> {
  const s = await requireSession();
  if (!canGlobal(s.grants, perm)) redirect(`/forbidden?need=${encodeURIComponent(perm)}&scope=global`);
  return s;
}
export async function requireApp(appId: string, required: Permission[] = []): Promise<Session> {
  const s = await requireSession();
  if (!canOpenApp(s.grants, appId, required)) redirect(`/forbidden?app=${appId}`);
  return s;
}
/** For server actions and route handlers: throws Forbidden instead of redirecting. */
export async function sessionFor(perm: Permission, appId?: string): Promise<Session> {
  const s = await getSession();
  if (!s) throw new Forbidden("signed-in");
  assertCan(s.grants, perm, appId);
  return s;
}

export async function signOut(): Promise<void> {
  const s = await getSession();
  const jar = await cookies();
  if (s) {
    await db().query("update admin_sessions set revoked_at = now() where id = $1", [s.id]);
    await audit(actorOf(s), { action: "admin.logout", targetType: "admin", targetId: s.admin.id });
  }
  jar.delete(SESSION_COOKIE);
}

/** Audit "opened a product" once per session per product (docs 12: product access). */
export async function noteProductOpen(s: Session, appId: string): Promise<void> {
  const seen = await db().query("select 1 from audit_events where action = 'product.open' and session_id = $1 and product = $2 limit 1", [s.id.slice(0, 12), appId]);
  if (!seen.rowCount) await audit(actorOf(s), { action: "product.open", product: appId, targetType: "product", targetId: appId });
}
