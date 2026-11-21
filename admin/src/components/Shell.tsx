"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { clsx } from "clsx";
import { ChevronsUpDown, LayoutGrid, LogOut, Menu, Search as SearchIcon, X } from "lucide-react";
import type { AppMeta } from "@/registry/types.ts";
import { LAST_COOKIE, moveIndex, parseAppPath, readLast, writeLast } from "@/lib/switcher.ts";
import { Mark } from "./Mark";
import { Search } from "./Search";

type NavLink = { href: string; label: string; built?: boolean; group?: string };
const ENV_TEXT: Record<string, string> = { development: "Development", qa: "QA", staging: "Staging", production: "Production" };
const STATUS_TEXT = { active: "Active", beta: "Beta", maintenance: "Maintenance" } as const;

export function Shell({ apps, productNav, globalNav, env, admin, signOut, children }: {
  apps: AppMeta[]; productNav: Record<string, NavLink[]>; globalNav: NavLink[]; env: string;
  admin: { name: string; email: string; roles: string[] }; signOut: () => Promise<void>; children: ReactNode;
}) {
  const pathname = usePathname();
  const current = parseAppPath(pathname);
  const app = current ? apps.find((a) => a.id === current.app) ?? null : null;
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [switcher, setSwitcher] = useState(false);

  // remember the last section per product (cookie, so the server renders the right link next time)
  useEffect(() => {
    if (!current || !app) return;
    const cookie = document.cookie.split("; ").find((c) => c.startsWith(`${LAST_COOKIE}=`))?.slice(LAST_COOKIE.length + 1);
    const map = readLast(cookie, apps.map((a) => a.id));
    if (map[app.id] === current.section) return;
    document.cookie = `${LAST_COOKIE}=${writeLast(map, app.id, current.section)}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=strict`;
  }, [current?.section, app?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ⌘K / Ctrl K: search; G then P: product switcher
  useEffect(() => {
    let g = 0;
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.closest("input, textarea, select, [contenteditable]") !== null);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "g") { g = Date.now(); return; }
      if (e.key === "p" && Date.now() - g < 1000) { e.preventDefault(); setSwitcher(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const nav = app ? productNav[app.id] ?? [] : globalNav;
  const isActive = (href: string) => (href === "/" || (app && href === app.route) ? pathname === href : pathname === href || pathname.startsWith(href + "/"));

  const sidebar = (
    <nav aria-label={app ? `${app.name} navigation` : "Global navigation"} className="flex flex-col gap-px p-2">
      {app && (
        <Link href="/" className="mb-2 flex items-center gap-2 rounded px-2 py-1.5 text-muted hover:bg-surface-2 hover:text-foreground">
          <LayoutGrid className="size-3.5" aria-hidden /> All products
        </Link>
      )}
      {app && <div className="mb-1 flex items-center gap-2 px-2 pb-1 pt-1 text-[11px] font-medium uppercase tracking-wider text-faint"><span className="size-1.5 rounded-full" style={{ background: app.accentColor }} aria-hidden />{app.name}</div>}
      {nav.map((n, i) => (
        <div key={n.href}>
          {!app && n.group && n.group !== nav[i - 1]?.group && <div className="mb-1 mt-3 px-2 text-[11px] font-medium uppercase tracking-wider text-faint first:mt-0">{n.group}</div>}
          <Link href={n.href} onClick={() => setDrawer(false)} aria-current={isActive(n.href) ? "page" : undefined}
            className={clsx("flex items-center justify-between rounded px-2 py-1.5", isActive(n.href) ? "bg-surface-3 text-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground")}>
            <span>{n.label}</span>
            {n.built === false && <span className="font-mono text-[10px] text-faint">soon</span>}
          </Link>
        </div>
      ))}
    </nav>
  );

  return (
    <div className={clsx("min-h-dvh", env === "production" && "border-t-2 border-prod")}>
      <header className="sticky top-0 z-30 flex h-12 min-w-0 items-center gap-1.5 border-b sm:gap-2 border-border bg-background/95 px-3 backdrop-blur-sm">
        <button type="button" className="btn !h-8 !px-2 lg:hidden" aria-label="Open navigation" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu className="size-4" aria-hidden /></button>
        <Link href="/" className="flex shrink-0 items-center gap-2 pr-1 font-semibold tracking-[-0.02em]" aria-label="Pypr Admin home"><Mark /><span className="hidden sm:inline">admin</span></Link>
        <span className="text-faint" aria-hidden>/</span>
        <Switcher apps={apps} app={app} open={switcher} setOpen={setSwitcher} />
        <span className={clsx("ml-1 rounded border px-1.5 font-mono text-[11px] leading-[18px]", env === "production" ? "border-prod text-prod" : "border-border text-muted")} title="This admin shows only this environment's data">
          <span className="sm:hidden">{(ENV_TEXT[env] ?? env).slice(0, 4)}</span><span className="hidden sm:inline">{ENV_TEXT[env] ?? env}</span>
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => setSearch(true)} className="btn !h-8 text-muted" aria-label="Search (Ctrl K)">
            <SearchIcon className="size-3.5" aria-hidden /><span className="hidden md:inline">Search</span><kbd className="hidden font-mono text-[10px] text-faint md:inline">⌘K</kbd>
          </button>
          <Account admin={admin} signOut={signOut} />
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-12 hidden h-[calc(100dvh-3rem)] w-56 shrink-0 overflow-y-auto border-r border-border lg:block">{sidebar}</aside>
        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal aria-label="Navigation">
            <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close navigation" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 w-64 overflow-y-auto border-r border-border bg-background">
              <div className="flex h-12 items-center justify-between border-b border-border px-3"><span className="font-medium">Navigation</span><button type="button" className="btn !h-8 !px-2" aria-label="Close" onClick={() => setDrawer(false)}><X className="size-4" aria-hidden /></button></div>
              {sidebar}
            </div>
          </div>
        )}
        <main id="main" className="min-w-0 flex-1 px-4 py-5 md:px-6">{children}</main>
      </div>
      {search && <Search onClose={() => setSearch(false)} apps={apps} />}
    </div>
  );
}

function Switcher({ apps, app, open, setOpen }: { apps: AppMeta[]; app: AppMeta | null; open: boolean; setOpen: (v: boolean) => void }) {
  const router = useRouter();
  const items = useMemo(() => [{ id: "", name: "All products", href: "/", status: null as AppMeta["status"] | null, icon: <LayoutGrid className="size-4" aria-hidden />, accentColor: "var(--faint)" }, ...apps], [apps]);
  const [hover, setI] = useState<number | null>(null);
  const i = hover ?? Math.max(0, items.findIndex((x) => x.id === (app?.id ?? "")));
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) { setI(null); setOpen(false); } };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { setI(null); setOpen(false); };
  const go = (href: string) => { close(); router.push(href); };
  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))} className="flex h-8 items-center gap-2 rounded-md px-2 hover:bg-surface-2" title="Switch product (G then P)">
        {app ? <span style={{ color: app.accentColor }}>{app.icon}</span> : <LayoutGrid className="size-4 text-muted" aria-hidden />}
        <span className="max-w-[6rem] truncate font-medium sm:max-w-[9rem]">{app?.name ?? "All products"}</span>
        <ChevronsUpDown className="size-3.5 text-faint" aria-hidden />
      </button>
      {open && (
        <ul ref={list} role="listbox" tabIndex={-1} aria-label="Products" aria-activedescendant={`sw-${i}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") { e.preventDefault(); close(); return; }
            if (e.key === "Enter") { e.preventDefault(); go(items[i].href); return; }
            const n = moveIndex(i, e.key, items.length);
            if (n !== i) { e.preventDefault(); setI(n); }
          }}
          className="absolute left-0 top-10 z-50 w-72 rounded-md border border-border bg-surface p-1 shadow-lg outline-none">
          {items.map((x, k) => (
            <li key={x.id || "all"} id={`sw-${k}`} role="option" aria-selected={x.id === (app?.id ?? "")}
              onMouseEnter={() => setI(k)} onClick={() => go(x.href)}
              className={clsx("flex cursor-pointer items-center gap-2 rounded px-2 py-1.5", k === i && "bg-surface-3", k === 0 && "mb-1")}>
              <span style={{ color: x.accentColor }}>{x.icon}</span>
              <span className="flex-1 truncate">{x.name}</span>
              {x.status && <span className="flex items-center gap-1 font-mono text-[10px] text-faint"><span className={clsx("size-1.5 rounded-full", x.status === "maintenance" ? "bg-warn" : "bg-ok")} aria-hidden />{STATUS_TEXT[x.status]}</span>}
              {x.id === (app?.id ?? "") && <span className="sr-only">(current)</span>}
            </li>
          ))}
          {apps.length === 0 && <li className="px-2 py-2 text-muted">No products are assigned to you.</li>}
        </ul>
      )}
    </div>
  );
}

function Account({ admin, signOut }: { admin: { name: string; email: string; roles: string[] }; signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)} className="grid size-8 place-items-center rounded-full border border-border bg-surface-2 text-[12px] font-medium" aria-label={`Account: ${admin.name}`}>
        {admin.name.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-10 z-50 w-64 rounded-md border border-border bg-surface p-1 shadow-lg" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="px-2 py-2">
            <div className="truncate font-medium">{admin.name}</div>
            <div className="truncate text-muted">{admin.email}</div>
            <div className="mt-1 font-mono text-[11px] text-faint">{admin.roles.join(", ") || "no role"}</div>
          </div>
          <form action={signOut}><button role="menuitem" type="submit" className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-surface-2"><LogOut className="size-3.5" aria-hidden />Sign out</button></form>
        </div>
      )}
    </div>
  );
}
