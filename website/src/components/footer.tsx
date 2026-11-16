import Link from "next/link";
import { Logo } from "@/components/logo";
import { nav, products } from "@/lib/products";

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-page gap-12 px-6 py-16 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-xs space-y-4">
          <Logo />
          <p className="text-sm text-muted">
            An independent software company building AI-powered products.
          </p>
        </div>
        <nav aria-label="Products">
          <h2 className="mb-4 text-sm font-medium">Products</h2>
          <ul className="space-y-3 text-sm text-muted">
            {products.map((p) => (
              <li key={p.id}>
                <a href={p.href} className="transition-colors hover:text-foreground">
                  {p.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Company">
          <h2 className="mb-4 text-sm font-medium">Company</h2>
          <ul className="space-y-3 text-sm text-muted">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-foreground">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto max-w-page border-t border-border px-6 py-6 text-sm text-muted">
        © 2026 Pypr. All rights reserved.
      </div>
    </footer>
  );
}
