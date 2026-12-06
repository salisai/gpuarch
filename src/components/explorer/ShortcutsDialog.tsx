"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useExplorer } from "@/store/explorer";

const SHORTCUTS: { keys: string[]; action: string }[] = [
  { keys: ["Enter"], action: "Zoom into the focused unit" },
  { keys: ["Esc", "Backspace"], action: "Zoom out one level (Esc first clears a selection)" },
  { keys: ["←", "→", "↑", "↓"], action: "Move focus between sibling units" },
  { keys: ["Tab"], action: "Move through units and controls in document order" },
  { keys: ["+", "−"], action: "Zoom the camera in or out" },
  { keys: ["0"], action: "Fit the current level to the view" },
  { keys: ["Ctrl K", "⌘ K"], action: "Jump to any unit" },
  { keys: ["?"], action: "Show this dialog" },
];

export default function ShortcutsDialog() {
  const open = useExplorer((s) => s.shortcutsOpen);
  const setOpen = useExplorer((s) => s.setShortcutsOpen);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Every part of the explorer works without a mouse.</DialogDescription>
        </DialogHeader>
        <dl className="divide-y divide-border text-small">
          {SHORTCUTS.map((s) => (
            <div key={s.action} className="flex items-center justify-between gap-4 py-2">
              <dt className="text-fg-muted">{s.action}</dt>
              <dd className="flex shrink-0 gap-1">
                {s.keys.map((k) => (
                  <kbd key={k} className="rounded-sm border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-fg">
                    {k}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
