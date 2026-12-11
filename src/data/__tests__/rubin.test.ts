import { describe, expect, it } from "vitest";

import { getArchitecture, variantsOf } from "@/data/registry";
import { buildTree, findNode, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitMetrics, unitPeak } from "@/lib/metrics";

const close = (actual: number | null | undefined, expected: number, rel = 1e-9) => {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual as number) - expected) / expected).toBeLessThan(rel);
};

const ID = "rubin-nvl72";
const tree = buildTree(ID);
const all = (n: ResolvedNode): ResolvedNode[] => [n, ...n.children.flatMap(all)];
const metricsOf = (path: string) =>
  unitMetrics(tree, findNode(tree, path) as ResolvedNode, "fp4", "dense").groups.flatMap((g) => g.metrics);

describe("Rubin (Vera Rubin NVL72)", () => {
  it("is its own architecture with one product", () => {
    expect(getArchitecture("rubin")?.vendor).toBe("NVIDIA");
    expect(variantsOf("rubin").map((v) => v.id)).toEqual([ID]);
  });

  it("has two dies with four GPCs each and 224 SMs, all enabled", () => {
    const dies = tree.gpu.children.filter((c) => c.kind === "die");
    expect(dies).toHaveLength(2);
    for (const d of dies) {
      expect(d.children.filter((c) => c.kind === "gpc")).toHaveLength(4);
      expect(d.sms.enabled).toBe(112);
    }
    expect(tree.totalSms).toBe(224);
    expect(tree.enabledSms).toBe(224);
    const gpcs = all(tree.gpu).filter((n) => n.kind === "gpc");
    expect(gpcs.map((g) => g.sms.enabled)).toEqual([30, 30, 26, 26, 26, 26, 30, 30]);
  });

  it("draws 72 GPUs, 36 Vera CPUs and 9 switch trays in the rack", () => {
    const kids = tree.node.children;
    expect(kids.filter((c) => c.kind === "gpu")).toHaveLength(72);
    expect(kids.filter((c) => c.kind === "cpu")).toHaveLength(36);
    expect(kids.filter((c) => c.kind === "nvswitch")).toHaveLength(9);
    expect(tree.template.linksBehind).toBe(true);
  });

  it("uses NVIDIA's printed peaks, dense and sparse", () => {
    close(gpuPeak(tree, "fp4", "dense")?.value, 35e15);
    close(gpuPeak(tree, "fp4", "sparse")?.value, 50e15);
    close(gpuPeak(tree, "fp8", "dense")?.value, 17.5e15);
    close(gpuPeak(tree, "bf16", "dense")?.value, 4e15);
    close(gpuPeak(tree, "tf32", "dense")?.value, 2e15);
    close(gpuPeak(tree, "fp32", "dense")?.value, 130e12);
    close(gpuPeak(tree, "fp64", "dense")?.value, 33e12);
    // No FP8 or BF16 sparse figure is published, so sparse falls back to dense instead of inventing 2×.
    close(gpuPeak(tree, "fp8", "sparse")?.value, 17.5e15);
  });

  it("divides per-unit compute so all SMs add up to the GPU total", () => {
    const sms = all(tree.gpu).filter((n) => n.kind === "sm");
    const sum = sms.reduce((s, n) => s + (unitPeak(tree, n, "fp4", "dense")?.value ?? 0), 0);
    close(sum, 35e15);
    close(unitPeak(tree, findNode(tree, "gpu/die-0/gpc-0/sm-0/tensor-core") as ResolvedNode, "fp4", "dense")?.value, 35e15 / 224 / 4);
    close(unitPeak(tree, findNode(tree, "gpu/die-0") as ResolvedNode, "fp4", "dense")?.value, 35e15 / 2);
    close(unitPeak(tree, tree.node, "fp4", "sparse")?.value, 72 * 50e15); // 3,600 PF, NVIDIA's rack figure
  });

  it("matches NVIDIA's rack totals for memory and NVLink", () => {
    const m = metricsOf("");
    close(m.find((x) => x.key === "node.hbm")?.value, 20.736e12); // "20.7 TB"
    close(m.find((x) => x.key === "node.bw")?.value, 1.584e15); // "1.6 PB/s"
    close(m.find((x) => x.key === "node.nvlink")?.value, 259.2e12); // "260 TB/s"
    expect(m.find((x) => x.key === "count.nvswitch")?.value).toBe(36);
  });

  it("derives 36 GB per HBM4 stack from 8 stacks", () => {
    close(metricsOf("gpu/hbm-0").find((x) => x.key === "hbm.cap")?.value, 36e9);
  });

  it("keeps unpublished values null", () => {
    const totals = tree.variant.totals;
    for (const k of ["capacity.l2", "power.tdp", "clock.boost", "width.memory"]) {
      const t = totals.find((x) => x.key === k);
      expect(t?.provenance, k).toBe("unpublished");
      expect(t?.value, k).toBeNull();
    }
  });
});
