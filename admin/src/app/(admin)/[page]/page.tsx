import { notFound } from "next/navigation";
import { requireGlobal } from "@/lib/auth.ts";
import { GLOBAL_NAV } from "@/registry/global-nav.ts";
import { PageHeader, State } from "@/components/ui";

/** Global sections with no data source yet: the real page, an honest "Not built yet" state. */
export default async function GlobalPending({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const item = GLOBAL_NAV.find((n) => n.href === `/${page}` && n.needs);
  if (!item) notFound();
  await requireGlobal(item.permission);
  return (
    <>
      <PageHeader title={item.label} scope="Global" />
      <State kind="not_built">{item.needs}</State>
    </>
  );
}
