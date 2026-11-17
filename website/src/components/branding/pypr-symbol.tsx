import { useId } from "react";
import { cn } from "@/lib/utils";

/*
 * Asymmetrical prism. Identical in both themes: only fills change.
 * Silhouette is an irregular triangle: apex P (upper right), long tapered tail T (bottom left),
 * short right edge P-Q. Interior junction J is off-centre and splits it into three unequal facets:
 * left (P,T,J) ~45%, bottom (T,Q,J) ~35%, right (P,J,Q) ~20% of the area.
 * Facet gaps are real negative space (SVG mask), not a background-coloured stroke.
 */
const P = "52 4";
const T = "3 50";
const Q = "62 40";
const J = "46.7 29.4";

const FACETS = {
  left: `M${P} L${T} L${J} Z`,
  bottom: `M${T} L${Q} L${J} Z`,
  right: `M${P} L${J} L${Q} Z`,
};

type Props = {
  className?: string;
  /** Accessible name. Omit when the symbol sits next to visible "pypr" text. */
  title?: string;
};

export function PyprSymbol({ className, title }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `pypr-${uid}-${name}`;
  const ref = (name: string) => `url(#${id(name)})`;
  const stops = (colors: string[]) =>
    colors.map((c, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />);

  return (
    <svg
      viewBox="0 0 66 54"
      className={cn("block h-[1em] w-auto shrink-0 overflow-visible", className)}
      style={{ aspectRatio: "66 / 54" }}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <mask id={id("mask")} maskUnits="userSpaceOnUse" x="0" y="0" width="66" height="54">
          {/* Rounded outer silhouette */}
          <polygon points={`${P} ${Q} ${T}`} fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
          {/* Thin separation lines between facets */}
          <path d={`M${J} L${P} M${J} L${T} M${J} L${Q}`} stroke="#000" strokeWidth="1.3" fill="none" />
        </mask>

        {/* Light: monochrome, subtle gloss */}
        <linearGradient id={id("m-left")} gradientUnits="userSpaceOnUse" x1="3" y1="50" x2="50" y2="8">
          {stops(["#3f3f3f", "#525252", "#666666"])}
        </linearGradient>
        <linearGradient id={id("m-bottom")} gradientUnits="userSpaceOnUse" x1="3" y1="50" x2="62" y2="40">
          {stops(["#0a0a0a", "#171717", "#262626"])}
        </linearGradient>
        <linearGradient id={id("m-right")} gradientUnits="userSpaceOnUse" x1="52" y1="4" x2="62" y2="40">
          {stops(["#8a8a8a", "#737373", "#5c5c5c"])}
        </linearGradient>
        <linearGradient id={id("m-sheen")} gradientUnits="userSpaceOnUse" x1="8" y1="44" x2="48" y2="10">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.22" />
        </linearGradient>

        {/* Dark: spectral */}
        <linearGradient id={id("s-left")} gradientUnits="userSpaceOnUse" x1="3" y1="50" x2="50" y2="8">
          {stops(["#22D3EE", "#3B82F6", "#8B5CF6"])}
        </linearGradient>
        <linearGradient id={id("s-bottom")} gradientUnits="userSpaceOnUse" x1="3" y1="50" x2="62" y2="40">
          {stops(["#06B6D4", "#4F46E5", "#9333EA"])}
        </linearGradient>
        <linearGradient id={id("s-right")} gradientUnits="userSpaceOnUse" x1="52" y1="4" x2="62" y2="40">
          {stops(["#D946EF", "#FB7185", "#F59E0B"])}
        </linearGradient>
      </defs>

      {title ? <title>{title}</title> : null}

      <g mask={ref("mask")} className="pypr-mono">
        <path d={FACETS.left} fill={ref("m-left")} />
        <path d={FACETS.bottom} fill={ref("m-bottom")} />
        <path d={FACETS.right} fill={ref("m-right")} />
        <path d={FACETS.left} fill={ref("m-sheen")} />
      </g>
      <g mask={ref("mask")} className="pypr-spectrum">
        <path d={FACETS.left} fill={ref("s-left")} />
        <path d={FACETS.bottom} fill={ref("s-bottom")} />
        <path d={FACETS.right} fill={ref("s-right")} />
      </g>
    </svg>
  );
}
