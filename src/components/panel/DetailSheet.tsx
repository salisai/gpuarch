"use client";

import { useState, type ReactNode } from "react";
import { Drawer } from "vaul";

export const SHEET_SNAPS = [0.25, 0.55, 0.9] as const;

/** Mobile bottom sheet with snap points at 25 %, 55 % and 90 % of the viewport (DESIGN_SYSTEM §5.3). */
export function DetailSheet({ title, children }: { title: string; children: ReactNode }) {
  const [snap, setSnap] = useState<number | string | null>(SHEET_SNAPS[0]);
  return (
    <Drawer.Root open modal={false} dismissible={false} snapPoints={[...SHEET_SNAPS]} activeSnapPoint={snap} setActiveSnapPoint={setSnap}>
      <Drawer.Portal>
        <Drawer.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-40 flex h-[92dvh] flex-col rounded-t-sm border-t border-border bg-surface-1 shadow-float outline-none"
        >
          <div className="flex shrink-0 justify-center pt-2 pb-1">
            <span aria-hidden className="h-1 w-10 rounded-sm bg-border-strong" />
          </div>
          <Drawer.Title className="sr-only">{title}</Drawer.Title>
          <div className={snap === SHEET_SNAPS[2] ? "min-h-0 flex-1 overflow-y-auto px-4 pb-8" : "min-h-0 flex-1 overflow-hidden px-4 pb-8"}>
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
