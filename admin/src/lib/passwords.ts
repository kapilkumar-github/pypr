import crypto from "node:crypto";

/** scrypt password hashes: "scrypt$N$r$p$salt$hash" (base64url). Constant-time compare. */
const N = 16384, R = 8, P = 1, LEN = 64;
export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw.normalize("NFKC"), salt, LEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", N, R, P, salt.toString("base64url"), h.toString("base64url")].join("$");
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [kind, n, r, p, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "base64url");
  const got = crypto.scryptSync(pw.normalize("NFKC"), Buffer.from(salt, "base64url"), want.length, { N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024 });
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
/** Same work as a real check, so a missing account takes as long as a wrong password. */
const DUMMY = hashPassword(crypto.randomBytes(12).toString("hex"));
export const burnTime = (pw: string) => { verifyPassword(pw, DUMMY); };
export function passwordProblem(pw: string): string | null {
  if (pw.length < 12) return "Use at least 12 characters.";
  if (pw.length > 200) return "That is too long.";
  return null;
}
