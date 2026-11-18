"use client";

import { Bar, Demo, Mx, Window, fade, rise } from "./demo";

const cols = [
  { name: "saved", jobs: [{ role: "product designer", co: "northwind" }] },
  { name: "applied", jobs: [{ role: "design lead", co: "lumen", ghost: true }, { role: "ux researcher", co: "harbor" }] },
  { name: "interview", jobs: [] as { role: string; co: string }[] },
];

function Job({ role, co, strong }: { role: string; co: string; strong?: boolean }) {
  return (
    <div
      className={
        "rounded-[0.5em] border bg-surface px-[0.7em] py-[0.55em] " +
        (strong ? "border-current" : "border-border")
      }
    >
      <div className="text-[0.85em] font-medium leading-tight text-foreground">{role}</div>
      <div className="mt-[0.15em] text-[0.7em] text-muted">{co}</div>
    </div>
  );
}

/** A resume assembling beside a job tracker. Sample content only. */
export function ApplyPreview({ still }: { still?: boolean }) {
  return (
    <Demo still={still} accent="var(--apply)">
      <Window title="resume · tracker">
        <div className="grid h-full grid-cols-[0.9fr_1.1fr] gap-[1em]">
          <div className="flex flex-col gap-[0.7em] overflow-hidden rounded-[0.6em] border border-border bg-surface p-[1em]">
            <Mx variants={rise} custom={0.1}>
              <div className="text-[1.15em] font-semibold leading-none text-foreground">alex morgan</div>
              <div className="mt-[0.35em] text-[0.75em] text-(--accent)">product designer</div>
            </Mx>
            <Mx variants={fade} custom={0.35} className="space-y-[0.4em]">
              <Bar w="100%" />
              <Bar w="92%" />
              <Bar w="64%" />
            </Mx>
            <Mx variants={rise} custom={0.6}>
              <div className="text-[0.75em] font-medium text-foreground">experience</div>
              <div className="mt-[0.5em] space-y-[0.4em]">
                <Bar w="38%" className="bg-current/70" />
                <Bar w="96%" />
                <Bar w="80%" />
              </div>
            </Mx>
            <Mx variants={rise} custom={0.85} className="space-y-[0.4em]">
              <Bar w="44%" className="bg-current/70" />
              <Bar w="90%" />
              <Bar w="58%" />
            </Mx>
            <Mx variants={rise} custom={1.1} className="mt-auto flex gap-[0.4em]">
              {["research", "systems", "prototyping"].map((s) => (
                <span key={s} className="rounded-full border border-border px-[0.6em] py-[0.15em] text-[0.65em] text-muted">
                  {s}
                </span>
              ))}
            </Mx>
          </div>

          <div className="grid grid-cols-3 gap-[0.6em]">
            {cols.map((c, ci) => (
              <div key={c.name} className="flex flex-col gap-[0.5em]">
                <div className="text-[0.7em] text-muted">{c.name}</div>
                {c.jobs.map((j, ji) => {
                  const ghost = "ghost" in j && j.ghost;
                  return (
                    <Mx
                      key={j.role}
                      variants={ghost ? { off: { opacity: 0, y: "0.7em" }, on: { opacity: [0, 1, 1, 0], y: 0, transition: { duration: 1.4, delay: 1.3, times: [0, 0.25, 0.8, 1] } } } : rise}
                      custom={1.3 + ci * 0.15 + ji * 0.1}
                    >
                      <Job {...j} />
                    </Mx>
                  );
                })}
                {ci === 2 && (
                  <Mx
                    variants={{ off: { opacity: 0, x: "-120%" }, on: { opacity: 1, x: 0, transition: { duration: 0.7, delay: 2.5, ease: [0.22, 1, 0.36, 1] } } }}
                  >
                    <Job role="design lead" co="lumen" strong />
                  </Mx>
                )}
              </div>
            ))}
          </div>
        </div>
      </Window>
    </Demo>
  );
}
