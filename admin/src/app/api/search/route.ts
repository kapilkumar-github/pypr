import { getSession } from "@/lib/auth.ts";
import { can, canGlobal, canOpenApp } from "@/lib/rbac.ts";
import { db } from "@/lib/db.ts";
import { fromProduct } from "@/lib/adapters.ts";
import { findRequests } from "@/lib/reports.ts";
import { appById } from "@/registry/applications";

/** Global search; every source is checked against the caller's permissions on the server. */
export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return Response.json({ error: "Sign in" }, { status: 401 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return Response.json({ hits: [] });
  const hits: { group: string; label: string; sub?: string; href: string }[] = [];
  const motion = appById("pyprmotion")!;
  if (canOpenApp(s.grants, motion.id)) {
    const [v, se] = await Promise.all([
      fromProduct<{ rows: { id: string; title: string; statusLabel: string; series: { title: string } | null }[] }>(motion, `/videos?q=${encodeURIComponent(q)}&size=6`),
      fromProduct<{ rows: { id: string; title: string; videos: number }[] }>(motion, "/series", { cacheMs: 30_000 }),
    ]);
    if (v.state === "ok") for (const r of v.data.rows) hits.push({ group: "Videos", label: r.title, sub: `${r.statusLabel}${r.series ? ` · ${r.series.title}` : ""} · ${r.id}`, href: `/apps/pyprmotion/videos/${r.id}` });
    if (se.state === "ok") for (const r of se.data.rows.filter((x) => x.title.toLowerCase().includes(q.toLowerCase()) || x.id.includes(q.toLowerCase())).slice(0, 4))
      hits.push({ group: "Series", label: r.title, sub: `${r.videos} videos`, href: `/apps/pyprmotion/videos?series=${r.id}` });
    if (can(s.grants, "finance.view", motion.id)) for (const r of await findRequests(q, 4))
      if (r.requestId === q) hits.push({ group: "Requests", label: r.requestId!, sub: `${r.operation} · ${r.model ?? "–"} · ${r.videoRef ?? "–"}`, href: `/apps/${r.product}/videos/${r.videoRef}#req-${r.id}` });
  }
  if (canGlobal(s.grants, "admins.manage")) {
    const r = await db().query("select id, email, name from admin_users where email ilike $1 or name ilike $1 limit 4", [`%${q}%`]);
    for (const a of r.rows) hits.push({ group: "Admins", label: a.name, sub: a.email, href: `/administrators#${a.id}` });
  }
  return Response.json({ hits });
}
