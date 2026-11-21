import "server-only";
import { APPLICATIONS } from "@/registry/applications";
import { fromProduct, type AdapterResult } from "./adapters.ts";

/** Per-product summary from its Admin API (docs 8), cached 60 s per process. */
export interface ProductSummary {
  product: string; environment: string; generatedAt: string;
  users: { total: number | null; active30d: number | null } | null;
  counts: Record<string, number>;
  jobs: { queued: number; running: number; review: number; failed: number; held?: number };
  warnings: string[];
}
export async function summaries(ids?: string[]): Promise<Record<string, AdapterResult<ProductSummary>>> {
  const apps = APPLICATIONS.filter((a) => !ids || ids.includes(a.id));
  const res = await Promise.all(apps.map((a) => fromProduct<ProductSummary>(a, "/summary", { cacheMs: 60_000 })));
  return Object.fromEntries(apps.map((a, i) => [a.id, res[i]]));
}
