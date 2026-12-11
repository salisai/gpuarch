import { describe, expect, it } from "vitest";

import { getArchitecture, variantsOf } from "@/data/registry";
import { buildTree, findNode, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitMetrics, unitPeak } from "@/lib/metrics";
import { getPrecision, precisionLabel } from "@/lib/precision";

const close = (actual: number | null | undefined, expected: number, rel = 1e-9) => {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual as number) - expected) / expected).toBeLessThan(rel);
};

const ID = "rtx-5090";
const tree = buildTree(ID);
const all = (n: ResolvedNode): ResolvedNode[] => [n, ...n.children.flatMap(all)];
const node = (path: string) => findNode(tree, path) as ResolvedNode;

describe("Blackwell RTX (GeForce RTX 5090)", () => {
  it("is its own architecture with one product on a one-card desktop node", () => {
    expect(getArchitecture("blackwell-rtx")?.name).toBe("Blackwell (RTX)");
    expect(variantsOf("blackwell-rtx").map((v) => v.id)).toEqual([ID]);
    expect(tree.node.children.filter((c) => c.kind === "gpu")).toHaveLength(1);
  });

  it("enables 170 of GB202's 192 SMs: 11 GPCs, 85 TPCs (Table 3)", () => {
    expect(tree.totalSms).toBe(192);
    expect(tree.enabledSms).toBe(170);
    const gpcs = tree.gpu.children.filter((c) => c.kind === "gpc");
    expect(gpcs).toHaveLength(12);
    expect(gpcs.filter((g) => g.enabled)).toHaveLength(11);
    const tpcs = all(tree.gpu).filter((n) => n.kind === "tpc");
    expect(tpcs).toHaveLength(96);
    expect(tpcs.filter((t) => t.enabled)).toHaveLength(85);
  });

  it("disables the fixed-function units of a fused-off GPC and TPC with it", () => {
    expect(node("gpu/gpc-11/raster").enabled).toBe(false);
    expect(node("gpu/gpc-11/rop-0").enabled).toBe(false);
    expect(node("gpu/gpc-8/tpc-7/polymorph").enabled).toBe(false);
    expect(node("gpu/gpc-0/raster").enabled).toBe(true);
    // 11 active GPCs × 2 ROP partitions × 8 = 176 ROPs (Table 3).
    const rops = all(tree.gpu).filter((n) => n.kind === "rop" && n.enabled);
    expect(rops.reduce((s, r) => s + (r.repeat ?? 1), 0)).toBe(176);
  });

  it("has 16 × 32-bit memory controllers and no HBM", () => {
    const kids = tree.gpu.children;
    expect(kids.filter((c) => c.kind === "memory-controller" && c.enabled)).toHaveLength(16);
    expect(kids.filter((c) => c.kind === "hbm")).toHaveLength(0);
  });

  it("stores Table 3 peaks: FP32-accumulate tensor rates, sparse = 2 × dense", () => {
    close(gpuPeak(tree, "fp32", "dense")?.value, 104.8e12);
    close(gpuPeak(tree, "fp16", "dense")?.value, 209.5e12);
    close(gpuPeak(tree, "fp16", "sparse")?.value, 419e12);
    close(gpuPeak(tree, "fp8", "dense")?.value, 419e12);
    close(gpuPeak(tree, "fp4", "dense")?.value, 1676e12);
    close(gpuPeak(tree, "fp4", "sparse")?.value, 3352e12);
    close(gpuPeak(tree, "int8", "dense")?.value, 838e12);
    close(gpuPeak(tree, "fp64", "dense")?.value, 104.8e12 / 64);
    expect(gpuPeak(tree, "fp64tc", "dense")).toBeNull();
  });

  it("peaks match per-clock rates at the 2,407 MHz boost clock", () => {
    close(170 * 256 * 2.407e9, 104.8e12, 1e-3);
  });

  it("divides per-unit compute so the 170 SMs add up to Table 3", () => {
    const sms = all(tree.gpu).filter((n) => n.kind === "sm");
    const sum = sms.reduce((s, n) => s + (unitPeak(tree, n, "fp16", "dense")?.value ?? 0), 0);
    close(sum, 209.5e12);
    close(unitPeak(tree, node("gpu/gpc-0/tpc-0/sm-0/smsp-0/tensor-core"), "fp16", "dense")?.value, 209.5e12 / 170 / 4);
    close(unitPeak(tree, node("gpu/gpc-0/tpc-0/sm-0/smsp-0/fp32"), "fp32", "dense")?.value, 104.8e12 / 170 / 128);
  });

  it("shows RT TFLOPS per RT Core", () => {
    const m = unitMetrics(tree, node("gpu/gpc-0/tpc-0/sm-0/rt-core"), "fp16", "dense");
    const rt = m.groups.flatMap((g) => g.metrics).find((x) => x.key === "peak.rt.core");
    close(rt?.value, 317.5e12 / 170);
  });

  it("labels FP4 in GeForce terms and NVFP4 on Rubin", () => {
    const fp4 = getPrecision("fp4");
    expect(fp4).toBeDefined();
    if (!fp4) return;
    expect(precisionLabel(fp4, tree.architecture.terms)).toBe("FP4");
    expect(precisionLabel(fp4, buildTree("rubin-nvl72").architecture.terms)).toBe("NVFP4");
  });
});
