"use client";

import { create } from "zustand";

/** Ephemeral explorer state mirrored from the URL (?unit=) plus UI flags. Not persisted. */
interface ExplorerState {
  /** Selected leaf (or tapped child) id within the focused node, from ?unit=. */
  unit: string | null;
  /** True once the URL query has been read on the client. */
  querySynced: boolean;
  shortcutsOpen: boolean;
  paletteOpen: boolean;
  setUnit: (unit: string | null) => void;
  setQuerySynced: () => void;
  setShortcutsOpen: (open: boolean) => void;
  setPaletteOpen: (open: boolean) => void;
  /**
   * Set by the mounted explorer: zooms to an explorer href optimistically (camera first, URL
   * after). Returns false when the href is not a level of the current variant.
   */
  navigator: ((href: string) => boolean) | null;
  setNavigator: (fn: ((href: string) => boolean) | null) => void;
}

export const useExplorer = create<ExplorerState>()((set) => ({
  unit: null,
  querySynced: false,
  shortcutsOpen: false,
  paletteOpen: false,
  setUnit: (unit) => set({ unit }),
  setQuerySynced: () => set({ querySynced: true }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  navigator: null,
  setNavigator: (navigator) => set({ navigator }),
}));
