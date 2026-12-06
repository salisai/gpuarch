"use client";

import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { useExplorer } from "@/store/explorer";

const CommandPaletteDialog = dynamic(() => import("@/components/controls/CommandPaletteDialog"), { ssr: false });

export interface PageLink {
  label: string;
  href: string;
  keywords?: string[];
}

/**
 * ⌘K / Ctrl+K command palette. The shortcut listener is tiny and always mounted; the dialog
 * (cmdk + Radix) is code-split and only downloaded the first time the palette opens.
 */
export function CommandPalette({ pages }: { pages: PageLink[] }) {
  const open = useExplorer((s) => s.paletteOpen);
  const setOpen = useExplorer((s) => s.setPaletteOpen);
  const [used, setUsed] = useState(false);
  if (open && !used) setUsed(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useExplorer.getState().paletteOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  return used ? <CommandPaletteDialog pages={pages} /> : null;
}

/** Top-bar button that opens the palette and advertises the shortcut. */
export function CommandButton() {
  const setOpen = useExplorer((s) => s.setPaletteOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Search units (Ctrl+K)"
      className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-sm border border-border bg-surface-1 px-2.5 text-xs text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg"
    >
      <Search className="size-3.5" strokeWidth={1.5} aria-hidden />
      <span className="hidden lg:inline">Search units</span>
      <kbd className="hidden rounded-xs border border-border px-1 font-mono text-[10px] lg:inline">Ctrl K</kbd>
    </button>
  );
}
