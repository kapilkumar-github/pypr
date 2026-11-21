import { cookies } from "next/headers";
import { requireSession } from "@/lib/auth.ts";
import { can, canGlobal } from "@/lib/rbac.ts";
import { environment } from "@/lib/env.ts";
import { APPLICATIONS, appsFor } from "@/registry/applications";
import { GLOBAL_NAV } from "@/registry/global-nav.ts";
import { LAST_COOKIE, readLast } from "@/lib/switcher.ts";
import { Shell } from "@/components/Shell";
import { signOutAction } from "./actions";

/** Every signed-in page: the global shell. Navigation comes from the registry and is filtered by the admin's grants. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  const last = readLast((await cookies()).get(LAST_COOKIE)?.value, APPLICATIONS.map((a) => a.id));
  const apps = appsFor(s.grants, last);
  const productNav = Object.fromEntries(APPLICATIONS.filter((a) => apps.some((x) => x.id === a.id)).map((a) => [a.id,
    a.navigation.filter((n) => !n.permission || can(s.grants, n.permission, a.id)).map((n) => ({ href: n.section ? `${a.route}/${n.section}` : a.route, label: n.label, built: !n.section || !!a.sections?.[n.section] }))]));
  // global sections show to admins whose grant covers every product (docs 11); Overview and Applications to everyone
  const globalNav = GLOBAL_NAV.filter((n) => n.href === "/" || n.href === "/apps" || canGlobal(s.grants, n.permission)).map((n) => ({ href: n.href, label: n.label, group: n.group }));
  return (
    <Shell apps={apps} productNav={productNav} globalNav={globalNav} env={environment()} admin={{ name: s.admin.name, email: s.admin.email, roles: s.grants.map((g) => g.roleId) }} signOut={signOutAction}>
      {children}
    </Shell>
  );
}
