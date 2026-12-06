"use client";

import { Segmented } from "@/components/ui/segmented";
import { liveVariants, variantsOf } from "@/data/registry";

/** SXM5 · PCIe · NVL. The parent keeps the current path (falling back to the nearest enabled ancestor). */
export function VariantSwitcher({ variantId, architecture, onChange }: { variantId: string; architecture: string; onChange: (id: string) => void }) {
  const live = new Set(liveVariants.map((v) => v.id));
  const options = variantsOf(architecture)
    .filter((v) => live.has(v.id))
    .map((v) => ({ value: v.id, label: v.shortName, title: v.name }));
  return <Segmented label="GPU variant" value={variantId} onChange={onChange} options={options} />;
}
