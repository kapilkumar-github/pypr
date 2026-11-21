"use client";

import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";

export function SyncButton({ action }: { action: () => Promise<{ text: string }> }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="flex items-center gap-2">
      {msg && <span role="status" className="text-[12px] text-muted">{msg}</span>}
      <button type="button" className="btn" disabled={pending} onClick={() => start(async () => { try { setMsg((await action()).text); } catch { setMsg("Sync failed."); } })}>
        <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} aria-hidden />{pending ? "Syncing…" : "Sync costs"}
      </button>
    </span>
  );
}
