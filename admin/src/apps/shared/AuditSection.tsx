import type { AppContext } from "@/registry/types.ts";
import { AuditTable } from "@/components/AuditTable";
import { PageHeader } from "@/components/ui";

export function AuditSection({ ctx }: { ctx: AppContext }) {
  return (
    <>
      <PageHeader title="Audit log" scope="Product" sub={`Administrative actions on ${ctx.app.name}.`} crumbs={[{ href: ctx.app.route, label: ctx.app.name }]} />
      <AuditTable base={`${ctx.app.route}/audit`} search={ctx.search} product={ctx.app.id} />
    </>
  );
}
