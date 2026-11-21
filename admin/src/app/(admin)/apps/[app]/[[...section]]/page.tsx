import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { can } from "@/lib/rbac.ts";
import { noteProductOpen, requireApp } from "@/lib/auth.ts";
import { appById } from "@/registry/applications";
import { NotBuilt } from "@/apps/shared/NotBuilt";

type Props = { params: Promise<{ app: string; section?: string[] }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { app, section } = await params;
  const a = appById(app);
  const n = a?.navigation.find((x) => x.section === (section?.[0] ?? ""));
  return { title: a ? `${n && n.section ? `${n.label} · ` : ""}${a.name}` : "Not found" };
}

/** Every product page. The registry decides what exists; the server checks the product scope and the section's permission. */
export default async function AppPage({ params, searchParams }: Props) {
  const { app: id, section = [] } = await params;
  const app = appById(id);
  if (!app) notFound();
  const session = await requireApp(app.id, app.permissions);
  const slug = section[0] ?? "";
  const nav = app.navigation.find((n) => n.section === slug);
  if (!nav) notFound();
  if (nav.permission && !can(session.grants, nav.permission, app.id)) redirect(`/forbidden?need=${nav.permission}&app=${app.id}`);
  await noteProductOpen(session, app.id);
  const ctx = { app, session, params: section, search: await searchParams };
  if (!slug) return <app.dashboardComponent ctx={ctx} />;
  const Section = app.sections?.[slug];
  if (!Section) return <NotBuilt ctx={ctx} label={nav.label} needs={nav.needs} />;
  if (section.length > 1 && slug !== "videos") notFound();
  return <Section ctx={ctx} />;
}
