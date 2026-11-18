"use client";

import { motion, useReducedMotion } from "motion/react";
import { Preview } from "@/components/previews";
import { cn } from "@/lib/utils";

const cards = [
  { id: "board", cls: "col-span-2 order-first md:absolute md:left-[25%] md:top-0 md:z-10 md:w-[50%]", delay: 0.1 },
  { id: "apply", cls: "md:absolute md:left-0 md:top-[14%] md:w-[35%]", delay: 0.35 },
  { id: "motion", cls: "md:absolute md:right-0 md:top-[20%] md:w-[35%]", delay: 0.55 },
] as const;

/** Three settled previews. They enter once on load, then stay still. */
export function HeroComposition() {
  const reduce = useReducedMotion();
  return (
    <div className="grid grid-cols-2 gap-3 md:relative md:block md:aspect-[11/4.4]">
      {cards.map((c) => (
        <motion.div
          key={c.id}
          className={cn("transition-transform duration-500 hover:-translate-y-1", c.cls)}
          initial={reduce ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: c.delay, ease: [0.22, 1, 0.36, 1] }}
        >
          <Preview id={c.id} still />
        </motion.div>
      ))}
    </div>
  );
}
