import Link from "next/link";
import { appById } from "@/registry/applications";
import { PageHeader, State } from "@/components/ui";

export const metadata = { title: "Not allowed" };

export default async function Forbidden({ searchParams }: { searchParams: Promise<{ need?: string; app?: string; scope?: string }> }) {
  const { need, app, scope } = await searchParams;
  const a = app ? appById(app) : null;
  return (
    <>
      <PageHeader title="Not allowed" />
      <State kind="forbidden" title="Your role does not cover this page">
        {need ? <>It needs <span className="font-mono">{need}</span></> : "It needs access"}
        {a ? <> for {a.name}</> : scope === "global" ? <> across every product</> : null}. Ask a super admin to change your role. <Link className="underline" href="/">Back to the overview</Link>
      </State>
    </>
  );
}
