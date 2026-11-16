import { STATUS_LABEL, type ProductStatus } from "@/lib/products";
import { cn } from "@/lib/utils";

const dot: Record<ProductStatus, string> = {
  live: "bg-brand",
  beta: "bg-foreground",
  "coming-soon": "border border-muted bg-transparent",
};

export function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted">
      <span className={cn("size-1.5 rounded-full", dot[status])} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}
