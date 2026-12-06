import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { architectures, liveVariants } from "@/data/registry";
import { getSource } from "@/data/sources";
import { buildTree } from "@/lib/build-tree";

/** DATA_H100 §8: the v1 glossary. */
const REQUIRED = [
  "sm", "smsp", "tpc", "gpc", "tensor-core", "cuda-core", "warp", "warp-scheduler", "register-file", "shared-memory", "l1-cache", "l2-cache",
  "hbm", "hbm3", "memory-bandwidth", "tma", "thread-block-cluster", "distributed-shared-memory", "nvlink", "nvswitch", "pcie-gen5", "mig",
  "fp8", "tf32", "bf16", "structured-sparsity", "transformer-engine", "tflops", "roofline", "fused-off",
];

const read = (arch: string) => {
  const dir = join(process.cwd(), "src/data/architectures", arch, "glossary");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const text = readFileSync(join(dir, f), "utf8");
      const json = <T,>(name: string): T => JSON.parse(new RegExp(`export const ${name} = (.*);`).exec(text)?.[1] ?? "null") as T;
      return { slug: f.slice(0, -4), explore: json<{ path: string; unit: string | null }>("explore"), related: json<string[]>("related"), sources: json<string[]>("sources") };
    });
};

describe("glossary", () => {
  const all = architectures.flatMap((a) => read(a.id).map((t) => ({ ...t, arch: a.id })));
  const slugs = new Set(all.map((t) => t.slug));

  it("covers every v1 term", () => {
    for (const s of REQUIRED) expect(slugs.has(s), s).toBe(true);
  });

  for (const t of all) {
    it(`${t.slug}: explorer link, related terms and sources resolve`, () => {
      const v = liveVariants.find((x) => x.architecture === t.arch);
      expect(v).toBeDefined();
      if (!v) return;
      const tree = buildTree(v.id);
      const node = tree.index.get(t.explore.path);
      expect(node, t.explore.path).toBeDefined();
      if (t.explore.unit) {
        const ids = (node?.children ?? []).map((c) => (c.path.startsWith("@") ? c.path.slice(1) : c.id));
        expect(ids, `${t.explore.path}?unit=${t.explore.unit}`).toContain(t.explore.unit);
      }
      for (const r of t.related) expect(slugs.has(r), r).toBe(true);
      expect(t.sources.length).toBeGreaterThan(0);
      for (const s of t.sources) expect(getSource(s), s).toBeDefined();
    });
  }
});
