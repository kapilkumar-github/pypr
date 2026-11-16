import type { ProductId } from "@/lib/products";

/** Abstract per-product illustrations. Colors come from the product accent token via currentColor. */
export function ProductVisual({ id }: { id: ProductId }) {
  return (
    <svg
      viewBox="0 0 320 168"
      className="h-full w-full"
      fill="none"
      role="img"
      aria-hidden
    >
      <rect x="0.5" y="0.5" width="319" height="167" rx="12" className="fill-surface-2 stroke-border" />
      {id === "apply" && (
        <g>
          <rect x="28" y="24" width="112" height="120" rx="8" className="fill-surface stroke-border" />
          <rect x="42" y="40" width="40" height="6" rx="3" fill="currentColor" />
          <rect x="42" y="58" width="84" height="4" rx="2" className="fill-border" />
          <rect x="42" y="70" width="70" height="4" rx="2" className="fill-border" />
          <rect x="42" y="82" width="78" height="4" rx="2" className="fill-border" />
          <rect x="42" y="102" width="84" height="4" rx="2" className="fill-border" />
          <rect x="42" y="114" width="56" height="4" rx="2" className="fill-border" />
          <rect x="164" y="24" width="128" height="52" rx="8" className="fill-surface stroke-border" />
          <circle cx="184" cy="50" r="10" stroke="currentColor" strokeWidth="1.5" />
          <path d="M179.5 50.5l3.5 3.5 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="204" y="43" width="64" height="5" rx="2.5" className="fill-border" />
          <rect x="204" y="54" width="44" height="4" rx="2" className="fill-border" />
          <rect x="164" y="92" width="128" height="52" rx="8" className="fill-surface stroke-border" />
          <rect x="180" y="106" width="56" height="5" rx="2.5" fill="currentColor" opacity="0.7" />
          <rect x="180" y="118" width="96" height="4" rx="2" className="fill-border" />
        </g>
      )}
      {id === "board" && (
        <g>
          <rect x="28" y="24" width="150" height="120" rx="8" className="fill-surface stroke-border" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect
              key={i}
              x={44 + i * 22}
              y={124 - [28, 48, 36, 70, 58, 86][i]}
              width="12"
              height={[28, 48, 36, 70, 58, 86][i]}
              rx="3"
              fill="currentColor"
              opacity={0.35 + i * 0.13}
            />
          ))}
          <rect x="194" y="24" width="98" height="54" rx="8" className="fill-surface stroke-border" />
          <path d="M206 64l16-14 14 8 20-20 20 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="194" y="90" width="98" height="54" rx="8" className="fill-surface stroke-border" />
          <circle cx="243" cy="117" r="18" stroke="currentColor" strokeWidth="6" opacity="0.35" />
          <path d="M243 99a18 18 0 0 1 17 12" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        </g>
      )}
      {id === "flow" && (
        <g>
          <rect x="28" y="24" width="264" height="84" rx="8" className="fill-surface stroke-border" />
          <circle cx="160" cy="66" r="18" fill="currentColor" opacity="0.15" />
          <path d="M155 58l14 8-14 8z" fill="currentColor" />
          <rect x="28" y="120" width="264" height="24" rx="6" className="fill-surface stroke-border" />
          <rect x="36" y="128" width="64" height="8" rx="3" fill="currentColor" opacity="0.8" />
          <rect x="104" y="128" width="40" height="8" rx="3" fill="currentColor" opacity="0.45" />
          <rect x="148" y="128" width="88" height="8" rx="3" fill="currentColor" opacity="0.25" />
          <rect x="240" y="128" width="44" height="8" rx="3" className="fill-border" />
        </g>
      )}
    </svg>
  );
}
