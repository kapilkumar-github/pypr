import { requireGlobal } from "@/lib/auth.ts";
import { canGlobal } from "@/lib/rbac.ts";
import { environment } from "@/lib/env.ts";
import { listPrices } from "@/lib/pricing.ts";
import { Badge, fmtDate, PageHeader, Panel, State } from "@/components/ui";
import { RiskForm } from "@/components/RiskForm";
import { addPriceAction } from "./actions";

export const metadata = { title: "Pricing registry" };

/** Versioned provider prices (docs 9). No price lives in code; a change adds a version and closes the old one. */
export default async function Pricing() {
  const s = await requireGlobal("finance.view");
  const rows = await listPrices();
  const manage = canGlobal(s.grants, "pricing.manage");
  const fmt = (x: string | null) => (x === null ? "–" : x.replace(/(\.\d*?[1-9])0+$|\.0+$/, "$1"));
  return (
    <>
      <PageHeader title="Pricing registry" scope="Global" crumbs={[{ href: "/costs", label: "Costs" }]} sub="Prices per unit size, by provider, model and step. Used to estimate cost when a provider does not report its charge." />
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <Panel flush>
          {rows.length ? <div className="overflow-x-auto"><table className="data">
            <thead><tr><th>#</th><th>Provider · model</th><th>Step</th><th>Unit</th><th className="r">Input</th><th className="r">Output</th><th className="r">Cached</th><th className="r">Per unit</th><th>Effective</th><th>Source</th><th>Verified</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id} className={r.active ? "" : "opacity-60"}>
                <td className="num text-faint">{r.id}</td>
                <td>{r.provider}<div className="font-mono text-[11px] text-faint">{r.model}</div></td>
                <td className="text-muted">{r.operation}</td>
                <td className="num whitespace-nowrap text-muted">per {r.unitSize.toLocaleString("en-US")} {r.unitKind}</td>
                <td className="num r">{fmt(r.inputPrice)}</td><td className="num r">{fmt(r.outputPrice)}</td><td className="num r">{fmt(r.cachedPrice)}</td><td className="num r">{fmt(r.unitPrice)} <span className="text-faint">{r.currency}</span></td>
                <td className="whitespace-nowrap text-[12px]">{fmtDate(r.effectiveFrom, false)} → {r.effectiveTo ? fmtDate(r.effectiveTo, false) : <Badge tone="ok">current</Badge>}</td>
                <td className="max-w-48 truncate text-[12px] text-muted" title={r.source}>{r.source.startsWith("http") ? <a className="underline" href={r.source} target="_blank" rel="noreferrer">{r.source}</a> : r.source}</td>
                <td className="num whitespace-nowrap text-[12px] text-muted">{fmtDate(r.lastVerifiedAt, false)}</td>
              </tr>
            ))}</tbody>
          </table></div> : <div className="p-3"><State kind="empty">No prices yet.</State></div>}
        </Panel>
        {manage ? (
          <Panel title="Add a price version">
            <RiskForm action={addPriceAction} label="Add version" production={environment() === "production"} confirmWord="pricing">
              <div className="grid grid-cols-2 gap-2">
                {[["provider", "Provider", "openrouter"], ["model", "Model", "anthropic/claude-sonnet-4.5"], ["operation", "Step (* = any)", "*"], ["region", "Region", "global"]].map(([n, l, ph]) => (
                  <label key={n} className="space-y-1"><span className="text-[12px] text-muted">{l}</span><input name={n} placeholder={ph} defaultValue={n === "operation" ? "*" : n === "region" ? "global" : undefined} required={n === "provider" || n === "model"} className="input" /></label>))}
                <label className="space-y-1"><span className="text-[12px] text-muted">Unit</span><select name="unitKind" className="input" defaultValue="tokens">{["tokens", "characters", "images", "seconds", "requests"].map((u) => <option key={u}>{u}</option>)}</select></label>
                <label className="space-y-1"><span className="text-[12px] text-muted">Per how many</span><input name="unitSize" defaultValue="1000000" className="input num" /></label>
                {[["inputPrice", "Input price"], ["outputPrice", "Output price"], ["cachedPrice", "Cached input"], ["unitPrice", "Price per unit (non-token)"]].map(([n, l]) => (
                  <label key={n} className="space-y-1"><span className="text-[12px] text-muted">{l}</span><input name={n} inputMode="decimal" className="input num" /></label>))}
                <label className="space-y-1"><span className="text-[12px] text-muted">Currency</span><input name="currency" defaultValue="USD" className="input" /></label>
                <label className="space-y-1"><span className="text-[12px] text-muted">Effective from</span><input name="effectiveFrom" type="date" required className="input" /></label>
                <label className="col-span-2 space-y-1"><span className="text-[12px] text-muted">Source (URL or note)</span><input name="source" required className="input" /></label>
                <label className="space-y-1"><span className="text-[12px] text-muted">Last verified</span><input name="lastVerifiedAt" type="date" className="input" /></label>
              </div>
            </RiskForm>
          </Panel>
        ) : <p className="text-muted">Changing prices needs the pricing permission.</p>}
      </div>
    </>
  );
}
