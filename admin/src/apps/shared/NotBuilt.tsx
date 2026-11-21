import type { AppContext } from "@/registry/types.ts";
import { PageHeader, State } from "@/components/ui";

export function NotBuilt({ ctx, label, needs }: { ctx: AppContext; label: string; needs?: string }) {
  return (
    <>
      <PageHeader title={label} scope="Product" crumbs={[{ href: ctx.app.route, label: ctx.app.name }]} />
      <State kind="not_built">{needs ?? "This section has no data source yet."}</State>
    </>
  );
}
