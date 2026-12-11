import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { architectures, liveVariants } from "@/data/registry";
import { getSource } from "@/data/sources";
import { buildTree, type ResolvedNode } from "@/lib/build-tree";

const unitsDir = (arch: string) => join(process.cwd(), "src/data/architectures", arch, "units");

describe("unit docs (MDX)", () => {
  for (const arch of architectures) {
    const dir = unitsDir(arch.id);
    const files = readdirSync(dir).filter((f) => f.endsWith(".mdx"));
    const keys = new Set(files.map((f) => f.slice(0, -4)));
    const index = readFileSync(join(dir, "index.ts"), "utf8");
    // An architecture may reuse another's docs by spreading them (H200 reuses Hopper's).
    for (const [, name, base] of index.matchAll(/import \{ (\w+) \} from "@\/data\/architectures\/([\w-]+)\/units";/g)) {
      if (name && base && index.includes(`...${name}`)) {
        for (const f of readdirSync(unitsDir(base))) if (f.endsWith(".mdx")) keys.add(f.slice(0, -4));
      }
    }

    it(`${arch.id}: every unit kind used by a live variant has a doc, plus fused-off`, () => {
      const needed = new Set<string>(["fused-off"]);
      for (const v of liveVariants.filter((x) => x.architecture === arch.id)) {
        const tree = buildTree(v.id);
        const walk = (n: ResolvedNode) => {
          needed.add(n.unitDoc ?? n.kind);
          n.children.forEach(walk);
        };
        walk(tree.node);
        walk(tree.gpu);
      }
      for (const k of needed) expect(keys.has(k), `missing units/${k}.mdx`).toBe(true);
    });

    for (const f of files) {
      it(`${arch.id}/${f}: has a summary, a body, known sources and is registered`, () => {
        const text = readFileSync(join(dir, f), "utf8");
        expect(text).toMatch(/export const summary =/);
        const m = /export const sources = (\[[^\]]*\]);/.exec(text);
        expect(m, "sources export").not.toBeNull();
        const ids = JSON.parse(m?.[1] ?? "[]") as string[];
        expect(ids.length).toBeGreaterThan(0);
        for (const id of ids) expect(getSource(id), id).toBeDefined();
        const body = text.replace(/export const [\s\S]*?;\n/g, "").trim();
        expect(body.length).toBeGreaterThan(40);
        expect(index).toContain(`"./${f}"`);
      });
    }
  }
});
