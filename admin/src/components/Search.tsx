"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import type { AppMeta } from "@/registry/types.ts";
import { moveIndex } from "@/lib/switcher.ts";

/** Global search (docs 12, Phase 1 scope): products, Motion videos and series, provider requests, administrators. */
interface Hit { group: string; label: string; sub?: string; href: string }

export function Search({ onClose, apps }: { onClose: () => void; apps: AppMeta[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState<Hit[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) return;
    const ctl = new AbortController();
    const timer = window.setTimeout(() => {
      setState("loading");
      fetch(`/api/search?q=${encodeURIComponent(t)}`, { signal: ctl.signal }).then((r) => r.json()).then((j) => { setRemote(j.hits ?? []); setState("idle"); }).catch((e) => { if (e.name !== "AbortError") setState("error"); });
    }, 200);
    return () => { ctl.abort(); window.clearTimeout(timer); };
  }, [q]);
  const t = q.trim().toLowerCase();
  const local: Hit[] = apps.filter((a) => !t || a.name.toLowerCase().includes(t) || a.id.includes(t)).map((a) => ({ group: "Products", label: a.name, sub: a.description, href: a.route }));
  const hits = [...local, ...(t.length >= 2 ? remote : [])];
  const go = (h: Hit) => { onClose(); router.push(h.href); };
  return (
    <div className="fixed inset-0 z-50 grid place-items-start pt-[12vh]" role="dialog" aria-modal aria-label="Search">
      <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close search" onClick={onClose} />
      <div className="relative mx-auto w-[min(640px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border bg-surface shadow-2xl">
        <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} aria-label="Search" role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant={hits[i] ? `hit-${i}` : undefined}
          onKeyDown={(e) => {
            if (e.key === "Escape") return onClose();
            if (e.key === "Enter" && hits[i]) { e.preventDefault(); return go(hits[i]); }
            const n = moveIndex(i, e.key, hits.length); if (n !== i) { e.preventDefault(); setI(n); }
          }}
          placeholder="Product, video, series, request id, admin email…" className="h-12 w-full border-b border-border bg-transparent px-4 text-[14px] outline-none placeholder:text-faint" />
        <ul id="search-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-1">
          {hits.map((h, k) => (
            <li key={`${h.group}:${h.href}`} id={`hit-${k}`} role="option" aria-selected={k === i} onMouseEnter={() => setI(k)} onClick={() => go(h)}
              className={clsx("flex cursor-pointer items-baseline gap-3 rounded px-3 py-2", k === i && "bg-surface-3")}>
              <span className="w-20 shrink-0 font-mono text-[10px] uppercase tracking-wider text-faint">{h.group}</span>
              <span className="min-w-0 flex-1"><span className="block truncate">{h.label}</span>{h.sub && <span className="block truncate text-[12px] text-muted">{h.sub}</span>}</span>
            </li>
          ))}
          {!hits.length && <li className="px-3 py-6 text-center text-muted">{state === "loading" ? "Searching…" : t.length < 2 ? "Type at least 2 characters." : "No matches."}</li>}
          {state === "error" && <li role="alert" className="px-3 py-2 text-danger">Search failed. Try again.</li>}
        </ul>
        <div className="border-t border-border px-3 py-1.5 text-[11px] text-faint">Users, organizations, subscriptions and invoices are not searchable yet (no source).</div>
      </div>
    </div>
  );
}
