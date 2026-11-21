"use server";

import { revalidatePath } from "next/cache";
import { actorOf, sessionFor } from "@/lib/auth.ts";
import { addPrice, validatePrice, type NewPrice } from "@/lib/pricing.ts";
import { checkHighRisk } from "@/lib/rbac.ts";
import { environment } from "@/lib/env.ts";

export async function addPriceAction(_prev: { ok: boolean; message: string | null }, f: FormData) {
  const s = await sessionFor("pricing.manage");
  const str = (k: string) => String(f.get(k) ?? "").trim();
  const reason = str("reason");
  const bad = checkHighRisk({ reason, confirm: str("confirm") }, environment(), "pricing");
  if (bad) return { ok: false, message: bad };
  const p: NewPrice = {
    provider: str("provider"), model: str("model"), operation: str("operation") || "*", unitKind: str("unitKind") as NewPrice["unitKind"], unitSize: str("unitSize"),
    inputPrice: str("inputPrice"), outputPrice: str("outputPrice"), cachedPrice: str("cachedPrice"), unitPrice: str("unitPrice"), currency: str("currency").toUpperCase() || "USD",
    region: str("region") || "global", effectiveFrom: str("effectiveFrom"), source: str("source"), lastVerifiedAt: str("lastVerifiedAt") || new Date().toISOString().slice(0, 10),
  };
  const err = validatePrice(p);
  if (err) return { ok: false, message: err };
  try {
    const id = await addPrice(actorOf(s), p, reason);
    revalidatePath("/costs/pricing");
    return { ok: true, message: `Saved as version #${id}. New syncs use it for usage on or after ${p.effectiveFrom}; past rows keep their price.` };
  } catch (e) { return { ok: false, message: (e as Error).message }; }
}
