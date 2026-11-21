import { formatMicros } from "@/lib/money.ts";

/**
 * Small server-rendered charts (dataviz skill): one series, one hue, thin marks, recessive axes, native hover titles,
 * and the numbers always beside or under the marks so nothing depends on colour.
 */

/** Horizontal bars for "cost by X": label, bar, value. */
export function CostBars({ rows, color = "var(--muted)" }: { rows: { key: string; label: string; cost: bigint; sub?: string }[]; color?: string }) {
  const max = rows.reduce((m, r) => (r.cost > m ? r.cost : m), 0n);
  if (!rows.length) return null;
  return (
    <ul className="space-y-2">
      {rows.map((r) => {
        const pct = max > 0n ? Number((r.cost * 1000n) / max) / 10 : 0;
        return (
          <li key={r.key} className="grid grid-cols-[minmax(6rem,10rem)_1fr_minmax(9rem,auto)] items-center gap-3" title={`${r.label}: ${formatMicros(r.cost)}${r.sub ? ` · ${r.sub}` : ""}`}>
            <span className="truncate text-muted">{r.label}</span>
            <span className="h-2 rounded-full bg-surface-3" aria-hidden>
              <span className="block h-2 rounded-full" style={{ width: `${Math.max(pct, r.cost > 0n ? 1.5 : 0)}%`, background: color }} />
            </span>
            <span className="num text-right">{formatMicros(r.cost)}{r.sub && <span className="ml-2 text-[12px] text-faint">{r.sub}</span>}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Daily columns over the last N days (missing days drawn as zero), with a table fallback for screen readers. */
export function DailyColumns({ data, days = 30, color = "var(--muted)" }: { data: { day: string; cost: bigint }[]; days?: number; color?: string }) {
  const map = new Map(data.map((d) => [d.day, d.cost]));
  const today = new Date();
  const series = Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (days - 1 - i))).toISOString().slice(0, 10);
    return { day: d, cost: map.get(d) ?? 0n };
  });
  const max = series.reduce((m, r) => (r.cost > m ? r.cost : m), 0n);
  const W = 600, H = 120, gap = 2, bw = W / days - gap;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="h-36 w-full" role="img" aria-label={`Daily cost, last ${days} days, peak ${formatMicros(max)}`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--border)" />
        {series.map((s, i) => {
          const h = max > 0n ? (Number((s.cost * 1000n) / max) / 1000) * (H - 4) : 0;
          return (
            <g key={s.day}>
              <rect x={i * (bw + gap)} y={0} width={bw + gap} height={H} fill="transparent"><title>{`${s.day}: ${formatMicros(s.cost)}`}</title></rect>
              {h > 0 && <rect x={i * (bw + gap)} y={H - Math.max(h, 2)} width={bw} height={Math.max(h, 2)} rx={Math.min(3, bw / 2)} fill={color} pointerEvents="none" />}
            </g>
          );
        })}
        <text x="0" y={H + 14} fontSize="11" fill="var(--faint)">{series[0].day}</text>
        <text x={W} y={H + 14} fontSize="11" fill="var(--faint)" textAnchor="end">{series.at(-1)!.day}</text>
        <text x={W} y="10" fontSize="11" fill="var(--faint)" textAnchor="end">peak {formatMicros(max)}</text>
      </svg>
      <figcaption className="sr-only">
        <table><tbody>{series.filter((s) => s.cost > 0n).map((s) => <tr key={s.day}><td>{s.day}</td><td>{formatMicros(s.cost)}</td></tr>)}</tbody></table>
      </figcaption>
    </figure>
  );
}
