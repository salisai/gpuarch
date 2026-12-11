import { describe, expect, it } from "vitest";

import { getArchitecture, variantsOf } from "@/data/registry";
import { buildTree, findNode, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitMetrics, unitPeak } from "@/lib/metrics";

const close = (actual: number | null | undefined, expected: number, rel = 1e-4) => {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual as number) - expected) / expected).toBeLessThan(rel);
};

const sm0 = (id: string) => findNode(buildTree(id), "gpu/gpc-0/tpc-0/sm-0") as ResolvedNode;

describe("H200 (Hopper H200 gallery entry)", () => {
  it("is its own architecture with exactly the SXM and NVL products", () => {
    expect(getArchitecture("hopper-h200")?.name).toBe("Hopper H200");
    expect(variantsOf("hopper-h200").map((v) => v.id)).toEqual(["h200-sxm", "h200-nvl"]);
    expect(variantsOf("hopper").map((v) => v.id)).toEqual(["h100-sxm", "h100-pcie", "h100-nvl"]);
  });

  it.each(["h200-sxm", "h200-nvl"])("%s enables 132 of 144 SMs, 16×6 + 18×2 per GPC", (id) => {
    const tree = buildTree(id);
    expect(tree.totalSms).toBe(144);
    const gpcs = tree.gpu.children.filter((c) => c.kind === "gpc");
    expect(gpcs.map((g) => g.sms.enabled)).toEqual([16, 16, 16, 16, 16, 16, 18, 18]);
  });

  it.each(["h200-sxm", "h200-nvl"])("%s uses all six HBM3e sites and twelve controllers", (id) => {
    const tree = buildTree(id);
    expect(findNode(tree, "gpu/hbm-5")?.enabled).toBe(true);
    expect(findNode(tree, "gpu/mc-11")?.enabled).toBe(true);
  });

  it("SXM FP16 dense per SM = 1979e12 / 2 / 132 = 7.4962e12 (same as H100 SXM5)", () => {
    close(unitPeak(buildTree("h200-sxm"), sm0("h200-sxm"), "fp16", "dense")?.value, 7.4962e12);
  });

  it("NVL FP8 dense per SM = 3341e12 / 2 / 132 = 1.2655e13", () => {
    close(unitPeak(buildTree("h200-nvl"), sm0("h200-nvl"), "fp8", "dense")?.value, 1.2655e13);
  });

  it("GPU FP8 sparse equals the datasheet figure", () => {
    close(gpuPeak(buildTree("h200-sxm"), "fp8", "sparse")?.value, 3958e12);
  });

  it("HBM bandwidth per stack = 4.8e12 / 6 = 8.0e11 B/s, capacity 141e9 / 6 = 2.35e10 B", () => {
    const tree = buildTree("h200-sxm");
    const hbm = findNode(tree, "gpu/hbm-0") as ResolvedNode;
    const ms = unitMetrics(tree, hbm, "fp16", "dense").groups.flatMap((g) => g.metrics);
    close(ms.find((m) => m.key === "hbm.bw")?.value, 8.0e11);
    close(ms.find((m) => m.key === "hbm.cap")?.value, 2.35e10);
  });

  it("HGX H200 has four NVSwitches and an aggregate NVLink figure; the NVL server has bridges and none", () => {
    const sxm = buildTree("h200-sxm");
    expect(sxm.node.children.filter((c) => c.kind === "nvswitch")).toHaveLength(4);
    const sxmNode = unitMetrics(sxm, sxm.node, "fp16", "dense").groups.flatMap((g) => g.metrics);
    close(sxmNode.find((m) => m.key === "node.nvlink")?.value, 7.2e12);
    close(sxmNode.find((m) => m.key === "node.hbm")?.value, 1128e9);

    const nvl = buildTree("h200-nvl");
    expect(nvl.node.children.filter((c) => c.kind === "nvswitch")).toHaveLength(0);
    expect(nvl.node.children.filter((c) => c.id.startsWith("bridge-"))).toHaveLength(2);
    const nvlNode = unitMetrics(nvl, nvl.node, "fp16", "dense").groups.flatMap((g) => g.metrics);
    expect(nvlNode.find((m) => m.key === "node.nvlink")).toBeUndefined();
  });

  it("does not publish what NVIDIA does not publish", () => {
    const sxm = buildTree("h200-sxm").variant.totals;
    expect(sxm.find((m) => m.key === "clock.boost")?.provenance).toBe("unpublished");
    expect(sxm.find((m) => m.key === "width.memory")?.provenance).toBe("unpublished");
    const nvl = buildTree("h200-nvl").variant.totals;
    expect(nvl.find((m) => m.key === "capacity.l2")?.value).toBeNull();
  });
});
