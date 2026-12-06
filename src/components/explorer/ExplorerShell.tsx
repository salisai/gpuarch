"use client";

import type { ReactNode } from "react";

import { Explorer } from "@/components/explorer/Explorer";

interface ExplorerShellProps {
  variantId: string;
  /** Server-rendered panel content for the current route (the page). */
  panel: ReactNode;
}

/** Client boundary: mounts the persistent explorer next to the route's panel content. */
export function ExplorerShell({ variantId, panel }: ExplorerShellProps) {
  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-[480px] flex-col">
      <Explorer
        variantId={variantId}
        renderPanel={() => (
          <aside
            aria-label="Unit details"
            className="hidden w-[380px] shrink-0 overflow-y-auto border-l border-border bg-surface-1 lg:block"
          >
            {panel}
          </aside>
        )}
      />
    </div>
  );
}
