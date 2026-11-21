import "server-only";
import type { AdminApplication } from "@/registry/types.ts";
import { adapterGet, type AdapterResult } from "./adapter-client.ts";

/**
 * Product Admin API access (docs 8). Never reads a product's database. Results carry their state, so a screen can say
 * "Not connected" (no adapter or no credentials) or "Unavailable" (the product did not answer) instead of inventing data.
 */
export type { AdapterResult };

const cache = new Map<string, { at: number; value: AdapterResult<unknown> }>();

export async function fromProduct<T>(app: Pick<AdminApplication, "id" | "adapter">, path: string, opts: { cacheMs?: number; method?: "GET" | "POST"; body?: unknown } = {}): Promise<AdapterResult<T>> {
  if (!app.adapter) return { state: "not_connected", message: "This product has no Admin API yet." };
  const key = `${app.id}:${path}`;
  if (opts.cacheMs && (opts.method ?? "GET") === "GET") {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < opts.cacheMs) return hit.value as AdapterResult<T>;
  }
  const r = await adapterGet<T>({ url: process.env[app.adapter.urlEnv], token: process.env[app.adapter.tokenEnv] }, path, opts);
  if (opts.cacheMs && r.state === "ok") cache.set(key, { at: Date.now(), value: r });
  return r;
}
