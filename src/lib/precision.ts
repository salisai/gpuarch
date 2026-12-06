import type { MetricUnit, Variant } from "@/data/schema";

export type Sparsity = "dense" | "sparse";

export interface PrecisionInfo {
  id: string;
  label: string;
  /** Which execution unit computes it. */
  engine: "cuda" | "tensor";
  unit: MetricUnit;
  /** Per-core divisor for CUDA-core precisions: which per-SM core count to use. */
  coreKey?: "count.fp32" | "count.fp64";
}

/**
 * Catalog of precisions the UI knows how to label. Which ones a product offers comes from
 * its data: a precision is available when the variant lists `peak.<id>` or `peak.<id>.sparse`.
 */
export const PRECISIONS: readonly PrecisionInfo[] = [
  { id: "fp64", label: "FP64", engine: "cuda", unit: "flops", coreKey: "count.fp64" },
  { id: "fp64tc", label: "FP64 TC", engine: "tensor", unit: "flops" },
  { id: "fp32", label: "FP32", engine: "cuda", unit: "flops", coreKey: "count.fp32" },
  { id: "tf32", label: "TF32", engine: "tensor", unit: "flops" },
  { id: "bf16", label: "BF16", engine: "tensor", unit: "flops" },
  { id: "fp16", label: "FP16", engine: "tensor", unit: "flops" },
  { id: "fp8", label: "FP8", engine: "tensor", unit: "flops" },
  { id: "int8", label: "INT8", engine: "tensor", unit: "ops" },
];

export const DEFAULT_PRECISION = "fp16";
export const DEFAULT_SPARSITY: Sparsity = "dense";

export function getPrecision(id: string): PrecisionInfo | undefined {
  return PRECISIONS.find((p) => p.id === id);
}

export function availablePrecisions(variant: Variant): PrecisionInfo[] {
  const keys = new Set(variant.totals.map((m) => m.key));
  return PRECISIONS.filter((p) => keys.has(`peak.${p.id}`) || keys.has(`peak.${p.id}.sparse`));
}

/** True when the product lists a "with sparsity" figure for this precision. */
export function hasSparse(variant: Variant, precision: string): boolean {
  return variant.totals.some((m) => m.key === `peak.${precision}.sparse`);
}

export function isPrecision(v: string | null | undefined): v is string {
  return !!v && PRECISIONS.some((p) => p.id === v);
}

export function isSparsity(v: string | null | undefined): v is Sparsity {
  return v === "dense" || v === "sparse";
}
