"use server";

import { revalidatePath } from "next/cache";
import { actorOf, sessionFor } from "@/lib/auth.ts";
import { audit } from "@/lib/audit.ts";
import { syncAll } from "@/lib/sync.ts";

/** "Sync now": pull new cost events from every connected product (costs.sync, Pypr-wide). */
export async function syncNowAction(): Promise<{ text: string }> {
  const s = await sessionFor("costs.sync");
  const r = await syncAll();
  await audit(actorOf(s), { action: "costs.sync", targetType: "ledger", after: r });
  revalidatePath("/", "layout");
  return { text: r.map((x) => `${x.product}: ${x.state === "ok" ? `+${x.added}` : x.message}`).join(" · ") };
}
