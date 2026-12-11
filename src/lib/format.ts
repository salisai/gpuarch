import type { MetricUnit } from "@/data/schema";

export interface FormattedValue {
  /** Number part, e.g. "989.5" */
  value: string;
  /** Unit part, e.g. "TFLOPS" */
  unit: string;
}

export const NOT_PUBLISHED = "Not published by NVIDIA";

/** "Not published by NVIDIA" / "Not published by AMD". */
export const notPublished = (vendor = "NVIDIA"): string => `Not published by ${vendor}`;

const nf = (digits: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

/** At most 4 significant digits; integers ≥ 1000 keep all digits with separators. */
export function formatNumber(n: number): string {
  const a = Math.abs(n);
  if (a === 0) return "0";
  if (a >= 1000) return nf(0).format(Math.round(n));
  if (a >= 100) return nf(1).format(n);
  if (a >= 10) return nf(2).format(n);
  if (a >= 1) return nf(3).format(n);
  return new Intl.NumberFormat("en-US", { maximumSignificantDigits: 4 }).format(n);
}

function scaled(n: number, steps: [number, string][], fallback: string): FormattedValue {
  for (const [div, unit] of steps) {
    if (Math.abs(n) >= div) return { value: formatNumber(n / div), unit };
  }
  return { value: formatNumber(n), unit: fallback };
}

/**
 * Format a metric value stored in SI base units.
 * - FLOPS/OPS: TFLOPS above 1e12 (datasheet convention, so 3,958 TFLOPS stays as printed).
 * - Bandwidth: decimal (TB/s = 1e12 B/s).
 * - Capacity: below 1 MB values are on-chip SRAM sizes in binary KB (256 KB = 262,144 B),
 *   larger values follow NVIDIA's decimal convention ("80 GB", "50 MB").
 */
export function formatValue(value: number, unit: MetricUnit): FormattedValue {
  switch (unit) {
    case "flops":
      return scaled(value, [[1e12, "TFLOPS"], [1e9, "GFLOPS"], [1e6, "MFLOPS"]], "FLOP/s");
    case "ops":
      return scaled(value, [[1e12, "TOPS"], [1e9, "GOPS"], [1e6, "MOPS"]], "OP/s");
    case "bytes_per_s":
      return scaled(value, [[1e12, "TB/s"], [1e9, "GB/s"], [1e6, "MB/s"]], "B/s");
    case "bytes":
      if (Math.abs(value) < 1e6) {
        return value >= 1024 ? { value: formatNumber(value / 1024), unit: "KB" } : { value: formatNumber(value), unit: "B" };
      }
      return scaled(value, [[1e12, "TB"], [1e9, "GB"], [1e6, "MB"]], "B");
    case "hz":
      return scaled(value, [[1e9, "GHz"], [1e6, "MHz"]], "Hz");
    case "watts":
      return Math.abs(value) >= 10000 ? { value: formatNumber(value / 1000), unit: "kW" } : { value: formatNumber(value), unit: "W" };
    case "bits":
      return { value: formatNumber(value), unit: "-bit" };
    case "mm2":
      return { value: formatNumber(value), unit: "mm²" };
    case "count":
      if (Math.abs(value) >= 1e9) return { value: formatNumber(value / 1e9), unit: "billion" };
      return { value: formatNumber(value), unit: "" };
  }
}

/** One string: "989.5 TFLOPS", "5,120-bit", "Not published by NVIDIA". */
export function formatMetric(value: number | null, unit: MetricUnit, vendor?: string): string {
  if (value === null) return notPublished(vendor);
  const f = formatValue(value, unit);
  if (!f.unit) return f.value;
  if (f.unit.startsWith("-")) return `${f.value}${f.unit}`;
  return `${f.value} ${f.unit}`;
}

export function formatPercent(fraction: number): string {
  const p = fraction * 100;
  if (p === 0) return "0 %";
  if (p >= 10) return `${nf(1).format(p)} %`;
  return `${nf(2).format(p)} %`;
}
