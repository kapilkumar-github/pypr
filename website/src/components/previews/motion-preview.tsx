"use client";

import { Check, Play } from "lucide-react";
import { Demo, EASE, Mx, Window, fade, rise } from "./demo";

const scenes = [
  { w: "24%", o: 0.9, label: "hook" },
  { w: "30%", o: 0.6, label: "setup" },
  { w: "26%", o: 0.4, label: "demo" },
  { w: "20%", o: 0.25, label: "close" },
];

const clip = (d: number) => ({
  off: { opacity: 0, scaleX: 0.6 },
  on: { opacity: 1, scaleX: 1, transition: { duration: 0.45, delay: d, ease: EASE } },
});

/** An idea becoming scenes on a timeline, then a publishing step. Sample content only. */
export function MotionPreview({ still }: { still?: boolean }) {
  return (
    <Demo still={still} accent="var(--motion)">
      <Window title="new video">
        <div className="flex h-full flex-col gap-[0.9em]">
          <div className="grid min-h-0 flex-1 grid-cols-[1fr_1.1fr] gap-[1em]">
            <div className="rounded-[0.6em] border border-border bg-surface p-[0.9em]">
              <div className="text-[0.7em] text-muted">idea</div>
              <Mx
                className="mt-[0.4em] text-[0.95em] leading-snug text-foreground"
                variants={{
                  off: { clipPath: "inset(0 100% 0 0)" },
                  on: { clipPath: "inset(0 0% 0 0)", transition: { duration: 1, ease: "linear", delay: 0.2 } },
                }}
              >
                a one-minute explainer on how tides work
              </Mx>
              <Mx variants={fade} custom={1.4} className="mt-[0.7em] flex gap-[0.4em]">
                {["script", "voice", "scenes"].map((s) => (
                  <span key={s} className="flex items-center gap-[0.3em] rounded-full border border-border px-[0.6em] py-[0.15em] text-[0.65em] text-muted">
                    <Check className="size-[1em]" aria-hidden />
                    {s}
                  </span>
                ))}
              </Mx>
            </div>
            <Mx variants={rise} custom={1.2} className="relative flex items-center justify-center rounded-[0.6em] border border-border bg-current/10">
              <span className="flex size-[3em] items-center justify-center rounded-full bg-(--accent) text-surface">
                <Play className="size-[1.2em] fill-current" aria-hidden />
              </span>
              <span className="absolute bottom-[0.6em] left-[0.8em] text-[0.65em] text-muted">scene 1 · 0:00</span>
            </Mx>
          </div>

          <div className="rounded-[0.6em] border border-border bg-surface p-[0.7em]">
            <div className="relative flex gap-[0.4em]">
              {scenes.map((s, i) => (
                <Mx
                  key={s.label}
                  variants={clip(1.8 + i * 0.25)}
                  className="h-[2.2em] origin-left rounded-[0.35em] bg-(--accent) px-[0.5em] pt-[0.4em] text-[0.65em] text-surface"
                  style={{ width: s.w, opacity: s.o }}
                >
                  {s.label}
                </Mx>
              ))}
            </div>
          </div>
        </div>

        <Mx
          variants={{
            off: { opacity: 0, y: "1em" },
            on: { opacity: 1, y: 0, transition: { duration: 0.6, delay: 3.2, ease: EASE } },
          }}
          className="absolute bottom-[6.4em] right-[1.6em] w-[40%] rounded-[0.7em] border border-border bg-surface p-[0.9em] shadow-[0_1em_2em_-1em_rgb(0_0_0/0.5)]"
        >
          <div className="text-[0.7em] text-muted">publish to youtube</div>
          <div className="mt-[0.3em] text-[0.85em] font-medium leading-tight text-foreground">how tides work</div>
          <div className="mt-[0.7em] flex items-center gap-[0.5em] text-[0.75em]">
            <span className="rounded-full bg-(--accent) px-[0.9em] py-[0.3em] font-medium text-surface">publish</span>
            <span className="text-muted">public</span>
          </div>
        </Mx>
      </Window>
    </Demo>
  );
}
