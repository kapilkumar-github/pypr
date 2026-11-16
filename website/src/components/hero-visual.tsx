/** Three independent product nodes orbiting one shared core. */
export function HeroVisual() {
  const nodes = [
    { cx: 90, cy: 120, cls: "text-apply", label: "Apply" },
    { cx: 330, cy: 70, cls: "text-board", label: "Board" },
    { cx: 300, cy: 290, cls: "text-flow", label: "Flow" },
  ];
  return (
    <svg viewBox="0 0 420 380" className="h-auto w-full" fill="none" role="img" aria-label="Three independent products connected to one Pypr core">
      <circle cx="210" cy="190" r="150" className="stroke-border" strokeDasharray="2 6" />
      <circle cx="210" cy="190" r="95" className="stroke-border" />
      {nodes.map((n) => (
        <line key={n.label} x1="210" y1="190" x2={n.cx} y2={n.cy} className="stroke-border" />
      ))}
      <circle cx="210" cy="190" r="30" className="fill-surface stroke-border" />
      <circle cx="210" cy="190" r="9" className="fill-brand" />
      {nodes.map((n) => (
        <g key={n.label} className={n.cls}>
          <rect x={n.cx - 34} y={n.cy - 34} width="68" height="68" rx="16" className="fill-surface" stroke="currentColor" strokeWidth="1.5" />
          <rect x={n.cx - 16} y={n.cy - 16} width="32" height="6" rx="3" fill="currentColor" />
          <rect x={n.cx - 16} y={n.cy - 4} width="22" height="4" rx="2" fill="currentColor" opacity="0.5" />
          <rect x={n.cx - 16} y={n.cy + 6} width="28" height="4" rx="2" fill="currentColor" opacity="0.3" />
        </g>
      ))}
    </svg>
  );
}
