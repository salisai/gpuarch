import { describe, expect, it } from "vitest";

import { getArchitecture, variantsOf } from "@/data/registry";
import { buildTree, findNode, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitMetrics, unitPeak } from "@/lib/metrics";

const close = (actual: number | null | undefined, expected: number, rel = 1e-9) => {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual as number) - expected) / expected).toBeLessThan(rel);
};

const ID = "v100-sxm2";
const tree = buildTree(ID);
const all = (n: ResolvedNode): ResolvedNode[] => [n, ...n.children.flatMap(all)];
const node = (path: string) => findNode(tree, path) as ResolvedNode;

describe("Volta (V100 SXM2)", () => {
  it("is its own architecture with one product", () => {
    expect(getArchitecture("volta")?.computeCapability).toBe("7.0");
    expect(variantsOf("volta").map((v) => v.id)).toEqual([ID]);
  });

  it("enables 80 of GV100's 84 SMs (6 GPCs × 7 TPCs × 2)", () => {
    expect(tree.totalSms).toBe(84);
    expect(tree.enabledSms).toBe(80);
    const gpcs = tree.gpu.children.filter((c) => c.kind === "gpc");
    expect(gpcs.map((g) => g.sms.enabled)).toEqual([14, 14, 14, 14, 12, 12]);
  });

  it("has 4 HBM2 stacks and 8 memory controllers, all active", () => {
    const kids = tree.gpu.children;
    expect(kids.filter((c) => c.kind === "hbm" && c.enabled)).toHaveLength(4);
    expect(kids.filter((c) => c.kind === "memory-controller" && c.enabled)).toHaveLength(8);
  });

  it("offers only the precisions Volta has (no TF32/BF16/INT8, no sparsity)", () => {
    close(gpuPeak(tree, "fp16", "dense")?.value, 125e12);
    close(gpuPeak(tree, "fp32", "dense")?.value, 15.7e12);
    close(gpuPeak(tree, "fp64", "dense")?.value, 7.8e12);
    for (const p of ["tf32", "bf16", "int8", "fp8", "fp64tc"]) expect(gpuPeak(tree, p, "dense"), p).toBeNull();
  });

  it("divides per-unit compute so the 80 SMs add up to the datasheet", () => {
    const sms = all(tree.gpu).filter((n) => n.kind === "sm");
    const sum = sms.reduce((s, n) => s + (unitPeak(tree, n, "fp16", "dense")?.value ?? 0), 0);
    close(sum, 125e12);
    // 8 Tensor Cores per SM: per-SM ÷ 8.
    close(unitPeak(tree, node("gpu/gpc-0/tpc-0/sm-0/smsp-0/tensor-core"), "fp16", "dense")?.value, 125e12 / 80 / 8);
    close(unitPeak(tree, node("gpu/gpc-0/tpc-0/sm-0/smsp-0/fp32"), "fp32", "dense")?.value, 15.7e12 / 80 / 64);
  });

  it("peaks match per-clock rates at the 1,530 MHz boost clock", () => {
    close(80 * 128 * 1.53e9, 15.67e12, 1e-3);
    close(80 * 1024 * 1.53e9, 125.3e12, 1e-3);
  });

  it("wires the DGX-1 hybrid cube mesh: 6 NVLinks per GPU, 4 neighbours each", () => {
    const links = tree.links;
    expect(links).toHaveLength(16);
    const perGpu = new Map<string, number>();
    const neighbours = new Map<string, number>();
    for (const l of links) {
      const n = l.weight > 1 ? 2 : 1;
      for (const g of [l.from, l.to]) {
        perGpu.set(g, (perGpu.get(g) ?? 0) + n);
        neighbours.set(g, (neighbours.get(g) ?? 0) + 1);
      }
    }
    for (let g = 0; g < 8; g++) {
      expect(perGpu.get(`gpu-${g}`), `gpu-${g}`).toBe(6);
      expect(neighbours.get(`gpu-${g}`)).toBe(4);
    }
    // No NVSwitch, so no "aggregate NVLink" node total.
    const m = unitMetrics(tree, tree.node, "fp16", "dense").groups.flatMap((g) => g.metrics);
    expect(m.find((x) => x.key === "node.nvlink")).toBeUndefined();
    close(m.find((x) => x.key === "node.hbm")?.value, 128e9);
    close(m.find((x) => x.key === "node.bw")?.value, 7.2e12);
  });
});
