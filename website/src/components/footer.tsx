import Link from "next/link";
import { Logo } from "@/components/logo";
import { products } from "@/lib/products";

export function Footer() {
  return (
    <footer className="overflow-hidden border-t border-border">
      <div className="mx-auto grid max-w-page gap-12 px-6 pt-16 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-xs space-y-4">
          <Logo />
          <p className="text-sm text-muted">Independent software tools from one small maker.</p>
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
          <h2 className="mb-4 text-sm font-medium">pypr</h2>
          <ul className="space-y-3 text-sm text-muted">
            <li>
              <Link href="/#about" className="transition-colors hover:text-foreground">
                About
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-12 flex max-w-page items-center justify-between px-6 text-sm text-muted">
        <span>© 2026 pypr</span>
      </div>
      {/* Engraved wordmark: decorative, cut off by the page edge. */}
      <div
        aria-hidden
        className="engraved pointer-events-none mt-6 select-none text-center font-display text-[30vw] font-bold leading-[0.85] tracking-[-0.06em] md:text-[26vw]"
      >
        pypr
      </div>
    </footer>
  );
}
