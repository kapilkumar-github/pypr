import { cn } from "@/lib/utils";
import { PyprSymbol } from "./pypr-symbol";

const SIZES = {
  sm: 18,
  md: 24,
  lg: 36,
  xl: 56,
} as const;

type Props = {
  variant?: "full" | "symbol" | "wordmark";
  size?: keyof typeof SIZES;
  className?: string;
};

/**
 * Pypr logo. `size` is the prism height in px; the wordmark scales from it.
 * Theme is CSS-only (`.dark` on <html>, see globals.css): no JS redraw, no layout shift.
 */
export function PyprLogo({ variant = "full", size = "md", className }: Props) {
  const px = SIZES[size];

  if (variant === "symbol") {
    return <PyprSymbol title="Pypr" className={className} />;
  }

  const wordmark = (
    <span className="font-display font-bold leading-none tracking-[-0.045em] text-foreground">pypr</span>
  );

  if (variant === "wordmark") {
    return (
      <span className={cn("inline-flex items-center", className)} style={{ fontSize: px * 0.9 }}>
        {wordmark}
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-[0.2em]", className)} style={{ fontSize: px }}>
      <PyprSymbol />
      <span style={{ fontSize: "0.9em", transform: "translateY(-0.1em)" }} className="inline-flex">
        {wordmark}
      </span>
    </span>
  );
}
