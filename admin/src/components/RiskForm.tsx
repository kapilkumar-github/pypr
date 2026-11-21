"use client";

import { useActionState, useState, type ReactNode } from "react";

type State = { ok: boolean; message: string | null };

/** A high-risk action form: a reason is required, and production also asks to type the product id (docs 12). */
/** uuid v4 from getRandomValues (randomUUID needs a secure context; the admin may run over plain http on a private network) */
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join(""); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };

export function RiskForm({ action, label, production, confirmWord, children, danger, resetKey }: {
  action: (prev: State, form: FormData) => Promise<State>; label: string; production: boolean; confirmWord: string; children?: ReactNode; danger?: boolean; resetKey?: string;
}) {
  const [state, run, pending] = useActionState(action, { ok: false, message: null });
  const [key, setKey] = useState(resetKey ?? "");
  return (
    <form action={async (f) => { await run(f); if (resetKey) setKey(uuid()); }} className="space-y-2">
      {resetKey && <input type="hidden" name="key" value={key} />}
      {children}
      <div className="space-y-1">
        <label className="text-[12px] text-muted" htmlFor={`${label}-reason`}>Reason (kept in the audit log)</label>
        <textarea id={`${label}-reason`} name="reason" required minLength={5} rows={2} className="input" />
      </div>
      {production && (
        <div className="space-y-1">
          <label className="text-[12px] text-prod" htmlFor={`${label}-confirm`}>Production: type <span className="font-mono">{confirmWord}</span> to confirm</label>
          <input id={`${label}-confirm`} name="confirm" required className="input" autoComplete="off" />
        </div>
      )}
      <div className="flex items-center gap-2">
        <button type="submit" disabled={pending} className={`btn ${danger ? "btn-danger" : "btn-primary"}`}>{pending ? "Working…" : label}</button>
        {state.message && <span role={state.ok ? "status" : "alert"} className={`text-[12px] ${state.ok ? "text-ok" : "text-danger"}`}>{state.message}</span>}
      </div>
    </form>
  );
}
