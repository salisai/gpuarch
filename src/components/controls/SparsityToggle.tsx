"use client";

import { Segmented } from "@/components/ui/segmented";
import type { Sparsity } from "@/lib/precision";

/** Dense (default, the honest number) / Sparse ("with 2:4 structured sparsity"). */
export function SparsityToggle({ value, available, vendor = "NVIDIA", onChange }: { value: Sparsity; available: boolean; vendor?: string; onChange: (s: Sparsity) => void }) {
  return (
    <Segmented
      label="Dense or sparse peak"
      value={available ? value : "dense"}
      onChange={(v) => onChange(v === "sparse" ? "sparse" : "dense")}
      options={[
        { value: "dense", label: "Dense" },
        {
          value: "sparse",
          label: "Sparse",
          disabled: !available,
          title: available ? "With 2:4 structured sparsity" : `${vendor} lists no sparse figure for this precision`,
        },
      ]}
    />
  );
}
