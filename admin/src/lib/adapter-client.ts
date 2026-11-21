/** HTTP client for a product Admin API. No framework imports, so the sync script can use it too. */
export type AdapterResult<T> = { state: "ok"; data: T } | { state: "not_connected"; message: string } | { state: "unavailable"; message: string };

export async function adapterGet<T>(conn: { url?: string; token?: string }, path: string, opts: { method?: "GET" | "POST"; body?: unknown; timeoutMs?: number } = {}): Promise<AdapterResult<T>> {
  if (!conn.url || !conn.token) return { state: "not_connected", message: "The Admin API address or token is not configured." };
  try {
    const res = await fetch(`${conn.url.replace(/\/$/, "")}/api/admin/v1${path}`, {
      method: opts.method ?? "GET",
      headers: { authorization: `Bearer ${conn.token}`, ...(opts.body ? { "content-type": "application/json" } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
      cache: "no-store",
    });
    const j = await res.json().catch(() => null);
    if (res.status === 401 || res.status === 503) return { state: "not_connected", message: res.status === 401 ? "The product refused the Admin API token." : "The product's Admin API is not configured." };
    if (!res.ok) return { state: "unavailable", message: (j as { error?: string } | null)?.error ?? `The product answered ${res.status}.` };
    return { state: "ok", data: j as T };
  } catch (e) {
    return { state: "unavailable", message: (e as Error).name === "TimeoutError" ? "The product did not answer in time." : "The product could not be reached." };
  }
}
