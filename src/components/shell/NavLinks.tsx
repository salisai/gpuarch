"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { getMainNav } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

interface NavLinksProps {
  defaultVariant: string;
  variantIds: readonly string[];
}

export function NavLinks({ defaultVariant, variantIds }: NavLinksProps) {
  const pathname = usePathname();
  const items = getMainNav(defaultVariant, variantIds);
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-sm px-2.5 py-1.5 text-[13px] text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg",
              active && "text-fg",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile menu: a disclosure panel under the top bar. */
export function MobileNav({ defaultVariant, variantIds }: NavLinksProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = getMainNav(defaultVariant, variantIds);

  // Close whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-sm text-fg-muted hover:bg-surface-3 hover:text-fg"
      >
        {open ? <X className="size-4" strokeWidth={1.5} /> : <Menu className="size-4" strokeWidth={1.5} />}
      </button>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="fixed inset-x-0 top-14 z-50 border-b border-border bg-surface-1 px-4 py-2 shadow-float"
        >
          <ul>
            {items.map((item) => {
              const active = item.match(pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center rounded-sm px-2 text-[15px] text-fg-muted hover:bg-surface-3 hover:text-fg",
                      active && "text-fg",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
