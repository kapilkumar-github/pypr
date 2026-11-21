import type { ComponentType, ReactNode } from "react";
import type { Permission } from "@/lib/rbac.ts";
import type { Session } from "@/lib/auth.ts";

/** One navigation entry of a product workspace. `section` "" = the overview. */
export interface AdminNavigationItem {
  section: string;
  label: string;
  /** extra permission needed for this section (on top of opening the product) */
  permission?: Permission;
  /** what this section will need from the product when it is not built yet ("Not built yet" state) */
  needs?: string;
}

export type SearchParams = Record<string, string | undefined>;
export interface AppContext { app: AdminApplication; session: Session; params: string[]; search: SearchParams }

export interface AdminApplication {
  id: string;
  name: string;
  description: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean; style?: import("react").CSSProperties }>;
  /** CSS color token (--apply, --board, --motion): context and status only, never large fills */
  accentColor: string;
  status: "active" | "beta" | "maintenance";
  route: string;
  permissions: Permission[];
  navigation: AdminNavigationItem[];
  dashboardComponent: ComponentType<{ ctx: AppContext }>;
  /** built sections; a navigation item without one renders the shared "Not built yet" state */
  sections?: Record<string, ComponentType<{ ctx: AppContext }>>;
  /** Admin API connection (docs 8); absent = not connected */
  adapter?: { urlEnv: string; tokenEnv: string };
  featureFlags?: string[];
}

/** What client components get: plain data plus a pre-rendered icon. */
export interface AppMeta {
  id: string; name: string; description: string; accentColor: string; status: AdminApplication["status"]; route: string;
  icon: ReactNode; sections: { section: string; label: string }[]; href: string;
}
