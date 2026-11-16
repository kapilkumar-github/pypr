import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { HeroVisual } from "@/components/hero-visual";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { principles, products } from "@/lib/products";

export default function Home() {
  return (
    <>
      <section className="mx-auto grid max-w-page items-center gap-12 px-6 py-20 md:py-28 lg:grid-cols-[1.2fr_1fr]">
        <Reveal>
          <p className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-muted">
            Pypr — software, independently built
          </p>
          <h1 className="font-display text-5xl font-semibold leading-[1.02] tracking-[-0.04em] text-balance md:text-7xl">
            Intelligent products. Built for what&apos;s next.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted text-pretty">
            A growing ecosystem of AI-powered tools designed to help you create,
            understand, and move forward.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="#products">
                Explore Products <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="#about">Discover Pypr</Link>
            </Button>
          </div>
        </Reveal>
        <Reveal delay={0.1} className="mx-auto w-full max-w-md lg:max-w-none">
          <HeroVisual />
        </Reveal>
      </section>

      <section id="products" aria-labelledby="products-title" className="border-t border-border">
        <div className="mx-auto max-w-page px-6 py-24">
          <SectionHeading id="products-title" eyebrow="Products" title="One ecosystem. Different possibilities." />
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {products.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.08}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="philosophy" aria-labelledby="philosophy-title" className="border-t border-border bg-surface">
        <div className="mx-auto max-w-page px-6 py-24">
          <SectionHeading id="philosophy-title" eyebrow="Philosophy" title="Less busywork. More possibility." />
          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {principles.map((p, i) => (
              <li key={p.title}>
                <Reveal delay={i * 0.08}>
                  <span className="font-mono text-sm text-brand">0{i + 1}</span>
                  <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight">{p.title}</h3>
                  <p className="mt-3 text-muted">{p.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="about" aria-labelledby="ecosystem-title" className="border-t border-border">
        <div className="mx-auto grid max-w-page gap-12 px-6 py-24 lg:grid-cols-2">
          <div>
            <SectionHeading id="ecosystem-title" eyebrow="Ecosystem" title="Made to grow." />
            <p className="mt-6 max-w-lg text-lg text-muted text-pretty">
              Pypr is an independent software company. Every product runs on its
              own, with its own focus, and shares one engineering philosophy and
              design language. New products join the ecosystem without disturbing
              the ones already here.
            </p>
          </div>
          <ul className="grid content-start gap-3 sm:grid-cols-2" aria-label="Ecosystem">
            {products.map((p) => (
              <li key={p.id} className="rounded-xl border border-border bg-surface p-4 text-sm font-medium">
                {p.name}
              </li>
            ))}
            <li className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">
              More on the way
            </li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="cta-title" className="border-t border-border">
        <div className="mx-auto max-w-page px-6 py-24 text-center">
          <h2
            id="cta-title"
            className="mx-auto max-w-3xl font-display text-4xl font-semibold tracking-[-0.03em] text-balance md:text-6xl"
          >
            Find your next favorite tool.
          </h2>
          <div className="mt-10">
            <Button asChild size="lg">
              <Link href="#products">
                Explore Products <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
