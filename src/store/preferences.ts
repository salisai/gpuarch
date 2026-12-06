"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

import { DEFAULT_PRECISION, DEFAULT_SPARSITY, type Sparsity } from "@/lib/precision";

export const PANEL_WIDTH = { min: 320, max: 520, default: 380 } as const;

interface PreferencesState {
  precision: string;
  sparsity: Sparsity;
  panelWidth: number;
  legendOpen: boolean;
  /** Index of the GPU slot the user zoomed into from the node view. */
  activeGpu: number;
  setPrecision: (p: string) => void;
  setSparsity: (s: Sparsity) => void;
  setPanelWidth: (w: number) => void;
  setLegendOpen: (open: boolean) => void;
  setActiveGpu: (i: number) => void;
}

/** Persisted preferences. The URL (?p=, ?s=) wins over these when present. */
export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      precision: DEFAULT_PRECISION,
      sparsity: DEFAULT_SPARSITY,
      panelWidth: PANEL_WIDTH.default,
      legendOpen: false,
      activeGpu: 0,
      setPrecision: (precision) => set({ precision }),
      setSparsity: (sparsity) => set({ sparsity }),
      setPanelWidth: (w) => set({ panelWidth: Math.round(Math.min(PANEL_WIDTH.max, Math.max(PANEL_WIDTH.min, w))) }),
      setLegendOpen: (legendOpen) => set({ legendOpen }),
      setActiveGpu: (activeGpu) => set({ activeGpu }),
    }),
    {
      name: "gpu-atlas-preferences",
      version: 1,
      partialize: (s) => ({ precision: s.precision, sparsity: s.sparsity, panelWidth: s.panelWidth, legendOpen: s.legendOpen }),
      skipHydration: true,
    },
  ),
);
