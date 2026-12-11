import { describe, expect, it } from "vitest";

import { liveVariants, variants } from "@/data/registry";
import { validateAll } from "@/data/validate";
import { buildTree, findNode, zoomablePaths, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitMetrics, unitPeak } from "@/lib/metrics";
import { availablePrecisions, hasSparse } from "@/lib/precision";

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

  it("has unique variant ids: three live H100 variants and the A100 SXM4 80GB", () => {
    const ids = variants.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(liveVariants.map((v) => v.id)).toEqual(["h100-sxm", "h100-pcie", "h100-nvl", "a100-sxm4-80gb"]);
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

  it("a100-sxm4-80gb enables 108 of GA100's 128 SMs", () => {
    expect(enabledSms("a100-sxm4-80gb")).toHaveLength(108);
    expect(buildTree("a100-sxm4-80gb").totalSms).toBe(128);
  });

  it("matches the per-GPC distribution of DATA_H100 §4", () => {
    const perGpc = (id: string) => buildTree(id).gpu.children.filter((c) => c.kind === "gpc").map((g) => g.sms.enabled);
    expect(perGpc("h100-sxm")).toEqual([16, 16, 16, 16, 16, 16, 18, 18]);
    expect(perGpc("h100-nvl")).toEqual([16, 16, 16, 16, 16, 16, 18, 18]);
    expect(perGpc("h100-pcie")).toEqual([14, 14, 14, 14, 14, 14, 14, 16]);
  });

  it("A100: 7 active GPCs with 7 or 8 TPCs each (whitepaper), GPC 7 fused off", () => {
    const gpcs = buildTree("a100-sxm4-80gb").gpu.children.filter((c) => c.kind === "gpc");
    expect(gpcs.map((g) => g.sms.enabled)).toEqual([16, 16, 16, 16, 16, 14, 14, 0]);
    expect(gpcs.filter((g) => g.enabled)).toHaveLength(7);
    expect(gpcs.every((g) => g.children.length === 8)).toBe(true);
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
    const a100 = buildTree("a100-sxm4-80gb");
    expect(findNode(a100, "gpu/hbm-5")?.enabled).toBe(false);
    expect(findNode(a100, "gpu/mc-9")?.enabled).toBe(true);
    expect(findNode(a100, "gpu/mc-10")?.enabled).toBe(false);
  });

  it("enumerates ~800 zoomable paths per variant", () => {
    // node + gpu + 8 GPCs + 72 TPCs + 144 SMs + 576 SMSPs
    expect(zoomablePaths(buildTree("h100-sxm"))).toHaveLength(1 + 1 + 8 + 72 + 144 + 576);
    // node + gpu + 8 GPCs + 64 TPCs + 128 SMs + 512 SMSPs
    expect(zoomablePaths(buildTree("a100-sxm4-80gb"))).toHaveLength(1 + 1 + 8 + 64 + 128 + 512);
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
      for (const p of availablePrecisions(v).map((x) => x.id)) {
        for (const s of hasSparse(v, p) ? (["dense", "sparse"] as const) : (["dense"] as const)) {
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
  }, 30_000); // walks every unit of every variant
});

describe("A100 SXM4 80GB derivations (datasheet Jun 2021)", () => {
  const id = "a100-sxm4-80gb";
  const t = () => buildTree(id);
  const sm0 = () => enabledSms(id)[0] as ResolvedNode;

  it("offers no FP8", () => {
    expect(availablePrecisions(t().variant).map((p) => p.id)).toEqual(["fp64", "fp64tc", "fp32", "tf32", "bf16", "fp16", "int8"]);
    expect(gpuPeak(t(), "fp8", "dense")).toBeNull();
  });
  it("dense Tensor Core figures are printed, not derived", () => {
    const d = gpuPeak(t(), "fp16", "dense");
    expect(d?.value).toBe(312e12);
    expect(d?.provenance).toBe("datasheet");
    expect(gpuPeak(t(), "fp16", "sparse")?.value).toBe(624e12);
    expect(gpuPeak(t(), "tf32", "dense")?.value).toBe(156e12);
    expect(gpuPeak(t(), "int8", "sparse")?.value).toBe(1248e12);
  });
  it("FP16 dense per SM = 312e12 / 108 = 2.8889e12", () => close(unitPeak(t(), sm0(), "fp16", "dense")?.value, 2.8889e12));
  it("FP16 dense per Tensor Core = 7.2222e11", () => {
    const tc = findNode(t(), "gpu/gpc-0/tpc-0/sm-0/smsp-0/tensor-core") as ResolvedNode;
    close(unitPeak(t(), tc, "fp16", "dense")?.value, 7.2222e11);
  });
  it("FP32 per FP32 core = 19.5e12 / 108 / 64 = 2.8212e9", () => {
    const core = findNode(t(), "gpu/gpc-0/tpc-0/sm-0/smsp-0/fp32") as ResolvedNode;
    close(unitPeak(t(), core, "fp32", "dense")?.value, 2.8212e9);
  });
  it("HBM bandwidth per stack = 2.039e12 / 5 = 4.078e11", () => {
    const m = unitMetrics(t(), findNode(t(), "gpu/hbm-0") as ResolvedNode, "fp16", "dense").groups[0]?.metrics[0];
    close(m?.value, 4.078e11);
  });
  it("GPC 5 (14 SMs) FP16 dense = 4.0444e13", () => close(unitPeak(t(), findNode(t(), "gpu/gpc-5") as ResolvedNode, "fp16", "dense")?.value, 4.0444e13));
  it("fused-off GPC 7 contributes nothing", () => {
    const g7 = findNode(t(), "gpu/gpc-7") as ResolvedNode;
    expect(g7.enabled).toBe(false);
    expect(g7.sms.enabled).toBe(0);
  });
  it("HGX A100 8-GPU: 6 NVSwitches, every GPU linked to every switch, FP16 sparse = 4,992 TFLOPS", () => {
    const tree = t();
    expect(tree.node.children.filter((c) => c.kind === "nvswitch")).toHaveLength(6);
    expect(tree.links).toHaveLength(48);
    close(unitPeak(tree, tree.node, "fp16", "sparse")?.value, 4992e12, 1e-12);
    const fabric = unitMetrics(tree, tree.node, "fp16", "dense").groups[0]?.metrics.find((m) => m.key === "node.nvlink");
    close(fabric?.value, 4.8e12);
  });
  it("implied FP32 and Tensor clocks both equal the 1.41 GHz boost clock", () => {
    close(19.5e12 / (108 * 128), 1.4106e9);
    close(312e12 / (108 * 2048), 1.4106e9);
  });
});
