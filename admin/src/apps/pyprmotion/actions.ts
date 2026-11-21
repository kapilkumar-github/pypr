"use server";

import { revalidatePath } from "next/cache";
import { actorOf, sessionFor } from "@/lib/auth.ts";
import { audit } from "@/lib/audit.ts";
import { checkHighRisk } from "@/lib/rbac.ts";
import { environment } from "@/lib/env.ts";
import { appendCredit } from "@/lib/credits.ts";
import type { EntryType } from "@/lib/credits-calc.ts";
import { motionPost } from "./api";

export type FormState = { ok: boolean; message: string | null };
const APP = "pyprmotion";

/** Retry a failed step in Motion (jobs.retry, high risk). Audited whether Motion accepts it or not. */
export async function retryVideoAction(videoId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const s = await sessionFor("jobs.retry", APP);
  const reason = String(form.get("reason") ?? ""), confirm = String(form.get("confirm") ?? "");
  const bad = checkHighRisk({ reason, confirm }, environment(), APP);
  if (bad) return { ok: false, message: bad };
  const r = await motionPost<{ ok: boolean; status?: string; error?: string }>(`/videos/${encodeURIComponent(videoId)}/retry`, { reason });
  await audit(actorOf(s), { action: "jobs.retry", product: APP, targetType: "video", targetId: videoId, reason, after: r.state === "ok" ? r.data : { error: r.message } });
  revalidatePath(`/apps/${APP}`, "layout");
  return r.state === "ok" ? { ok: true, message: `Retried. Motion status: ${r.data.status ?? "queued"}.` } : { ok: false, message: r.message };
}

/** Grant or adjust customer credits (credits.adjust, high risk). Integer credits only. */
export async function adjustCreditsAction(_prev: FormState, form: FormData): Promise<FormState> {
  const s = await sessionFor("credits.adjust", APP);
  const reason = String(form.get("reason") ?? ""), confirm = String(form.get("confirm") ?? "");
  const bad = checkHighRisk({ reason, confirm }, environment(), APP);
  if (bad) return { ok: false, message: bad };
  const account = String(form.get("account") ?? "").trim();
  const type = String(form.get("type") ?? "") as EntryType;
  const raw = String(form.get("amount") ?? "").trim();
  if (!/^[a-z0-9._:@-]{1,80}$/i.test(account)) return { ok: false, message: "Account is letters, numbers and . _ : @ - only." };
  if (!["grant", "adjust", "refund"].includes(type)) return { ok: false, message: "Pick grant, refund or adjust." };
  if (!/^-?\d{1,12}$/.test(raw)) return { ok: false, message: "Credits are a whole number." };
  const key = String(form.get("key") ?? "");
  if (!/^[a-f0-9-]{36}$/.test(key)) return { ok: false, message: "Reload the page and try again." };
  try {
    const r = await appendCredit(actorOf(s), APP, account, { entryType: type, amount: BigInt(raw), idempotencyKey: key, reason });
    revalidatePath(`/apps/${APP}/credits`);
    return { ok: true, message: r.duplicate ? "Already recorded (same request)." : `Recorded. ${account} now has ${r.balance.available} credits.` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
