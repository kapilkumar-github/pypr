"use client";

import { motion, useInView, useReducedMotion, type Variants } from "motion/react";
import { useRef } from "react";
import { PyprSymbol } from "@/components/branding/pypr-symbol";
import { ApplyPreview } from "@/components/previews";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The one authored moment on the page: light enters the prism, one beam reaches pyprapply,
 * dashed beams mark where the next tools attach. Plays once when it enters the viewport;
 * with reduced motion it renders settled.
 */
export function PrismStage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const on = reduce || seen;
  const initial = reduce ? false : "off";
  const animate = on ? "on" : "off";

  const draw = {
    off: { pathLength: 0, opacity: 0 },
    on: { pathLength: 1, opacity: 1, transition: { duration: 0.9, ease: EASE, delay: 0.15 } },
  };
  // Dashes are in screen pixels (non-scaling stroke), so these fade in instead of drawing.
  const ghost = {
    off: { opacity: 0 },
    on: { opacity: 0.5, transition: { duration: 0.8, ease: EASE, delay: 0.9 } },
  };
  const lift = (delay: number): Variants => ({
    off: { opacity: 0, y: 16 },
    on: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE, delay } },
  });

  return (
    <div ref={ref} className="mx-auto max-w-6xl">
      <div aria-hidden className="flex flex-col items-center">
        <motion.span
          initial={initial}
          animate={animate}
          variants={{ off: { scaleY: 0, opacity: 0 }, on: { scaleY: 1, opacity: 1, transition: { duration: 0.5, ease: EASE } } }}
          className="h-14 w-px origin-top bg-linear-to-b from-transparent to-foreground md:h-20"
        />
        <span className="inline-flex" style={{ fontSize: "clamp(84px, 11vw, 128px)" }}>
          <PyprSymbol />
        </span>
      </div>

      <svg
        aria-hidden
        viewBox="0 0 1000 100"
        preserveAspectRatio="none"
        className="-mt-1 block h-12 w-full overflow-visible md:h-24"
      >
        <defs>
          <linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
            <stop offset="0" stopColor="var(--foreground)" />
            <stop offset="1" stopColor="var(--apply)" />
          </linearGradient>
        </defs>
        <g className="hidden md:inline">
          <motion.path
            d="M500 0 C 500 62, 110 38, 110 100"
            fill="none"
            stroke="var(--muted)"
            strokeWidth={1.5}
            strokeDasharray="4 6"
            vectorEffect="non-scaling-stroke"
            initial={initial}
            animate={animate}
            variants={ghost}
          />
          <motion.path
            d="M500 0 C 500 62, 890 38, 890 100"
            fill="none"
            stroke="var(--muted)"
            strokeWidth={1.5}
            strokeDasharray="4 6"
            vectorEffect="non-scaling-stroke"
            initial={initial}
            animate={animate}
            variants={ghost}
          />
        </g>
        <motion.path
          d="M500 0 L500 100"
          fill="none"
          stroke="url(#beam)"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          initial={initial}
          animate={animate}
          variants={draw}
        />
      </svg>

      <div className="grid items-stretch gap-3 md:grid-cols-[22fr_50fr_22fr] md:gap-[3%]">
        <Slot delay={1.5} initial={initial} animate={animate} lift={lift} />
        <motion.figure
          initial={initial}
          animate={animate}
          variants={lift(0.8)}
          className="m-0 min-w-0"
        >
          <ApplyPreview still={!!reduce} />
          <figcaption className="mt-3 text-center text-xs text-muted">
            pyprapply: a resume and the job tracker. Sample data.
          </figcaption>
        </motion.figure>
        <Slot delay={1.65} initial={initial} animate={animate} lift={lift} />
      </div>
    </div>
  );
}

function Slot({
  delay,
  initial,
  animate,
  lift,
}: {
  delay: number;
  initial: false | "off";
  animate: "on" | "off";
  lift: (d: number) => Variants;
}) {
  return (
    <motion.div
      aria-hidden
      initial={initial}
      animate={animate}
      variants={lift(delay)}
      className="hidden min-h-48 flex-col justify-end rounded-2xl border border-dashed border-border p-5 md:flex"
    >
      <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">Next tool</span>
    </motion.div>
  );
}
