import Link from "next/link";
import type { ReactNode } from "react";
import { clsx } from "clsx";

/** Shared admin UI. Server components; hairline borders, dense, no decoration (docs 14). */

export function PageHeader({ title, scope, sub, actions, crumbs }: { title: string; scope?: "Global" | "Product"; sub?: ReactNode; actions?: ReactNode; crumbs?: { href: string; label: string }[] }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {crumbs && <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap gap-1 text-[12px] text-muted">{crumbs.map((c, i) => <span key={c.href}>{i > 0 && <span className="mx-1 text-faint">/</span>}<Link href={c.href} className="hover:text-foreground">{c.label}</Link></span>)}</nav>}
        <div className="flex items-center gap-2">
          <h1 className="truncate text-[20px] font-semibold tracking-[-0.02em]">{title}</h1>
          {scope && <span className="rounded border border-border px-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">{scope} data</span>}
        </div>
        {sub && <div className="mt-1 text-muted">{sub}</div>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export type MetricState = { value: ReactNode; hint?: ReactNode } | { na: "not_available" | "not_connected" | "not_measured" | "unavailable" | "no_permission"; why?: string };
const NA_TEXT = { not_available: "Not available", not_connected: "Not connected", not_measured: "Not measured", unavailable: "Unavailable", no_permission: "Hidden" };

export function Metric({ label, m, accent }: { label: string; m: MetricState; accent?: string }) {
  return (
    <div className="min-w-0 border-border p-3">
      <div className="flex items-center gap-1.5 text-[12px] text-muted">{accent && <span className="size-1.5 rounded-full" style={{ background: accent }} aria-hidden />}{label}</div>
      {"value" in m ? (
        <>
          <div className="num mt-1 truncate text-[20px] font-medium tracking-[-0.01em]">{m.value}</div>
          {m.hint && <div className="mt-0.5 truncate text-[12px] text-faint">{m.hint}</div>}
        </>
      ) : (
        <>
          <div className="mt-1 text-[14px] text-faint">{NA_TEXT[m.na]}</div>
          {m.why && <div className="mt-0.5 line-clamp-2 text-[12px] text-faint">{m.why}</div>}
        </>
      )}
    </div>
  );
}
/** A grid of metrics with hairline separators. */
export function MetricGrid({ children, cols = 4 }: { children: ReactNode; cols?: 3 | 4 | 5 | 6 }) {
  const c = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" }[cols];
  return <div className={clsx("grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3 [&>*]:bg-surface", c)}>{children}</div>;
}

export function Panel({ title, actions, children, className, flush }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={clsx("overflow-hidden rounded-md border border-border bg-surface", className)}>
      {(title || actions) && <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2"><h2 className="text-[13px] font-medium">{title}</h2>{actions}</div>}
      <div className={flush ? "" : "p-3"}>{children}</div>
    </section>
  );
}

export function State({ kind, title, children }: { kind: "empty" | "not_connected" | "unavailable" | "not_built" | "error" | "forbidden"; title?: string; children?: ReactNode }) {
  const t = title ?? { empty: "Nothing here yet", not_connected: "Not connected", unavailable: "The product did not answer", not_built: "Not built yet", error: "Something went wrong", forbidden: "Not allowed" }[kind];
  return (
    <div role={kind === "error" || kind === "unavailable" ? "alert" : undefined} className="rounded-md border border-dashed border-border-strong px-4 py-8 text-center">
      <div className="text-[13px] font-medium">{t}</div>
      {children && <div className="mx-auto mt-1 max-w-lg text-muted">{children}</div>}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "ok" | "warn" | "danger" | "brand" }) {
  const c = { neutral: "text-muted border-border", ok: "text-ok border-ok/40", warn: "text-warn border-warn/40", danger: "text-danger border-danger/40", brand: "text-brand border-brand/40" }[tone];
  return <span className={clsx("inline-flex items-center whitespace-nowrap rounded border px-1.5 font-mono text-[11px] leading-[18px]", c)}>{children}</span>;
}

/** Links that rewrite one query parameter, keeping the others (filters live in the URL, docs 12). */
export function withParam(base: string, search: Record<string, string | undefined>, key: string, value: string | null): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(search)) if (v && k !== key && k !== "page") p.set(k, v);
  if (value) p.set(key, value);
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}
export function Tabs({ base, search, param, options, value }: { base: string; search: Record<string, string | undefined>; param: string; options: { id: string; label: string }[]; value: string }) {
  return (
    <div role="tablist" aria-label={param} className="inline-flex rounded-md border border-border bg-surface p-0.5">
      {options.map((o) => (
        <Link key={o.id} role="tab" aria-selected={o.id === value} href={withParam(base, search, param, o.id)} scroll={false}
          className={clsx("rounded px-2 py-0.5 text-[12px]", o.id === value ? "bg-surface-3 text-foreground" : "text-muted hover:text-foreground")}>{o.label}</Link>
      ))}
    </div>
  );
}
export function Pager({ base, search, page, size, total }: { base: string; search: Record<string, string | undefined>; page: number; size: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const link = (p: number) => { const u = withParam(base, search, "page", p > 1 ? String(p) : null); return u; };
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 text-[12px] text-muted">
      <span className="num">{total === 0 ? "0" : `${(page - 1) * size + 1}–${Math.min(total, page * size)}`} of {total}</span>
      <span className="flex gap-1">
        {page > 1 ? <Link className="btn !h-7" href={link(page - 1)}>Previous</Link> : <span className="btn !h-7 opacity-40">Previous</span>}
        {page < pages ? <Link className="btn !h-7" href={link(page + 1)}>Next</Link> : <span className="btn !h-7 opacity-40">Next</span>}
      </span>
    </div>
  );
}

export const fmtInt = (n: number | null | undefined) => (n === null || n === undefined ? "–" : n.toLocaleString("en-US"));
export const fmtPct = (n: number | null) => (n === null ? "–" : `${(Math.round(n * 1000) / 10).toFixed(1)}%`);
export const fmtMs = (ms: number | null) => (ms === null ? "–" : ms < 1000 ? `${ms} ms` : ms < 60_000 ? `${(ms / 1000).toFixed(1)} s` : `${(ms / 60_000).toFixed(1)} min`);
export function fmtDate(d: Date | string | null | undefined, withTime = true) {
  if (!d) return "–";
  const x = typeof d === "string" ? new Date(d) : d;
  return x.toLocaleString("en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }) + (withTime ? " UTC" : "");
}
