import { ArrowUpRight, Check } from "lucide-react";
import Link from "next/link";
import { HeroComposition } from "@/components/hero-composition";
import { Preview } from "@/components/previews";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { products, type Product } from "@/lib/products";
import { cn } from "@/lib/utils";

const accent = { apply: "var(--apply)", board: "var(--board)", motion: "var(--motion)" } as const;
const dot = { apply: "bg-apply", board: "bg-board", motion: "bg-motion" } as const;

function style(p: Product) {
  return { "--accent": accent[p.id] } as React.CSSProperties;
}

function Tile({ p }: { p: Product }) {
  return (
    <li
      style={style(p)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors duration-300 hover:border-(--accent)"
    >
      <div className="bg-[color-mix(in_oklab,var(--accent)_8%,var(--surface-2))] p-5 pb-0">
        <div className="translate-y-3 transition-transform duration-500 group-hover:translate-y-1">
          <Preview id={p.id} still />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-2xl font-medium tracking-[-0.03em]">{p.name}</h3>
          <StatusBadge status={p.status} />
        </div>
        <p className="text-muted">{p.short}</p>
        <a
          href={p.href}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-(--accent) after:absolute after:inset-0"
        >
          Explore {p.name} <ArrowUpRight className="size-4" aria-hidden />
        </a>
      </div>
    </li>
  );
}

function Showcase({ p, flip, wide }: { p: Product; flip?: boolean; wide?: boolean }) {
  const text = (
    <div className={cn("flex flex-col justify-center", wide && "max-w-xl")}>
      <p className="flex items-center gap-3 text-sm font-medium">
        <span className={cn("size-2 rounded-full", dot[p.id])} aria-hidden />
        {p.name}
        <StatusBadge status={p.status} />
      </p>
      <h2
        id={`${p.id}-title`}
        className="mt-5 font-display text-4xl font-medium leading-[1.05] tracking-[-0.04em] text-balance md:text-5xl"
      >
        {p.tagline}
      </h2>
      <p className="mt-5 max-w-md text-lg text-muted text-pretty">{p.description}</p>
      <ul className="mt-6 space-y-2.5 text-sm">
        {p.capabilities.map((c) => (
          <li key={c} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-(--accent)" aria-hidden />
            {c}
          </li>
        ))}
      </ul>
      <div className="mt-8">
        <Button asChild size="lg">
          <a href={p.href}>
            Explore {p.name} <ArrowUpRight aria-hidden />
          </a>
        </Button>
      </div>
    </div>
  );
  const demo = <Preview id={p.id} />;
  return (
    <section
      id={p.id}
      aria-labelledby={`${p.id}-title`}
      style={style(p)}
      className="border-t border-border"
    >
      <div
        className={cn(
          "mx-auto max-w-page px-6 py-24 md:py-32",
          wide ? "grid gap-14" : "grid items-center gap-14 lg:grid-cols-2 lg:gap-20",
        )}
      >
        {wide ? (
          <>
            {text}
            <div className="mx-auto w-full max-w-4xl">{demo}</div>
          </>
        ) : (
          <>
            <div className={cn(flip && "lg:order-2")}>{text}</div>
            <div className={cn("w-full", flip && "lg:order-1")}>{demo}</div>
          </>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const [apply, board, motion] = products;
  return (
    <>
      <section aria-labelledby="hero-title" className="mx-auto max-w-page px-6 pb-24 pt-14 md:pt-20">
        <div className="mx-auto max-w-5xl text-center">
          <h1
            id="hero-title"
            className="font-display text-5xl font-medium leading-[1] tracking-[-0.05em] text-balance sm:text-6xl md:text-7xl"
          >
            Tools for your next move.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted text-balance md:text-xl">
            Build your career. Make sense of data. Bring ideas to video.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="#products">Explore products</Link>
            </Button>
          </div>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm" aria-label="Products">
            {products.map((p) => (
              <li key={p.id}>
                <a
                  href={p.href}
                  className="inline-flex min-h-9 items-center gap-2 text-muted transition-colors hover:text-foreground"
                >
                  <span className={cn("size-2 rounded-full", dot[p.id])} aria-hidden />
                  {p.name}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mx-auto mt-16 max-w-6xl md:mt-20">
          <HeroComposition />
        </div>
      </section>

      <section id="products" aria-labelledby="products-title" className="border-t border-border">
        <div className="mx-auto max-w-page px-6 py-24 md:py-32">
          <h2
            id="products-title"
            className="max-w-2xl font-display text-4xl font-medium leading-[1.05] tracking-[-0.04em] text-balance md:text-5xl"
          >
            Three tools. Three audiences. One maker.
          </h2>
          <p className="mt-5 max-w-xl text-lg text-muted text-pretty">
            Each product stands alone, with its own focus and its own home. Use one, or all of them.
          </p>
          <ul className="mt-14 grid gap-5 lg:grid-cols-3">
            {products.map((p) => (
              <Tile key={p.id} p={p} />
            ))}
          </ul>
        </div>
      </section>

      <Showcase p={apply} />
      <Showcase p={board} flip />
      <Showcase p={motion} wide />

      <section id="about" aria-labelledby="about-title" className="border-t border-border">
        <div className="mx-auto grid max-w-page gap-8 px-6 py-24 md:py-32 lg:grid-cols-2 lg:gap-20">
          <h2
            id="about-title"
            className="font-display text-4xl font-medium leading-[1.05] tracking-[-0.04em] text-balance md:text-5xl"
          >
            Thoughtful, useful software.
          </h2>
          <div className="max-w-lg space-y-5 text-lg text-muted text-pretty">
            <p>
              pypr makes software tools that do one job clearly. We use AI where it helps and keep
              everything else simple.
            </p>
            <p>
              Every product is independent, with its own audience, its own address and its own pace.
              They share a maker and a standard of care, nothing more.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
