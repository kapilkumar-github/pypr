"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { products } from "@/lib/products";
import { cn } from "@/lib/utils";

const dot = { apply: "bg-apply", board: "bg-board", motion: "bg-motion" } as const;

function ProductList({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  return (
    <ul className={className}>
      {products.map((p) => (
        <li key={p.id}>
          <a
            href={p.href}
            onClick={onNavigate}
            className="group flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-surface-2"
          >
            <span className={cn("mt-2 size-2 shrink-0 rounded-full", dot[p.id])} aria-hidden />
            <span>
              <span className="block text-sm font-medium">{p.name}</span>
              <span className="block text-sm text-muted">{p.short}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Nav() {
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        wrap.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [menu]);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-page items-center justify-between px-6">
        <div className="flex items-center gap-10">
          <Logo />
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            <div ref={wrap} className="relative">
              <button
                type="button"
                aria-expanded={menu}
                aria-controls="product-menu"
                onClick={() => setMenu((v) => !v)}
                className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm text-muted transition-colors hover:text-foreground"
              >
                Products
                <ChevronDown className={cn("size-3.5 transition-transform", menu && "rotate-180")} aria-hidden />
              </button>
              {menu && (
                <div
                  id="product-menu"
                  className="absolute left-0 top-full mt-3 w-[22rem] rounded-2xl border border-border bg-surface p-2 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.5)]"
                >
                  <ProductList onNavigate={() => setMenu(false)} />
                </div>
              )}
            </div>
            <Link href="/#about" className="inline-flex h-9 items-center rounded-full px-3 text-sm text-muted transition-colors hover:text-foreground">
              About
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild size="sm" className="hidden md:inline-flex">
            <Link href="/#products">Explore products</Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="size-9 px-0 md:hidden"
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
            aria-controls="mobile-nav"
            onClick={() => setMobile((v) => !v)}
          >
            {mobile ? <X aria-hidden /> : <Menu aria-hidden />}
          </Button>
        </div>
      </div>
      {mobile && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-border/60 px-3 py-3 md:hidden">
          <ProductList onNavigate={() => setMobile(false)} />
          <div className="mt-2 flex items-center gap-2 border-t border-border/60 px-3 pt-3">
            <Link href="/#about" onClick={() => setMobile(false)} className="py-2 text-sm">
              About
            </Link>
            <Button asChild size="sm" className="ml-auto">
              <Link href="/#products" onClick={() => setMobile(false)}>
                Explore products
              </Link>
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
}
