import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveCost, estimate, priceFor, type PriceVersion, type UsageUnits } from "../src/lib/pricing-calc.ts";

const v = (o: Partial<PriceVersion>): PriceVersion => ({ id: 1, provider: "openrouter", model: "m", operation: "*", unitKind: "tokens", unitSize: 1_000_000n, inputPrice: "3", outputPrice: "15", cachedPrice: null, unitPrice: null, currency: "USD", effectiveFrom: new Date("2026-01-01"), effectiveTo: null, active: true, ...o });
const use = (o: Partial<UsageUnits>): UsageUnits => ({ provider: "openrouter", model: "m", operation: "script_generation", occurredAt: new Date("2026-06-01"), unitKind: "tokens", inputUnits: 1000n, outputUnits: 2000n, cachedUnits: null, images: null, renderSeconds: null, ...o });

test("the version in force when the usage happened is used, not today's", () => {
  const old = v({ id: 1, effectiveFrom: new Date("2026-01-01"), effectiveTo: new Date("2026-07-01"), inputPrice: "3", active: false });
  const now = v({ id: 2, effectiveFrom: new Date("2026-07-01"), inputPrice: "2" });
  assert.equal(priceFor([old, now], use({ occurredAt: new Date("2026-06-30T23:59:59Z") }))?.id, 1);
  assert.equal(priceFor([old, now], use({ occurredAt: new Date("2026-07-01T00:00:00Z") }))?.id, 2);
  assert.equal(priceFor([old, now], use({ occurredAt: new Date("2025-12-31") })), null);
});

test("a step-specific price beats the wildcard", () => {
  const any = v({ id: 1, operation: "*" }), script = v({ id: 2, operation: "script_generation" });
  assert.equal(priceFor([any, script], use({}))?.id, 2);
  assert.equal(priceFor([any, script], use({ operation: "chat" }))?.id, 1);
});

test("estimate: tokens in + out, and null when units are missing (never guessed)", () => {
  // 1000 × $3/M + 2000 × $15/M = 0.003 + 0.03 = $0.033
  assert.equal(estimate(v({}), use({})), 33_000n);
  assert.equal(estimate(v({}), use({ inputUnits: null, outputUnits: null })), null);
  assert.equal(estimate(v({ outputPrice: null }), use({})), null);
  assert.equal(estimate(v({ unitKind: "images", unitSize: 1n, unitPrice: "0.04" }), use({ images: 3 })), 120_000n);
  assert.equal(estimate(v({ unitKind: "images", unitSize: 1n, unitPrice: "0.04" }), use({ images: null })), null);
});

test("effective cost prefers the actual charge, then the registry, then the product estimate", () => {
  assert.deepEqual(effectiveCost(500n, false, 400n), { micros: 500n, basis: "actual" });
  assert.deepEqual(effectiveCost(500n, true, 400n), { micros: 400n, basis: "registry" });
  assert.deepEqual(effectiveCost(500n, true, null), { micros: 500n, basis: "product_estimate" });
  assert.deepEqual(effectiveCost(null, false, null), { micros: null, basis: "none" });
});
