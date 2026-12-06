import { describe, expect, it } from "vitest";

import { formatMetric, formatNumber, formatPercent } from "@/lib/format";

describe("formatMetric", () => {
  it.each([
    [989.4e12, "flops", "989.4 TFLOPS"],
    [3958e12, "flops", "3,958 TFLOPS"],
    [31664e12, "flops", "31,664 TFLOPS"],
    [7.4962e12, "flops", "7.496 TFLOPS"],
    [3.9655e9, "flops", "3.966 GFLOPS"],
    [3958e12, "ops", "3,958 TOPS"],
    [3.35e12, "bytes_per_s", "3.35 TB/s"],
    [6.7e11, "bytes_per_s", "670 GB/s"],
    [900e9, "bytes_per_s", "900 GB/s"],
    [80e9, "bytes", "80 GB"],
    [50e6, "bytes", "50 MB"],
    [256 * 1024, "bytes", "256 KB"],
    [228 * 1024, "bytes", "228 KB"],
    [1785e6, "hz", "1.785 GHz"],
    [700, "watts", "700 W"],
    [10200, "watts", "10.2 kW"],
    [5120, "bits", "5,120-bit"],
    [814, "mm2", "814 mm²"],
    [16896, "count", "16,896"],
    [80e9, "count", "80 billion"],
  ] as const)("%d %s → %s", (v, unit, out) => {
    expect(formatMetric(v, unit)).toBe(out);
  });

  it("says when NVIDIA did not publish a value", () => {
    expect(formatMetric(null, "hz")).toBe("Not published by NVIDIA");
  });
});

describe("formatNumber / formatPercent", () => {
  it("keeps 4 significant digits and strips trailing zeros", () => {
    expect(formatNumber(67)).toBe("67");
    expect(formatNumber(0.5)).toBe("0.5");
    expect(formatNumber(989.5)).toBe("989.5");
  });
  it("formats shares", () => {
    expect(formatPercent(1 / 132)).toBe("0.76 %");
    expect(formatPercent(0.5)).toBe("50 %");
  });
});
