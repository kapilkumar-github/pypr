import { test } from "node:test";
import assert from "node:assert/strict";
import { costMicros, formatMicros, marginBps, sumMicros, toMicros } from "../src/lib/money.ts";

test("toMicros parses decimal text exactly, half up at the 7th decimal", () => {
  assert.equal(toMicros("0.000697"), 697n);
  assert.equal(toMicros("1"), 1_000_000n);
  assert.equal(toMicros("0.0000005"), 1n);
  assert.equal(toMicros("0.0000004"), 0n);
  assert.equal(toMicros("-0.25"), -250_000n);
  assert.equal(toMicros("6.97e-4"), 697n);
  assert.equal(toMicros("1.5E2"), 150_000_000n);
  assert.equal(toMicros(""), null);
  assert.equal(toMicros("abc"), null);
  assert.equal(toMicros(null), null);
});

test("floating-point traps do not leak in: 0.1 + 0.2 in micros is exact", () => {
  assert.equal(sumMicros([toMicros("0.1"), toMicros("0.2")]), toMicros("0.3"));
  assert.equal(sumMicros([1n, null, undefined, 2n]), 3n);
});

test("costMicros multiplies by a decimal price per unit size, one rounding", () => {
  // 1,234 tokens at $3 per 1M tokens = $0.003702
  assert.equal(costMicros(1234n, "3", 1_000_000n), 3702n);
  // Kokoro: 10,000 characters at $0.62 per 1M = $0.0062
  assert.equal(costMicros(10_000n, "0.62", 1_000_000n), 6200n);
  // 1 token at $0.0000001 per token = 0.1 micros → rounds to 0
  assert.equal(costMicros(1n, "0.0000001", 1n), 0n);
  // 5 tokens at $0.0000001 = 0.5 micros → rounds half up to 1
  assert.equal(costMicros(5n, "0.0000001", 1n), 1n);
  assert.throws(() => costMicros(1n, "1", 0n));
});

test("formatMicros", () => {
  assert.equal(formatMicros(4_800_000n), "$4.80");
  assert.equal(formatMicros(632_300n), "$0.6323");
  assert.equal(formatMicros(1_407n), "$0.001407");
  assert.equal(formatMicros(-2_500_000n), "-$2.50");
  assert.equal(formatMicros(null), "–");
});

test("marginBps needs revenue", () => {
  assert.equal(marginBps(null, 1n), null);
  assert.equal(marginBps(1_000_000n, 250_000n), 7500);
});
