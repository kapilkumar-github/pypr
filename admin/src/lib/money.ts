/**
 * Money without floating point. Amounts are integer micro-units (1 USD = 1,000,000 micros) held as bigint; prices are
 * exact decimal strings. Conversions parse decimal text digit by digit. Pure: no imports, safe in tests and on the client.
 */
export const MICROS = 1_000_000n;

/** "0.000697" | "1e-7" | 0.000697 → micros, rounded half away from zero at the 7th decimal. null for null/blank/garbage. */
export function toMicros(value: string | number | null | undefined): bigint | null {
  if (value === null || value === undefined) return null;
  let s = typeof value === "number" ? (Number.isFinite(value) ? String(value) : "") : value.trim();
  if (!s) return null;
  // expand exponent notation ("6.97e-4") into plain decimal text
  const exp = /^([+-]?)(\d+)(?:\.(\d*))?e([+-]?\d+)$/i.exec(s);
  if (exp) {
    const [, sign, int, frac = "", e] = exp;
    const digits = int + frac;
    const point = int.length + Number(e);
    s = sign + (point <= 0 ? "0." + "0".repeat(-point) + digits : point >= digits.length ? digits + "0".repeat(point - digits.length) : digits.slice(0, point) + "." + digits.slice(point));
  }
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (!m[2] && !m[3])) return null;
  const neg = m[1] === "-";
  const int = BigInt(m[2] || "0");
  const frac = (m[3] ?? "").padEnd(7, "0");
  let micros = int * MICROS + BigInt(frac.slice(0, 6));
  if (Number(frac[6]) >= 5) micros += 1n; // half up on the magnitude
  return neg ? -micros : micros;
}

/** Exact decimal string → scaled bigint with `scale` decimals (truncates beyond; prices have at most 10). */
export function decimalToScaled(value: string, scale: number): bigint {
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(value.trim());
  if (!m || (!m[2] && !m[3])) throw new Error(`Not a decimal: ${value}`);
  const v = BigInt((m[2] || "0") + (m[3] ?? "").padEnd(scale, "0").slice(0, scale));
  return m[1] === "-" ? -v : v;
}

/** units × price-per-unitSize → micros, rounded half up once at the end. price is a decimal string. */
export function costMicros(units: bigint, price: string, unitSize: bigint): bigint {
  if (unitSize <= 0n) throw new Error("unitSize must be positive");
  const SCALE = 10; // prices are numeric(20,10)
  const p = decimalToScaled(price, SCALE); // price × 10^10
  const num = units * p * MICROS; // micros × 10^10 × unitSize
  const den = unitSize * 10n ** BigInt(SCALE);
  const q = num / den, r = num % den;
  return r * 2n >= den ? q + 1n : q;
}

/** micros → "$0.000697" style text; `digits` decimals (default: 2 for ≥ $1, else up to 6 significant). */
export function formatMicros(micros: bigint | null | undefined, currency = "USD", digits?: number): string {
  if (micros === null || micros === undefined) return "–";
  const neg = micros < 0n, a = neg ? -micros : micros;
  const d = digits ?? (a >= MICROS ? 2 : a >= 10_000n ? 4 : 6);
  const whole = a / MICROS;
  const frac = (a % MICROS).toString().padStart(6, "0");
  // round the fraction to d digits, half up
  let f = BigInt(frac.slice(0, d) || "0");
  let w = whole;
  if (d < 6 && Number(frac[d]) >= 5) { f += 1n; if (f.toString().length > d) { f = 0n; w += 1n; } }
  const fracText = d ? "." + f.toString().padStart(d, "0") : "";
  const sym = currency === "USD" ? "$" : `${currency} `;
  return `${neg ? "-" : ""}${sym}${w.toLocaleString("en-US")}${fracText}`;
}

export const sumMicros = (xs: (bigint | null | undefined)[]): bigint => xs.reduce<bigint>((s, x) => s + (x ?? 0n), 0n);

/** gross margin in basis points (10000 = 100%); null when revenue is zero or unknown */
export function marginBps(revenue: bigint | null, cost: bigint | null): number | null {
  if (revenue === null || cost === null || revenue === 0n) return null;
  return Number(((revenue - cost) * 10000n) / revenue);
}
