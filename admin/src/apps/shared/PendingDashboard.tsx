import type { AppContext } from "@/registry/types.ts";
import { Metric, MetricGrid, PageHeader, State } from "@/components/ui";

/** Overview of a product with no Admin API yet: the real layout, every tile honestly "Not connected". */
export function PendingDashboard({ ctx, tiles }: { ctx: AppContext; tiles: string[] }) {
  const { app } = ctx;
  return (
    <>
      <PageHeader title={`${app.name} overview`} scope="Product" sub={app.description} />
      <MetricGrid cols={5}>{tiles.map((t) => <Metric key={t} label={t} accent={app.accentColor} m={{ na: "not_connected" }} />)}</MetricGrid>
      <div className="mt-5">
        <State kind="not_connected" title={`${app.name} is not connected`}>
          The admin reads products only through their Admin API (<code className="font-mono">/api/admin/v1</code>), never their database.
          Once {app.name} serves <code className="font-mono">summary</code> and <code className="font-mono">cost-events</code> and its
          address and token are set, these tiles fill in. Contract: docs/PYPR_ADMIN_REQUIREMENTS.md section 8.
        </State>
      </div>
    </>
  );
}
