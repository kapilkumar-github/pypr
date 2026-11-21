/**
 * Customer credit ledger rules (docs section 9 "Cost vs credits"). Append-only; the balance is always the sum of
 * entries. Pure: credits.ts writes rows after `plan()` accepts them.
 *
 * Amounts are stored signed, so available = the plain sum of amounts. A job reserves credits (-N), and when it ends the
 * reservation is released (+N) and the real use is charged (-M). reserved = what reservations still hold, per related_ref.
 */
export type EntryType = "grant" | "reserve" | "release" | "charge" | "refund" | "adjust";
export interface CreditEntry { entryType: EntryType; amount: bigint; relatedRef?: string | null; idempotencyKey: string }

const SIGN: Record<EntryType, 1n | -1n | 0n> = { grant: 1n, refund: 1n, release: 1n, reserve: -1n, charge: -1n, adjust: 0n };

/** The stored (signed) amount for a request; `adjust` keeps the caller's sign. */
export function signed(type: EntryType, amount: bigint): bigint {
  if (type === "adjust") return amount;
  if (amount <= 0n) throw new Error(`${type} needs a positive amount`);
  return SIGN[type] * amount;
}

export function held(entries: CreditEntry[], ref: string): bigint {
  return entries.filter((e) => (e.relatedRef ?? "") === ref && (e.entryType === "reserve" || e.entryType === "release")).reduce((s, e) => s - e.amount, 0n);
}

export function balance(entries: CreditEntry[]): { available: bigint; reserved: bigint } {
  const available = entries.reduce((s, e) => s + e.amount, 0n);
  let reserved = 0n;
  for (const ref of new Set(entries.filter((e) => e.entryType === "reserve").map((e) => e.relatedRef ?? ""))) { const h = held(entries, ref); if (h > 0n) reserved += h; }
  return { available, reserved };
}

/**
 * Check a new entry against the current entries: idempotent (same key → the existing entry, nothing new), never takes the
 * available balance below zero except an explicit negative adjust, and a release can't return more than its reservation
 * still holds.
 */
export function plan(entries: CreditEntry[], req: { entryType: EntryType; amount: bigint; relatedRef?: string | null; idempotencyKey: string }):
  { ok: true; duplicate: boolean; entry: CreditEntry } | { ok: false; error: string } {
  const dup = entries.find((e) => e.idempotencyKey === req.idempotencyKey);
  if (dup) return dup.entryType === req.entryType ? { ok: true, duplicate: true, entry: dup } : { ok: false, error: "That idempotency key was used for a different entry." };
  let amount: bigint;
  try { amount = signed(req.entryType, req.amount); } catch (e) { return { ok: false, error: (e as Error).message }; }
  if (req.entryType === "adjust" && amount === 0n) return { ok: false, error: "An adjustment can't be zero." };
  const { available } = balance(entries);
  if ((req.entryType === "reserve" || req.entryType === "charge") && available + amount < 0n) return { ok: false, error: "Not enough credits." };
  if (req.entryType === "release") {
    if (req.amount > held(entries, req.relatedRef ?? "")) return { ok: false, error: "That reservation does not hold that many credits." };
  }
  return { ok: true, duplicate: false, entry: { entryType: req.entryType, amount, relatedRef: req.relatedRef ?? null, idempotencyKey: req.idempotencyKey } };
}
