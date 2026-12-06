"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useRef } from "react";
import { flushSync } from "react-dom";

import { motionConfig, motionTokens } from "@/config/motion";
import { cn } from "@/lib/utils";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Theme switch with the circular View Transition reveal (DESIGN_SYSTEM §5.2).
 * Fallback: a short cross-fade (`.theme-fading`). Reduced motion: instant swap.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    const current =
      resolvedTheme ?? (document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
    const next = current === "dark" ? "light" : "dark";
    const root = document.documentElement;

    if (prefersReducedMotion()) {
      setTheme(next);
      return;
    }

    if (typeof document.startViewTransition !== "function") {
      root.classList.add("theme-fading");
      setTheme(next);
      window.setTimeout(() => root.classList.remove("theme-fading"), motionConfig.themeFadeMs);
      return;
    }

    const rect = buttonRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth;
    const y = rect ? rect.top + rect.height / 2 : 0;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const transition = document.startViewTransition(() => {
      flushSync(() => setTheme(next));
    });

    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          {
            duration: motionTokens.themeReveal.durationMs,
            easing: motionTokens.themeReveal.easing,
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {
        /* transition skipped (e.g. tab hidden): the theme is already applied */
      });
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggle}
      aria-label="Toggle color theme"
      title="Toggle theme"
      className={cn(
        "relative inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg pointer-coarse:size-9",
        className,
      )}
    >
      {/* Both icons are always rendered; CSS picks one per theme, so there is no hydration flash. */}
      <Sun
        aria-hidden
        strokeWidth={1.5}
        className="theme-icon absolute size-4 rotate-90 opacity-0 dark:rotate-0 dark:opacity-100"
      />
      <Moon
        aria-hidden
        strokeWidth={1.5}
        className="theme-icon absolute size-4 rotate-0 opacity-100 dark:-rotate-90 dark:opacity-0"
      />
    </button>
  );
}
