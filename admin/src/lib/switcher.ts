/**
 * Application switcher logic (docs 6). Pure and client-safe: the last section per product lives in a cookie so the server
 * can render the right link on first paint; keyboard movement wraps.
 */
export const LAST_COOKIE = "pypr_admin_last";

/** "/apps/pyprmotion/videos?x=1" → { app: "pyprmotion", section: "videos" }; null outside a product. */
export function parseAppPath(pathname: string): { app: string; section: string } | null {
  const m = /^\/apps\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?/.exec(pathname);
  return m ? { app: m[1], section: m[2] ?? "" } : null;
}

/** cookie text ↔ map; only known app ids and safe section slugs survive (the cookie is user-controlled). */
export function readLast(cookie: string | undefined, knownApps: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookie) return out;
  for (const part of decodeURIComponent(cookie).split(",")) {
    const [app, section] = part.split(":");
    if (knownApps.includes(app) && /^[a-z0-9-]{0,40}$/.test(section ?? "")) out[app] = section ?? "";
  }
  return out;
}
export function writeLast(map: Record<string, string>, app: string, section: string): string {
  const next = { ...map, [app]: section };
  return encodeURIComponent(Object.entries(next).map(([a, s]) => `${a}:${s}`).join(","));
}

/** Where "open <app>" goes: its last section when that section still exists in its navigation, else its overview. */
export function hrefFor(app: { id: string; route: string; sections: string[] }, last: Record<string, string>): string {
  const s = last[app.id];
  return s && app.sections.includes(s) ? `${app.route}/${s}` : app.route;
}

/** Arrow keys move through the list and wrap; Home and End jump. */
export function moveIndex(current: number, key: string, length: number): number {
  if (length === 0 || !["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return current;
  if (key === "ArrowDown") return (current + 1 + length) % length;
  if (key === "ArrowUp") return (current - 1 + length) % length;
  if (key === "Home") return 0;
  if (key === "End") return length - 1;
  return current;
}
