import { ArrowUpRight } from "lucide-react";
import { PrismStage } from "@/components/prism-stage";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { apply } from "@/lib/products";

const principles = [
  {
    title: "AI by design",
    text: "Intelligence is part of how each tool works, not a feature added on top.",
  },
  {
    title: "Built for simplicity",
    text: "Each tool does one job clearly, with fewer settings and fewer steps.",
  },
  {
    title: "Independent by purpose",
    text: "Every product has its own address, its own data and its own pace. Use one without the others.",
  },
  {
    title: "Honest status",
    text: "Beta is called beta. We describe what exists and nothing else.",
  },
];

const heading =
  "font-display font-semibold leading-[1.05] tracking-[-0.04em] text-balance";

export default function Home() {
  return (
    <>
      <section aria-labelledby="hero-title" className="mx-auto max-w-page px-6 pb-24 pt-14 md:pt-20">
        <div className="mx-auto max-w-4xl text-center">
          <h1
            id="hero-title"
            className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] text-balance sm:text-6xl md:text-7xl"
          >
            Tools for your next move.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted text-balance md:text-xl">
            pypr builds focused software tools. The first one, pyprapply, helps you get hired:
            resume, interview practice and every application in one place.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <a href={apply.href}>
                Open {apply.name} <ArrowUpRight aria-hidden />
              </a>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <a href="#about">About pypr</a>
            </Button>
          </div>
        </div>
        <div className="mt-12 md:mt-16">
          <PrismStage />
        </div>
      </section>

      <section id="pyprapply" aria-labelledby="apply-title" className="border-t border-border">
        <div className="mx-auto grid max-w-page gap-14 px-6 py-24 md:py-32 lg:grid-cols-[5fr_6fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="flex items-center gap-3 text-sm font-medium">
              <span className="size-2 rounded-full bg-apply" aria-hidden />
              {apply.name}
              <StatusBadge status={apply.status} />
            </p>
            <h2 id="apply-title" className={`mt-5 text-4xl md:text-5xl ${heading}`}>
              {apply.tagline}
            </h2>
            <p className="mt-5 max-w-md text-lg text-muted text-pretty">{apply.description}</p>
            <div className="mt-8">
              <Button asChild size="lg">
                <a href={apply.href}>
                  Open {apply.name} <ArrowUpRight aria-hidden />
                </a>
              </Button>
            </div>
          </div>
          <ul className="border-t border-border">
            {apply.capabilities.map((c) => (
              <li key={c.title} className="grid gap-2 border-b border-border py-7 md:grid-cols-[1fr_1.4fr] md:gap-8">
                <h3 className="font-display text-xl font-semibold tracking-[-0.02em]">{c.title}</h3>
                <p className="text-muted text-pretty">{c.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="about" aria-labelledby="about-title" className="border-t border-border bg-surface/50">
        <div className="mx-auto max-w-page px-6 py-24 md:py-32">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-20">
            <h2 id="about-title" className={`text-4xl md:text-5xl ${heading}`}>
              One maker. Tools that each do one job.
            </h2>
            <div className="max-w-lg space-y-5 text-lg text-muted text-pretty">
              <p>
                pypr is a small software company. {apply.name} is the first product, and more tools
                will be added here as they are ready.
              </p>
              <p>
                We use AI where it helps and keep everything else simple. Each product stands alone,
                with a shared standard of care and nothing more.
              </p>
            </div>
          </div>
          <ul className="mt-16 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {principles.map((p) => (
              <li key={p.title} className="border-t border-foreground/80 pt-5">
                <h3 className="font-display text-lg font-semibold tracking-[-0.02em]">{p.title}</h3>
                <p className="mt-2 text-sm text-muted text-pretty">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="cta-title" className="border-t border-border">
        <div className="mx-auto flex max-w-page flex-col items-start gap-8 px-6 py-24 md:flex-row md:items-end md:justify-between md:py-28">
          <div>
            <h2 id="cta-title" className={`text-4xl md:text-5xl ${heading}`}>
              Build your first resume.
            </h2>
            <p className="mt-4 max-w-md text-lg text-muted">
              {apply.name} is in beta. Open it and start with the resume builder.
            </p>
          </div>
          <Button asChild size="lg">
            <a href={apply.href}>
              Open {apply.name} <ArrowUpRight aria-hidden />
            </a>
          </Button>
        </div>
      </section>
    </>
  );
}
