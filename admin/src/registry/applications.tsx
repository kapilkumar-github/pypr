import { Briefcase, Clapperboard, LayoutDashboard } from "lucide-react";
import type { AdminApplication, AppMeta } from "./types.ts";
import type { Grant } from "@/lib/rbac.ts";
import { canOpenApp } from "@/lib/rbac.ts";
import { hrefFor } from "@/lib/switcher.ts";
import { CONNECTIONS } from "./connections.ts";
import { PendingDashboard } from "@/apps/shared/PendingDashboard";
import { AuditSection } from "@/apps/shared/AuditSection";
import * as motion from "@/apps/pyprmotion";

/**
 * The application registry (docs 4). Adding a product = one entry here (+ its components and, for live data, its Admin
 * API in CONNECTIONS). The shell, switcher, navigation, permissions and ledger need no change.
 */
export const APPLICATIONS: AdminApplication[] = [
  {
    id: "pyprmotion",
    name: "PyprMotion",
    description: "AI video creation: series, videos, models, generation costs, publishing.",
    icon: Clapperboard,
    accentColor: "var(--motion)",
    status: "beta",
    route: "/apps/pyprmotion",
    permissions: [],
    adapter: CONNECTIONS.pyprmotion,
    dashboardComponent: motion.Overview,
    navigation: [
      { section: "", label: "Overview" },
      { section: "users", label: "Users", permission: "users.view", needs: "Customer accounts. Motion runs as one studio today (the Admin API reports a user count only)." },
      { section: "organizations", label: "Organizations", permission: "users.view", needs: "Organizations. Motion has one studio." },
      { section: "series", label: "Series" },
      { section: "videos", label: "Videos" },
      { section: "generation-jobs", label: "Generation Jobs" },
      { section: "scenes", label: "Scenes and Assets", needs: "Scene ids on cost rows and an asset listing in the Admin API." },
      { section: "providers", label: "Providers", permission: "finance.view" },
      { section: "models", label: "Models", permission: "finance.view" },
      { section: "costs", label: "Cost Intelligence", permission: "finance.view" },
      { section: "credits", label: "Credits", permission: "finance.view" },
      { section: "subscriptions", label: "Subscriptions", permission: "finance.view", needs: "Billing. Motion's credits and plans are display only." },
      { section: "publishing", label: "Publishing", needs: "Publish targets and YouTube results in the Admin API." },
      { section: "rendering", label: "Rendering", needs: "Render timings per job (rendering seconds already appear in Cost Intelligence)." },
      { section: "storage", label: "Storage", needs: "Storage size per video in the Admin API." },
      { section: "alerts", label: "Alerts", needs: "The alert engine (Phase 2). Warnings show on the Overview." },
      { section: "settings", label: "Settings", permission: "settings.manage", needs: "Product settings through the Admin API (Phase 2)." },
      { section: "audit", label: "Audit Log", permission: "audit.view" },
    ],
    sections: {
      series: motion.Series, videos: motion.Videos, "generation-jobs": motion.Jobs, providers: motion.Providers, models: motion.Models,
      costs: motion.Costs, credits: motion.Credits, audit: AuditSection,
    },
  },
  {
    id: "pyprapply",
    name: "PyprApply",
    description: "Careers: resumes, job tracking, interview preparation.",
    icon: Briefcase,
    accentColor: "var(--apply)",
    status: "beta",
    route: "/apps/pyprapply",
    permissions: [],
    dashboardComponent: (p) => <PendingDashboard {...p} tiles={["Total users", "Resumes created", "Applications tracked", "Interviews completed", "AI usage", "Active subscriptions", "Revenue", "Internal AI cost", "Failed processing jobs"]} />,
    navigation: [
      { section: "", label: "Overview" },
      ...["Users", "Organizations", "Resumes", "Job Applications", "Job Tracker", "Interviews", "Question Bank", "AI Usage", "Subscriptions", "Credits", "Support", "Alerts", "Settings"]
        .map((label) => ({ section: label.toLowerCase().replace(/ /g, "-"), label, needs: "PyprApply's Admin API (/api/admin/v1). Not built in the Apply repo yet." })),
      { section: "audit", label: "Audit Log", permission: "audit.view" },
    ],
    sections: { audit: AuditSection },
  },
  {
    id: "pyprboard",
    name: "PyprBoard",
    description: "Dashboards, datasets and data sources.",
    icon: LayoutDashboard,
    accentColor: "var(--board)",
    status: "beta",
    route: "/apps/pyprboard",
    permissions: [],
    dashboardComponent: (p) => <PendingDashboard {...p} tiles={["Dashboards created", "Active dashboards", "Connected data sources", "Query executions", "Query failures", "Storage usage", "AI usage", "Active subscriptions", "Revenue", "Infrastructure cost"]} />,
    navigation: [
      { section: "", label: "Overview" },
      ...["Users", "Organizations", "Dashboards", "Datasets", "Data Sources", "Queries", "AI Usage", "Sharing", "Subscriptions", "Storage", "Alerts", "Settings"]
        .map((label) => ({ section: label.toLowerCase().replace(/ /g, "-"), label, needs: "PyprBoard's Admin API (/api/admin/v1). Not built in the Board repo yet." })),
      { section: "audit", label: "Audit Log", permission: "audit.view" },
    ],
    sections: { audit: AuditSection },
  },
];

export const appById = (id: string) => APPLICATIONS.find((a) => a.id === id) ?? null;

/** The products this admin may open, as plain data for client components (icon pre-rendered). */
export function appsFor(grants: Grant[], last: Record<string, string> = {}): AppMeta[] {
  return APPLICATIONS.filter((a) => canOpenApp(grants, a.id, a.permissions)).map((a) => {
    const sections = a.navigation.filter((n) => n.section).map((n) => ({ section: n.section, label: n.label }));
    return {
      id: a.id, name: a.name, description: a.description, accentColor: a.accentColor, status: a.status, route: a.route,
      icon: <a.icon className="size-4" aria-hidden />, sections, href: hrefFor({ id: a.id, route: a.route, sections: sections.map((s) => s.section) }, last),
    };
  });
}
