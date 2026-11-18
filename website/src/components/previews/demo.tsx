"use client";

import {
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
  type HTMLMotionProps,
  type Variants,
} from "motion/react";
import { createContext, useContext, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;

type Ctx = { state: "on" | "off"; instant: boolean };
const DemoCtx = createContext<Ctx>({ state: "on", instant: true });

/**
 * Wraps an interface preview. `still` (or reduced motion) renders the settled final state
 * with no animation. Otherwise the sequence plays once when the preview enters the viewport.
 * Previews are decorative: the surrounding page carries the real content.
 */
export function Demo({
  children,
  still = false,
  accent,
  className,
}: {
  children: ReactNode;
  still?: boolean;
  /** CSS color, usually `var(--apply)`. Exposed to the preview as --accent. */
  accent: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const seen = useInView(ref, { once: true, amount: 0.45 });
  const instant = still || !!reduce;
  const state = instant || seen ? "on" : "off";
  return (
    <DemoCtx.Provider value={{ state, instant }}>
      <MotionConfig transition={instant ? { duration: 0 } : undefined}>
        <div
          ref={ref}
          aria-hidden
          className={cn("@container w-full text-(--accent)", className)}
          style={{ "--accent": accent } as React.CSSProperties}
        >
          {/* All sizes inside previews are in em, so a preview scales as one image. */}
          <div className="w-full select-none" style={{ fontSize: "2.35cqw" }}>
            {children}
          </div>
        </div>
      </MotionConfig>
    </DemoCtx.Provider>
  );
}

export const rise: Variants = {
  off: { opacity: 0, y: "0.7em" },
  on: (d: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay: d, ease: EASE } }),
};
export const fade: Variants = {
  off: { opacity: 0 },
  on: (d: number = 0) => ({ opacity: 1, transition: { duration: 0.45, delay: d, ease: EASE } }),
};

/** A motion.div that follows the enclosing Demo's state. */
export function Mx({ className, ...props }: HTMLMotionProps<"div">) {
  const { state, instant } = useContext(DemoCtx);
  return <motion.div initial={instant ? false : "off"} animate={state} className={className} {...props} />;
}

export function useDemoState() {
  const { state, instant } = useContext(DemoCtx);
  return { state, initial: instant ? (false as const) : ("off" as const) };
}

/** Window chrome shared by every preview: fixed 16:10 box so nothing shifts while it loads. */
export function Window({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative flex aspect-[16/10] w-full flex-col overflow-hidden rounded-[1em] border border-border bg-surface shadow-[0_1.5em_3em_-2em_rgb(0_0_0/0.45)]",
        className,
      )}
    >
      <div className="flex h-[2.6em] shrink-0 items-center gap-[0.6em] border-b border-border px-[1em] text-[0.8em] text-muted">
        <span className="size-[0.7em] rounded-full bg-current text-(--accent)" />
        {title}
      </div>
      <div className="relative min-h-0 flex-1 bg-surface-2/60 p-[1em]">{children}</div>
    </div>
  );
}

export function Bar({ w, className }: { w: string; className?: string }) {
  return <div className={cn("h-[0.5em] rounded-full bg-border", className)} style={{ width: w }} />;
}
