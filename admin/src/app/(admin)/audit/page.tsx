import { requireGlobal } from "@/lib/auth.ts";
import { AuditTable } from "@/components/AuditTable";
import { PageHeader } from "@/components/ui";

export const metadata = { title: "Audit log" };

export default async function Audit({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireGlobal("audit.view");
  return (
    <>
      <PageHeader title="Audit log" scope="Global" sub="Every sign-in, product access and change. Rows can't be edited or deleted (database trigger); secrets and prompts are redacted before storage." />
      <AuditTable base="/audit" search={await searchParams} />
    </>
  );
}
