/**
 * Role-based access (docs section 11). Pure: the server loads an admin's grants and calls these; the UI only uses them to
 * hide what the server would refuse anyway.
 */
export const PERMISSIONS = [
  "portfolio.view", "finance.view", "users.view", "subscriptions.modify", "credits.adjust", "jobs.retry", "providers.manage",
  "models.manage", "pricing.manage", "costs.sync", "admins.manage", "audit.view", "settings.manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** One role assignment: its permissions and the products it covers ("*" = all). */
export interface Grant { roleId: string; permissions: string[]; scope: string[] }

const inScope = (g: Grant, appId?: string) => !appId || g.scope.includes("*") || g.scope.includes(appId);

/** Does any grant give `perm` (for `appId`, when the action is about one product)? */
export function can(grants: Grant[], perm: Permission, appId?: string): boolean {
  return grants.some((g) => g.permissions.includes(perm) && inScope(g, appId));
}

/** May the admin open this product's workspace at all? (portfolio.view in a grant whose scope includes it) */
export const canOpenApp = (grants: Grant[], appId: string, required: Permission[] = []) =>
  can(grants, "portfolio.view", appId) && required.every((p) => can(grants, p, appId));

/** Global (Pypr-wide) data needs a grant scoped to every product, so a product-scoped admin can't read portfolio totals. */
export const canGlobal = (grants: Grant[], perm: Permission) => grants.some((g) => g.permissions.includes(perm) && g.scope.includes("*"));

export class Forbidden extends Error {
  status = 403;
  perm: string;
  appId?: string;
  constructor(perm: string, appId?: string) { super(`Not allowed: ${perm}${appId ? ` on ${appId}` : ""}`); this.perm = perm; this.appId = appId; }
}
export function assertCan(grants: Grant[], perm: Permission, appId?: string) {
  if (!can(grants, perm, appId)) throw new Forbidden(perm, appId);
}

/** High-risk actions need a written reason (and a typed confirmation in production). */
export const HIGH_RISK = new Set(["credits.adjust", "jobs.retry", "pricing.manage", "admins.manage", "subscriptions.modify", "settings.manage"]);
export function checkHighRisk(input: { reason?: string | null; confirm?: string | null }, env: string, expected: string): string | null {
  if (!input.reason || input.reason.trim().length < 5) return "Write a reason (at least 5 characters).";
  if (env === "production" && (input.confirm ?? "").trim() !== expected) return `Type ${expected} to confirm in production.`;
  return null;
}
