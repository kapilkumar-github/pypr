import { test } from "node:test";
import assert from "node:assert/strict";
import { balance, plan, type CreditEntry } from "../src/lib/credits-calc.ts";

function apply(entries: CreditEntry[], req: Parameters<typeof plan>[1]) {
  const p = plan(entries, req);
  if (!p.ok) throw new Error(p.error);
  return p.duplicate ? entries : [...entries, p.entry];
}

test("reserve, release and charge for a job", () => {
  let e: CreditEntry[] = [];
  e = apply(e, { entryType: "grant", amount: 100n, idempotencyKey: "g1" });
  e = apply(e, { entryType: "reserve", amount: 30n, relatedRef: "job1", idempotencyKey: "r1" });
  assert.deepEqual(balance(e), { available: 70n, reserved: 30n });
  e = apply(e, { entryType: "release", amount: 30n, relatedRef: "job1", idempotencyKey: "x1" });
  e = apply(e, { entryType: "charge", amount: 22n, relatedRef: "job1", idempotencyKey: "c1" });
  assert.deepEqual(balance(e), { available: 78n, reserved: 0n });
});

test("idempotent: the same key twice records once; a different entry with that key is refused", () => {
  let e: CreditEntry[] = [];
  e = apply(e, { entryType: "grant", amount: 50n, idempotencyKey: "k" });
  e = apply(e, { entryType: "grant", amount: 50n, idempotencyKey: "k" });
  assert.equal(e.length, 1);
  assert.equal(balance(e).available, 50n);
  const p = plan(e, { entryType: "charge", amount: 1n, idempotencyKey: "k" });
  assert.equal(p.ok, false);
});

test("no overspending, no over-release, no zero or negative typed amounts", () => {
  const e: CreditEntry[] = [{ entryType: "grant", amount: 10n, idempotencyKey: "g" }];
  assert.equal(plan(e, { entryType: "reserve", amount: 11n, idempotencyKey: "r" }).ok, false);
  assert.equal(plan(e, { entryType: "charge", amount: 11n, idempotencyKey: "c" }).ok, false);
  assert.equal(plan(e, { entryType: "release", amount: 1n, relatedRef: "nojob", idempotencyKey: "x" }).ok, false);
  assert.equal(plan(e, { entryType: "grant", amount: 0n, idempotencyKey: "z" }).ok, false);
  assert.equal(plan(e, { entryType: "grant", amount: -5n, idempotencyKey: "n" }).ok, false);
  assert.equal(plan(e, { entryType: "adjust", amount: 0n, idempotencyKey: "a" }).ok, false);
});

test("an explicit negative adjustment may correct a balance", () => {
  const e = apply([{ entryType: "grant", amount: 10n, idempotencyKey: "g" }], { entryType: "adjust", amount: -4n, idempotencyKey: "a" });
  assert.equal(balance(e).available, 6n);
});
