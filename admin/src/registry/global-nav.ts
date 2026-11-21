import type { Permission } from "@/lib/rbac.ts";

/** Global (Pypr-wide) navigation (docs 6). `needs` explains an honest empty state for sections without a data source yet. */
export interface GlobalNavItem { href: string; label: string; permission: Permission; group: "Portfolio" | "Customers" | "Money" | "Operations" | "Admin"; needs?: string }
export const GLOBAL_NAV: GlobalNavItem[] = [
  { href: "/", label: "Overview", permission: "portfolio.view", group: "Portfolio" },
  { href: "/apps", label: "Applications", permission: "portfolio.view", group: "Portfolio" },
  { href: "/users", label: "Users", permission: "users.view", group: "Customers", needs: "Customer identity across products (docs 7). No product sends customer records to the admin yet." },
  { href: "/organizations", label: "Organizations", permission: "users.view", group: "Customers", needs: "Organizations (docs 7). No product has organizations yet." },
  { href: "/subscriptions", label: "Subscriptions", permission: "finance.view", group: "Money", needs: "A billing provider. No product sells subscriptions yet." },
  { href: "/revenue", label: "Revenue", permission: "finance.view", group: "Money", needs: "A billing provider and invoices. No product takes payments yet." },
  { href: "/costs", label: "Costs", permission: "finance.view", group: "Money" },
  { href: "/support", label: "Support", permission: "users.view", group: "Operations", needs: "A support inbox or ticket source." },
  { href: "/system-health", label: "System Health", permission: "portfolio.view", group: "Operations" },
  { href: "/alerts", label: "Alerts", permission: "portfolio.view", group: "Operations", needs: "An alert engine (Phase 2). Product warnings show on the Overview meanwhile." },
  { href: "/administrators", label: "Administrators", permission: "admins.manage", group: "Admin" },
  { href: "/audit", label: "Audit Log", permission: "audit.view", group: "Admin" },
  { href: "/settings", label: "Settings", permission: "settings.manage", group: "Admin", needs: "Admin settings (time zone, retention). Defaults apply: UTC, keep everything." },
];
