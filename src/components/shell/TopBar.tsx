import { Star } from "lucide-react";
import Link from "next/link";

import { CommandButton } from "@/components/controls/CommandPalette";
import { ThemeToggle } from "@/components/controls/ThemeToggle";
import { MobileNav, NavLinks } from "@/components/shell/NavLinks";
import { siteConfig } from "@/config/site";
import { formatStars, getStarCount } from "@/lib/github";

interface TopBarProps {
  variantIds: readonly string[];
}

export async function TopBar({ variantIds }: TopBarProps) {
  const stars = await getStarCount();
  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border bg-surface-1">
      <div className="flex h-full items-center gap-3 px-3 sm:px-4">
        <Link
          href="/"
          className="mr-2 rounded-sm px-1 font-mono text-[13px] font-semibold tracking-[0.08em] text-fg"
          aria-label={`${siteConfig.name} home`}
        >
          {siteConfig.wordmark.split("/").map((part, i, arr) => (
            <span key={part}>
              {part}
              {i < arr.length - 1 && <span className="text-accent-text">/</span>}
            </span>
          ))}
        </Link>
        <NavLinks defaultVariant={siteConfig.defaultVariant} variantIds={variantIds} />
        <div className="ml-auto flex items-center gap-1">
          <CommandButton />
          <a
            href={siteConfig.repo.url}
            target="_blank"
            rel="noreferrer"
            className="hidden h-8 items-center gap-1.5 rounded-sm border border-border px-2.5 text-[13px] text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg sm:inline-flex"
            aria-label={stars === null ? "GitHub repository" : `GitHub repository, ${stars} stars`}
          >
            <span>GitHub</span>
            {stars !== null && (
              <>
                <span aria-hidden className="h-3.5 w-px bg-border" />
                <Star aria-hidden className="size-3.5" strokeWidth={1.5} />
                <span className="num font-mono text-xs">{formatStars(stars)}</span>
              </>
            )}
          </a>
          <ThemeToggle />
          <MobileNav defaultVariant={siteConfig.defaultVariant} variantIds={variantIds} />
        </div>
      </div>
    </header>
  );
}
