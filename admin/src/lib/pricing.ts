import type pg from "pg";
import { db, tx } from "./db.ts";
import { audit, type Actor } from "./audit.ts";
import type { PriceVersion } from "./pricing-calc.ts";

/** Pricing registry storage (docs 9). Versions are inserted and closed, never edited (DB trigger). */
const row = (x: Record<string, unknown>): PriceVersion & { region: string; source: string; lastVerifiedAt: Date; createdAt: Date } => ({
  id: Number(x.id), provider: String(x.provider), model: String(x.model), operation: String(x.operation), unitKind: x.unit_kind as PriceVersion["unitKind"],
  unitSize: BigInt(x.unit_size as string), inputPrice: (x.input_price as string) ?? null, outputPrice: (x.output_price as string) ?? null,
  cachedPrice: (x.cached_price as string) ?? null, unitPrice: (x.unit_price as string) ?? null, currency: String(x.currency),
  effectiveFrom: x.effective_from as Date, effectiveTo: (x.effective_to as Date) ?? null, active: !!x.active,
  region: String(x.region), source: String(x.source), lastVerifiedAt: x.last_verified_at as Date, createdAt: x.created_at as Date,
});
export type PriceRow = ReturnType<typeof row>;

export async function listPrices(client: Pick<pg.PoolClient, "query"> = db()): Promise<PriceRow[]> {
  return (await client.query("select * from pricing_versions order by provider, model, operation, effective_from desc")).rows.map(row);
}

export interface NewPrice {
  provider: string; model: string; operation: string; unitKind: PriceVersion["unitKind"]; unitSize: string;
  inputPrice?: string; outputPrice?: string; cachedPrice?: string; unitPrice?: string; currency: string; region: string;
  effectiveFrom: string; source: string; lastVerifiedAt: string;
}
const DEC = /^\d{1,10}(\.\d{1,10})?$/;
export function validatePrice(p: NewPrice): string | null {
  if (!p.provider.trim() || !p.model.trim()) return "Provider and model are required.";
  if (!["tokens", "characters", "images", "seconds", "requests"].includes(p.unitKind)) return "Pick a unit.";
  if (!/^[1-9]\d{0,9}$/.test(p.unitSize)) return "Unit size is a whole number (e.g. 1000000).";
  const prices = p.unitKind === "tokens" ? [p.inputPrice, p.outputPrice, p.cachedPrice] : [p.unitPrice];
  if (p.unitKind === "tokens" ? !p.inputPrice && !p.outputPrice : !p.unitPrice) return p.unitKind === "tokens" ? "Give an input or output price." : "Give a unit price.";
  if (prices.some((x) => x && !DEC.test(x))) return "Prices are plain decimals like 3 or 0.000125.";
  if (!/^[A-Z]{3}$/.test(p.currency)) return "Currency is a 3-letter code.";
  if (Number.isNaN(Date.parse(p.effectiveFrom)) || Number.isNaN(Date.parse(p.lastVerifiedAt))) return "Dates are required.";
  if (p.source.trim().length < 5) return "Say where the price comes from (URL or note).";
  return null;
}

/** Add a version; the current open version for the same key is closed at the new one's start, in one transaction. */
export async function addPrice(actor: Actor, p: NewPrice, reason: string): Promise<number> {
  return tx(async (c) => {
    const open = await c.query(
      `select * from pricing_versions where provider = $1 and model = $2 and operation = $3 and region = $4 and effective_to is null and effective_from < $5 for update`,
      [p.provider.trim(), p.model.trim(), p.operation.trim() || "*", p.region, p.effectiveFrom]);
    for (const o of open.rows) {
      await c.query("update pricing_versions set effective_to = $2, active = false where id = $1", [o.id, p.effectiveFrom]);
      await audit(actor, { action: "pricing.retire", targetType: "pricing_version", targetId: String(o.id), before: { effectiveTo: null }, after: { effectiveTo: p.effectiveFrom }, reason }, c);
    }
    const later = await c.query("select 1 from pricing_versions where provider = $1 and model = $2 and operation = $3 and region = $4 and effective_from >= $5 limit 1",
      [p.provider.trim(), p.model.trim(), p.operation.trim() || "*", p.region, p.effectiveFrom]);
    if (later.rowCount) throw new Error("A version starting at or after that date exists. Add versions in date order.");
    const r = await c.query(
      `insert into pricing_versions (provider, model, operation, unit_kind, unit_size, input_price, output_price, cached_price, unit_price, currency, region, effective_from, source, last_verified_at, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
      [p.provider.trim(), p.model.trim(), p.operation.trim() || "*", p.unitKind, p.unitSize, p.inputPrice || null, p.outputPrice || null, p.cachedPrice || null, p.unitPrice || null,
        p.currency, p.region, p.effectiveFrom, p.source.trim(), p.lastVerifiedAt, actor.id]);
    const id = Number(r.rows[0].id);
    await audit(actor, { action: "pricing.create", targetType: "pricing_version", targetId: String(id), after: p, reason }, c);
    return id;
  });
}
