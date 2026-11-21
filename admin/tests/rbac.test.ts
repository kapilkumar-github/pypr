import { test } from "node:test";
import assert from "node:assert/strict";
import { assertCan, can, canGlobal, canOpenApp, checkHighRisk, Forbidden, type Grant } from "../src/lib/rbac.ts";

const ROLES: Record<string, string[]> = {
  super_admin: ["portfolio.view", "finance.view", "users.view", "subscriptions.modify", "credits.adjust", "jobs.retry", "providers.manage", "models.manage", "pricing.manage", "costs.sync", "admins.manage", "audit.view", "settings.manage"],
  finance_admin: ["portfolio.view", "finance.view", "subscriptions.modify", "credits.adjust", "pricing.manage", "costs.sync", "audit.view"],
  read_only_analyst: ["portfolio.view", "finance.view"],
  support_admin: ["portfolio.view", "users.view"],
};
const g = (role: string, scope = ["*"]): Grant => ({ roleId: role, permissions: ROLES[role], scope });

test("super admin can do everything everywhere", () => {
  assert.ok(can([g("super_admin")], "admins.manage"));
  assert.ok(canGlobal([g("super_admin")], "finance.view"));
  assert.ok(canOpenApp([g("super_admin")], "pyprmotion"));
});

test("product scope limits a grant to its products", () => {
  const a = [g("read_only_analyst", ["pyprapply"])];
  assert.ok(canOpenApp(a, "pyprapply"));
  assert.ok(!canOpenApp(a, "pyprmotion"));
  assert.ok(can(a, "finance.view", "pyprapply"));
  assert.ok(!can(a, "finance.view", "pyprmotion"));
});

test("global data needs a grant scoped to every product", () => {
  assert.ok(!canGlobal([g("finance_admin", ["pyprmotion", "pyprapply", "pyprboard"])], "finance.view"), "listing all products is not '*'");
  assert.ok(canGlobal([g("finance_admin")], "finance.view"));
});

test("read-only and support roles cannot change things", () => {
  for (const p of ["credits.adjust", "jobs.retry", "pricing.manage", "admins.manage", "settings.manage"] as const) {
    assert.ok(!can([g("read_only_analyst")], p), p);
    assert.ok(!can([g("support_admin")], p), p);
  }
  assert.ok(!can([g("support_admin")], "finance.view"));
});

test("grants add up; assertCan throws Forbidden", () => {
  const two = [g("support_admin", ["pyprboard"]), g("finance_admin", ["pyprmotion"])];
  assert.ok(can(two, "users.view", "pyprboard") && can(two, "credits.adjust", "pyprmotion"));
  assert.ok(!can(two, "credits.adjust", "pyprboard"));
  assert.throws(() => assertCan(two, "credits.adjust", "pyprboard"), Forbidden);
  assert.throws(() => assertCan([], "portfolio.view"), Forbidden);
});

test("high-risk actions need a reason, and a typed confirmation in production", () => {
  assert.match(checkHighRisk({ reason: "" }, "development", "pyprmotion")!, /reason/);
  assert.equal(checkHighRisk({ reason: "customer refund #42" }, "development", "pyprmotion"), null);
  assert.match(checkHighRisk({ reason: "customer refund #42" }, "production", "pyprmotion")!, /Type pyprmotion/);
  assert.equal(checkHighRisk({ reason: "customer refund #42", confirm: "pyprmotion" }, "production", "pyprmotion"), null);
});
