import { describe, expect, it } from "vitest";

import { liveVariants, variants } from "@/data/registry";
import { validateAll } from "@/data/validate";
import { buildTree, findNode, zoomablePaths, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitMetrics, unitPeak } from "@/lib/metrics";

const close = (actual: number | null | undefined, expected: number, rel = 1e-4) => {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual as number) - expected) / expected).toBeLessThan(rel);
};

function enabledSms(variantId: string): ResolvedNode[] {
  const out: ResolvedNode[] = [];
  const walk = (n: ResolvedNode) => {
    if (n.kind === "sm" && n.enabled) out.push(n);
    n.children.forEach(walk);
  };
  walk(buildTree(variantId).gpu);
  return out;
}

describe("data integrity", () => {
  it("passes every cross-file check", () => {
    expect(validateAll()).toEqual([]);
  });

  it("has unique variant ids and three live H100 variants", () => {
    const ids = variants.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(liveVariants.map((v) => v.id)).toEqual(["h100-sxm", "h100-pcie", "h100-nvl"]);
  });

  it.each([
    ["h100-sxm", 132],
    ["h100-pcie", 114],
    ["h100-nvl", 132],
  ])("%s enables %i SMs", (id, n) => {
    expect(enabledSms(id)).toHaveLength(n);
    expect(buildTree(id).enabledSms).toBe(n);
    expect(buildTree(id).totalSms).toBe(144);
  });

  it("matches the per-GPC distribution of DATA_H100 §4", () => {
    const perGpc = (id: string) => buildTree(id).gpu.children.filter((c) => c.kind === "gpc").map((g) => g.sms.enabled);
    expect(perGpc("h100-sxm")).toEqual([16, 16, 16, 16, 16, 16, 18, 18]);
    expect(perGpc("h100-nvl")).toEqual([16, 16, 16, 16, 16, 16, 18, 18]);
    expect(perGpc("h100-pcie")).toEqual([14, 14, 14, 14, 14, 14, 14, 16]);
  });

  it("disables whole TPCs only", () => {
    for (const v of liveVariants) {
      const tree = buildTree(v.id);
      for (const gpc of tree.gpu.children.filter((c) => c.kind === "gpc")) {
        for (const tpc of gpc.children) expect([0, 2]).toContain(tpc.sms.enabled);
      }
    }
  });

  it("marks the inactive HBM site and memory controllers", () => {
    const sxm = buildTree("h100-sxm");
    expect(findNode(sxm, "gpu/hbm-5")?.enabled).toBe(false);
    expect(findNode(sxm, "gpu/mc-10")?.enabled).toBe(false);
    expect(findNode(buildTree("h100-nvl"), "gpu/hbm-5")?.enabled).toBe(true);
  });

  it("enumerates ~800 zoomable paths per variant", () => {
    // node + gpu + 8 GPCs + 72 TPCs + 144 SMs + 576 SMSPs
    expect(zoomablePaths(buildTree("h100-sxm"))).toHaveLength(1 + 1 + 8 + 72 + 144 + 576);
  });
});

