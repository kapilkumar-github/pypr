"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { apply, nav } from "@/lib/products";

const link =
  "inline-flex h-9 items-center rounded-full px-3 text-sm text-muted transition-colors hover:text-foreground";

export function Nav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-page items-center justify-between px-6">
        <div className="flex items-center gap-10">
          <Logo />
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className={link}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild size="sm" className="hidden md:inline-flex">
            <a href={apply.href}>
              Open {apply.name} <ArrowUpRight aria-hidden />
            </a>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="size-9 px-0 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </Button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-border/60 px-6 py-4 md:hidden">
          <ul className="space-y-1">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className="block py-2.5 text-base">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild size="md" className="mt-3 w-full">
            <a href={apply.href}>
              Open {apply.name} <ArrowUpRight aria-hidden />
            </a>
          </Button>
        </nav>
      )}
    </header>
  );
}
