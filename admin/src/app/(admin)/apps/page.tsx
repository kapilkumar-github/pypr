import Link from "next/link";
import { cookies } from "next/headers";
import { requirePermission } from "@/lib/auth.ts";
import { APPLICATIONS, appsFor } from "@/registry/applications";
import { LAST_COOKIE, readLast } from "@/lib/switcher.ts";
import { Badge, PageHeader, State } from "@/components/ui";

export const metadata = { title: "Applications" };

export default async function Apps() {
  const s = await requirePermission("portfolio.view");
  const apps = appsFor(s.grants, readLast((await cookies()).get(LAST_COOKIE)?.value, APPLICATIONS.map((a) => a.id)));
  return (
    <>
      <PageHeader title="Applications" sub="Products registered in the admin. Each is one entry in src/registry/applications.tsx." />
      {apps.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
          {apps.map((a) => {
            const reg = APPLICATIONS.find((x) => x.id === a.id)!;
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
                <span style={{ color: a.accentColor }}>{a.icon}</span>
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2 font-medium">{a.name}<Badge>{a.status}</Badge><Badge tone={reg.adapter ? "ok" : "neutral"}>{reg.adapter ? "Admin API" : "not connected"}</Badge></div><div className="text-[12px] text-muted">{a.description}</div></div>
                <span className="font-mono text-[11px] text-faint">{a.sections.length} sections</span>
                <Link href={a.href} className="btn">Open</Link>
              </li>
            );
          })}
        </ul>
      ) : <State kind="forbidden">No products are assigned to your role.</State>}
    </>
  );
}
