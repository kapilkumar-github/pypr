import { ArrowUpRight, Check } from "lucide-react";
import { ProductVisual } from "@/components/product-visual";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/products";

const accent = { apply: "text-apply", board: "text-board", flow: "text-flow" } as const;

export function ProductCard({ product }: { product: Product }) {
  const available = product.status !== "coming-soon";
  const body = (
    <>
      <div className={cn("mb-6 aspect-[320/168] overflow-hidden rounded-xl", accent[product.id])}>
        <ProductVisual id={product.id} />
      </div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
          {product.category}
        </p>
        <StatusBadge status={product.status} />
      </div>
      <h3 className="font-display text-2xl font-semibold tracking-tight">{product.name}</h3>
      <p className={cn("mt-1 font-medium", accent[product.id])}>{product.tagline}</p>
      <p className="mt-3 text-muted">{product.description}</p>
      <ul className="mt-6 space-y-2 text-sm">
        {product.capabilities.map((c) => (
          <li key={c} className="flex gap-2.5">
            <Check className={cn("mt-0.5 size-4 shrink-0", accent[product.id])} aria-hidden />
            <span>{c}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-8 text-sm font-medium">
        {available ? (
          <span className="inline-flex items-center gap-1.5">
            Visit {product.name}
            <ArrowUpRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
          </span>
          ) : (
          <span className="text-muted">Launching soon</span>
        )}
      </div>
    </>
  );

  const base =
    "group flex h-full flex-col rounded-2xl border border-border bg-surface p-6 transition duration-300";
  return available ? (
    <a
      href={product.href}
      className={cn(base, "hover:-translate-y-1 hover:border-muted/60 hover:shadow-lg hover:shadow-black/10")}
    >
      {body}
    </a>
  ) : (
    <div className={base}>{body}</div>
  );
}
