"use client";

import { motion } from "motion/react";
import { Demo, EASE, Mx, Window, fade, useDemoState } from "./demo";

const rows = [
  ["jan", "42.1", "8.2k"],
  ["feb", "47.8", "9.1k"],
  ["mar", "45.3", "8.7k"],
  ["apr", "58.0", "11.4k"],
  ["may", "63.2", "12.9k"],
  ["jun", "71.5", "14.2k"],
];
const heights = [38, 52, 46, 66, 76, 92];

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={"rounded-[0.6em] border border-border bg-surface p-[0.8em] " + (className ?? "")}>{children}</div>;
}

function Charts() {
  const { state, initial } = useDemoState();
  const t = { duration: 0.9, ease: EASE };
  return (
    <div className="grid min-h-0 grid-rows-[1.25fr_1fr] gap-[0.8em]">
      <Panel className="flex flex-col">
        <div className="text-[0.7em] text-muted">revenue by month</div>
        <div className="mt-[0.6em] flex min-h-0 flex-1 items-end gap-[0.6em]">
          {heights.map((h, i) => (
            <motion.div
              key={i}
              className="flex-1 origin-bottom rounded-t-[0.25em] bg-current"
              style={{ height: `${h}%`, opacity: 0.35 + i * 0.13 }}
              initial={initial === false ? false : { scaleY: 0 }}
              animate={{ scaleY: state === "on" ? 1 : 0 }}
              transition={{ ...t, delay: state === "on" ? 1.7 + i * 0.07 : 0 }}
            />
          ))}
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-[0.8em]">
        <Panel className="flex flex-col">
          <div className="text-[0.7em] text-muted">visits</div>
          <svg viewBox="0 0 100 40" className="mt-[0.4em] min-h-0 w-full flex-1" fill="none" preserveAspectRatio="none">
            <motion.path
              d="M2 34 L20 28 L38 31 L56 18 L76 12 L98 4"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              initial={initial === false ? false : { pathLength: 0 }}
              animate={{ pathLength: state === "on" ? 1 : 0 }}
              transition={{ duration: 1.1, delay: state === "on" ? 2.1 : 0, ease: EASE }}
            />
          </svg>
        </Panel>
        <Panel className="flex items-center justify-center">
          <svg viewBox="0 0 40 40" className="h-full max-h-[5.5em] w-auto" fill="none">
            <circle cx="20" cy="20" r="14" stroke="currentColor" strokeOpacity="0.2" strokeWidth="6" />
            <motion.circle
              cx="20"
              cy="20"
              r="14"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              transform="rotate(-90 20 20)"
              initial={initial === false ? false : { pathLength: 0 }}
              animate={{ pathLength: state === "on" ? 0.68 : 0 }}
              transition={{ duration: 1, delay: state === "on" ? 2.3 : 0, ease: EASE }}
            />
          </svg>
        </Panel>
      </div>
    </div>
  );
}

/** Tabular data turning into charts. Sample numbers only. */
export function BoardPreview({ still }: { still?: boolean }) {
  return (
    <Demo still={still} accent="var(--board)">
      <Window title="sales.csv · dashboard">
        <div className="grid h-full grid-cols-[0.85fr_1.15fr] gap-[1em]">
          <Mx
            variants={{ off: { opacity: 1 }, on: { opacity: [1, 1, 0.55], transition: { duration: 1.8, times: [0, 0.8, 1] } } }}
          >
            <Panel className="h-full">
              <div className="grid grid-cols-3 gap-x-[0.6em] text-[0.75em] tabular-nums">
                {["month", "revenue", "visits"].map((h) => (
                  <div key={h} className="border-b border-border pb-[0.5em] text-muted">
                    {h}
                  </div>
                ))}
                {rows.map((r, i) =>
                  r.map((c, j) => (
                    <Mx key={`${i}-${j}`} variants={fade} custom={0.1 + i * 0.12} className="py-[0.5em] text-foreground">
                      {c}
                    </Mx>
                  )),
                )}
              </div>
            </Panel>
          </Mx>
          <Charts />
        </div>
      </Window>
    </Demo>
  );
}