describe("derivations (DATA_H100 §5.1)", () => {
  const sm0 = (id: string) => enabledSms(id)[0] as ResolvedNode;
  const tree = (id: string) => buildTree(id);

  it("SXM5 FP16 dense per SM = 7.4962e12", () => close(unitPeak(tree("h100-sxm"), sm0("h100-sxm"), "fp16", "dense")?.value, 7.4962e12));
  it("SXM5 FP32 per SM = 5.0758e11", () => close(unitPeak(tree("h100-sxm"), sm0("h100-sxm"), "fp32", "dense")?.value, 5.0758e11));
  it("SXM5 FP16 dense per Tensor Core = 1.8741e12", () => {
    const t = tree("h100-sxm");
    const tc = findNode(t, "gpu/gpc-0/tpc-0/sm-0/smsp-0/tensor-core") as ResolvedNode;
    close(unitPeak(t, tc, "fp16", "dense")?.value, 1.8741e12);
  });
  it("SXM5 FP32 per FP32 core = 3.9655e9", () => {
    const t = tree("h100-sxm");
    const core = findNode(t, "gpu/gpc-0/tpc-0/sm-0/smsp-0/fp32") as ResolvedNode;
    close(unitPeak(t, core, "fp16", "dense")?.value, 3.9655e9);
  });
  it("PCIe FP16 dense per SM = 6.6360e12", () => close(unitPeak(tree("h100-pcie"), sm0("h100-pcie"), "fp16", "dense")?.value, 6.636e12));
  it("NVL FP8 dense per SM = 1.2655e13", () => close(unitPeak(tree("h100-nvl"), sm0("h100-nvl"), "fp8", "dense")?.value, 1.2655e13));
  it("SXM5 HBM bandwidth per stack = 6.70e11", () => {
    const t = tree("h100-sxm");
    const m = unitMetrics(t, findNode(t, "gpu/hbm-0") as ResolvedNode, "fp16", "dense").groups[0]?.metrics[0];
    close(m?.value, 6.7e11);
  });
  it("NVL HBM bandwidth per stack = 6.50e11", () => {
    const t = tree("h100-nvl");
    const m = unitMetrics(t, findNode(t, "gpu/hbm-5") as ResolvedNode, "fp16", "dense").groups[0]?.metrics[0];
    close(m?.value, 6.5e11);
  });
  it("SXM5 GPC 6 FP16 dense (18 SMs) = 1.3493e14", () => {
    const t = tree("h100-sxm");
    close(unitPeak(t, findNode(t, "gpu/gpc-6") as ResolvedNode, "fp16", "dense")?.value, 1.3493e14);
  });
  it("HGX H100 8-GPU FP8 sparse = 31,664 TFLOPS", () => {
    const t = tree("h100-sxm");
    close(unitPeak(t, t.node, "fp8", "sparse")?.value, 31664e12, 1e-12);
  });

  it("dense = sparse ÷ 2 and is marked derived with a formula", () => {
    const d = gpuPeak(tree("h100-sxm"), "fp16", "dense");
    expect(d?.value).toBe(989.5e12);
    expect(d?.provenance).toBe("derived");
    expect(d?.formula).toContain("÷ 2");
    expect(gpuPeak(tree("h100-sxm"), "fp16", "sparse")?.provenance).toBe("datasheet");
  });

  it("per-SM sums equal the datasheet totals for every precision and variant", () => {
    for (const v of liveVariants) {
      const t = buildTree(v.id);
      const sms = enabledSms(v.id);
      for (const p of ["fp64", "fp64tc", "fp32", "tf32", "bf16", "fp16", "fp8", "int8"]) {
        for (const s of ["dense", "sparse"] as const) {
          const total = gpuPeak(t, p, s)?.value as number;
          const sum = sms.reduce((acc, sm) => acc + (unitPeak(t, sm, p, s)?.value ?? 0), 0);
          expect(Math.abs(sum - total) / total).toBeLessThan(1e-9);
        }
      }
    }
  });

  it("every metric the panel can show is cited or derived with a formula", () => {
    for (const v of liveVariants) {
      const t = buildTree(v.id);
      for (const node of t.index.values()) {
        const um = unitMetrics(t, node, "fp16", "dense");
        const all = [...(um.headline ? [um.headline] : []), ...um.groups.flatMap((g) => g.metrics)];
        for (const m of all) {
          if (m.provenance === "derived") expect(m.formula, `${v.id} ${node.path} ${m.key}`).toBeTruthy();
          if (m.provenance === "datasheet" || m.provenance === "whitepaper") expect(m.sources.length, `${v.id} ${node.path} ${m.key}`).toBeGreaterThan(0);
          if (m.provenance === "unpublished") expect(m.value).toBeNull();
        }
      }
    }
  });
});
