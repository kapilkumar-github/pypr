import { costMicros } from "./money.ts";

/**
 * Pricing versions → cost of one usage event. Pure (the DB layer is pricing.ts). A price applies to an event when the
 * provider and model match, the operation matches (or the price says "*"), and the event happened inside
 * [effectiveFrom, effectiveTo). The most specific operation wins, then the latest effectiveFrom.
 */
export interface PriceVersion {
  id: number;
  provider: string;
  model: string;
  operation: string;
  unitKind: "tokens" | "characters" | "images" | "seconds" | "requests";
  unitSize: bigint;
  inputPrice: string | null;
  outputPrice: string | null;
  cachedPrice: string | null;
  unitPrice: string | null;
  currency: string;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  active: boolean;
}

export interface UsageUnits {
  provider: string;
  model: string | null;
  operation: string;
  occurredAt: Date;
  unitKind: string | null;
  inputUnits: bigint | null;
  outputUnits: bigint | null;
  cachedUnits: bigint | null;
  images: number | null;
  renderSeconds: number | null;
  characters?: bigint | null;
}

export function priceFor(prices: PriceVersion[], e: Pick<UsageUnits, "provider" | "model" | "operation" | "occurredAt">): PriceVersion | null {
  if (!e.model) return null;
  const t = e.occurredAt.getTime();
  const hits = prices.filter((p) => p.provider === e.provider && p.model === e.model && (p.operation === e.operation || p.operation === "*")
    && p.effectiveFrom.getTime() <= t && (p.effectiveTo === null || t < p.effectiveTo.getTime()));
  hits.sort((a, b) => (a.operation === "*" ? 1 : 0) - (b.operation === "*" ? 1 : 0) || b.effectiveFrom.getTime() - a.effectiveFrom.getTime());
  return hits[0] ?? null;
}

/** micros, or null when the event lacks the units this price is measured in (never guesses). */
export function estimate(p: PriceVersion, e: UsageUnits): bigint | null {
  switch (p.unitKind) {
    case "tokens": {
      if (e.inputUnits === null && e.outputUnits === null) return null;
      let total = 0n;
      if (e.inputUnits !== null && e.inputUnits > 0n) { if (!p.inputPrice) return null; total += costMicros(e.inputUnits, p.inputPrice, p.unitSize); }
      if (e.outputUnits !== null && e.outputUnits > 0n) { if (!p.outputPrice) return null; total += costMicros(e.outputUnits, p.outputPrice, p.unitSize); }
      if (e.cachedUnits !== null && e.cachedUnits > 0n) { const c = p.cachedPrice ?? p.inputPrice; if (!c) return null; total += costMicros(e.cachedUnits, c, p.unitSize); }
      return total;
    }
    case "images": return e.images && p.unitPrice ? costMicros(BigInt(e.images), p.unitPrice, p.unitSize) : null;
    case "seconds": return e.renderSeconds !== null && p.unitPrice ? costMicros(BigInt(Math.round(e.renderSeconds)), p.unitPrice, p.unitSize) : null;
    case "characters": return e.characters && p.unitPrice ? costMicros(e.characters, p.unitPrice, p.unitSize) : null;
    case "requests": return p.unitPrice ? costMicros(1n, p.unitPrice, p.unitSize) : null;
  }
}

/**
 * The cost an event counts for: the provider's actual charge when it is not an estimate, else our registry estimate,
 * else the product's own estimate. `basis` says which, so screens can label it.
 */
export function effectiveCost(reported: bigint | null, reportedIsEstimate: boolean, estimated: bigint | null): { micros: bigint | null; basis: "actual" | "registry" | "product_estimate" | "none" } {
  if (reported !== null && !reportedIsEstimate) return { micros: reported, basis: "actual" };
  if (estimated !== null) return { micros: estimated, basis: "registry" };
  if (reported !== null) return { micros: reported, basis: "product_estimate" };
  return { micros: null, basis: "none" };
}
