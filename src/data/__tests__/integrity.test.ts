import { describe, expect, it } from "vitest";

import { getArchitecture, liveVariants, variants } from "@/data/registry";
import { validateAll } from "@/data/validate";
import { buildTree, findNode, zoomablePaths, type ResolvedNode } from "@/lib/build-tree";
import { gpuPeak, unitMetrics, unitPeak } from "@/lib/metrics";
import { Terms } from "@/data/schema";
import { DEFAULT_TERMS } from "@/data/terms";
import { describeUnit } from "@/lib/describe";
import { availablePrecisions, getPrecision, hasSparse, precisionLabel } from "@/lib/precision";
import { isBlock } from "@/lib/roles";

const close = (actual: number | null | undefined, expected: number, rel = 1e-4) => {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual as number) - expected) / expected).toBeLessThan(rel);
};

function enabledSms(variantId: string): ResolvedNode[] {
  const out: ResolvedNode[] = [];
  const walk = (n: ResolvedNode) => {
    if (isBlock(n.kind) && n.enabled) out.push(n);
    n.children.forEach(walk);
  };
  walk(buildTree(variantId).gpu);
  return out;
}

describe("data integrity", () => {
  it("passes every cross-file check", () => {
    expect(validateAll()).toEqual([]);
  }, 30_000);

  it("has unique variant ids: three live H100 variants, the A100 SXM4 80GB and the MI300X", () => {
    const ids = variants.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(liveVariants.map((v) => v.id)).toEqual(["h100-sxm", "h100-pcie", "h100-nvl", "h200-sxm", "h200-nvl", "a100-sxm4-80gb", "mi300x", "rubin-nvl72", "v100-sxm2", "rtx-5090"]);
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
  }, 30_000);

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

describe("AMD Instinct MI300X (CDNA 3)", () => {
  const t = () => buildTree("mi300x");
  const cu0 = () => findNode(t(), "gpu/iod-0/xcd-0/cu-0") as ResolvedNode;
  const iods = () => t().gpu.children.filter((c) => c.kind === "iod");
  const xcds = () => iods().flatMap((i) => i.children.filter((c) => c.kind === "xcd"));

  it("enables 304 of 320 CUs: 38 of 40 on each of 8 XCDs, 2 XCDs per IOD", () => {
    expect(enabledSms("mi300x")).toHaveLength(304);
    expect(t().totalSms).toBe(320);
    expect(iods()).toHaveLength(4);
    expect(iods().map((i) => i.sms.enabled)).toEqual([76, 76, 76, 76]);
    expect(xcds().map((x) => x.sms.enabled)).toEqual([38, 38, 38, 38, 38, 38, 38, 38]);
    expect(xcds().every((x) => x.sms.total === 40)).toBe(true);
    expect(findNode(t(), "gpu/iod-0/xcd-0/cu-39")?.enabled).toBe(false);
  });
  it("has one zoomable page per level: node, GPU, 4 IODs, 8 XCDs, 320 CUs", () => {
    expect(zoomablePaths(t())).toHaveLength(1 + 1 + 4 + 8 + 320);
  });
  it("all 8 HBM3 stacks and 4 HBM3 interfaces are active", () => {
    for (let i = 0; i < 8; i++) expect(findNode(t(), `gpu/hbm-${i}`)?.enabled).toBe(true);
    expect(findNode(t(), "gpu/iod-3/hbm-if-3")?.enabled).toBe(true);
  });
  it("prints dense and sparse matrix figures (datasheet), and separate FP32/FP64 vector and matrix peaks", () => {
    expect(gpuPeak(t(), "fp16", "dense")?.value).toBe(1307.4e12);
    expect(gpuPeak(t(), "fp16", "dense")?.provenance).toBe("datasheet");
    expect(gpuPeak(t(), "fp8", "sparse")?.value).toBe(5229.8e12);
    expect(gpuPeak(t(), "fp64", "dense")?.value).toBe(81.7e12);
    expect(gpuPeak(t(), "fp64tc", "dense")?.value).toBe(163.4e12);
    expect(gpuPeak(t(), "fp32m", "dense")?.value).toBe(163.4e12);
  });
  it("FP16 dense per CU = 1307.4e12 / 304 = 4.3007e12", () => close(unitPeak(t(), cu0(), "fp16", "dense")?.value, 4.3007e12));
  it("FP16 dense per Matrix Core = 4.3007e12 / 4 = 1.0752e12", () => {
    const mc = findNode(t(), "gpu/iod-0/xcd-0/cu-0/matrix") as ResolvedNode;
    close(unitPeak(t(), mc, "fp16", "dense")?.value, 1.0752e12);
  });
  it("FP32 per SIMD = 163.4e12 / 304 / 4 = 1.3438e11, and a SIMD shows FP32 when a matrix format is selected", () => {
    const simd = findNode(t(), "gpu/iod-0/xcd-0/cu-0/simd-0") as ResolvedNode;
    close(unitPeak(t(), simd, "fp32", "dense")?.value, 1.3438e11);
    close(unitPeak(t(), simd, "fp16", "dense")?.value, 1.3438e11);
  });
  it("XCD (38 CUs) FP16 dense = 1.6343e14; IOD (76 CUs) = 3.2685e14", () => {
    close(unitPeak(t(), findNode(t(), "gpu/iod-0/xcd-0") as ResolvedNode, "fp16", "dense")?.value, 1.6343e14);
    close(unitPeak(t(), findNode(t(), "gpu/iod-0") as ResolvedNode, "fp16", "dense")?.value, 3.2685e14);
  });
  it("HBM3 bandwidth per stack = 5.3e12 / 8 = 6.625e11; capacity 24 GB", () => {
    const g = unitMetrics(t(), findNode(t(), "gpu/hbm-0") as ResolvedNode, "fp16", "dense").groups[0]?.metrics;
    close(g?.[0]?.value, 6.625e11);
    close(g?.[1]?.value, 24e9);
  });
  it("an XCD's L2 panel shows its own 4 MB, not a share of the total", () => {
    const g = unitMetrics(t(), findNode(t(), "gpu/iod-0/xcd-0/l2") as ResolvedNode, "fp16", "dense").groups[0]?.metrics ?? [];
    expect(g.find((m) => m.key === "capacity.l2.xcd")?.value).toBe(4e6);
    expect(g.some((m) => m.key === "l2.partition")).toBe(false);
  });
  it("MI300X Platform: 8 GPUs fully connected by 28 links, no switch, FP8 sparse = 8 × 5,229.8 TFLOPS", () => {
    const tree = t();
    expect(tree.node.children.filter((c) => c.kind === "gpu")).toHaveLength(8);
    expect(tree.node.children.some((c) => c.kind === "nvswitch")).toBe(false);
    expect(tree.links).toHaveLength(28);
    const pairs = new Set(tree.links.map((l) => [l.from, l.to].sort().join("|")));
    expect(pairs.size).toBe(28);
    close(unitPeak(tree, tree.node, "fp8", "sparse")?.value, 41838.4e12, 1e-12);
    const totals = unitMetrics(tree, tree.node, "fp16", "dense").groups[0]?.metrics ?? [];
    expect(totals.some((m) => m.key === "node.nvlink")).toBe(false);
  });
  it("AMD's peaks equal per-clock rate × 304 CUs × 2.1 GHz", () => {
    close(163.4e12 / (304 * 256), 2.1e9, 1e-3);
    close(1307.4e12 / (304 * 2048), 2.1e9, 1e-3);
    close(2614.9e12 / (304 * 4096), 2.1e9, 1e-3);
  });
  it("speaks AMD's vocabulary", () => {
    const tree = t();
    const terms = tree.architecture.terms;
    expect(precisionLabel(getPrecision("fp64tc") ?? { id: "", label: "", engine: "tensor", unit: "flops" }, terms)).toBe("FP64 Matrix");
    expect(describeUnit(tree.gpu, terms)).toContain("304 enabled CUs");
    expect(smPeakLabel(tree)).toContain("per CU");
    expect(unitMetrics(tree, tree.gpu, "fp16", "dense").groups.flatMap((g) => g.metrics).some((m) => m.label === "Stream processors" && m.value === 19456)).toBe(true);
    expect(unitMetrics(tree, tree.gpu, "fp16", "dense").groups.flatMap((g) => g.metrics).some((m) => m.label === "Matrix Cores" && m.value === 1216)).toBe(true);
  });
});

describe("vendor terms", () => {
  it("default terms (zod-free) match the schema default", () => {
    expect(Terms.parse({})).toEqual(DEFAULT_TERMS);
    expect(getArchitecture("hopper")?.terms).toEqual(DEFAULT_TERMS);
  });
});

function smPeakLabel(tree: ReturnType<typeof buildTree>): string {
  return unitPeak(tree, findNode(tree, "gpu/iod-0/xcd-0/cu-0") as ResolvedNode, "fp16", "dense")?.label ?? "";
}
