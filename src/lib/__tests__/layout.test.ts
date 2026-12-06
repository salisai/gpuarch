import { describe, expect, it } from "vitest";

import { liveVariants } from "@/data/registry";
import { buildTree, type ResolvedNode } from "@/lib/build-tree";
import { contains, layoutTree, overlaps, placeChildren, worldGeometry } from "@/lib/layout";

describe("layout engine", () => {
  for (const v of liveVariants) {
    const tree = buildTree(v.id);
    const geo = worldGeometry(tree, 0);

    it(`${v.id}: every child rect lies inside its parent`, () => {
      const walk = (n: ResolvedNode) => {
        const r = geo.rects.get(n.path);
        expect(r, n.path).toBeDefined();
        for (const c of n.children) {
          const cr = geo.rects.get(c.path);
          expect(cr, c.path).toBeDefined();
          if (r && cr) expect(contains(r, cr), `${c.path} inside ${n.path}`).toBe(true);
          walk(c);
        }
      };
      walk(tree.node);
      walk(tree.gpu);
    });

    it(`${v.id}: siblings never overlap`, () => {
      const walk = (n: ResolvedNode) => {
        const rects = n.children.map((c) => [c.path, geo.rects.get(c.path)] as const);
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const [pa, a] = rects[i] ?? [];
            const [pb, b] = rects[j] ?? [];
            if (a && b) expect(overlaps(a, b), `${pa} × ${pb}`).toBe(false);
          }
        }
        n.children.forEach(walk);
      };
      walk(tree.node);
      walk(tree.gpu);
    });

    it(`${v.id}: every rect has a positive size`, () => {
      for (const [path, r] of geo.rects) {
        expect(r.w, path).toBeGreaterThan(0);
        expect(r.h, path).toBeGreaterThan(0);
      }
    });
  }

  it("is deterministic", () => {
    const tree = buildTree("h100-sxm");
    const a = layoutTree(tree.gpu, { x: 0, y: 0, w: 1600, h: 1000 });
    const b = layoutTree(tree.gpu, { x: 0, y: 0, w: 1600, h: 1000 });
    expect([...a.entries()]).toEqual([...b.entries()]);
  });

  it("places the die inside the active GPU slot", () => {
    const tree = buildTree("h100-sxm");
    const geo = worldGeometry(tree, 5);
    expect(geo.rects.get("gpu")).toEqual(geo.rects.get("@gpu-5"));
  });

  it("lays out grids and weighted rows", () => {
    const kids = ["a", "b", "c", "d"].map((id) => ({ id, weight: id === "a" ? 3 : 1 }));
    const grid = placeChildren({ type: "grid", cols: 2, gap: 0 }, kids, { x: 0, y: 0, w: 100, h: 100 });
    expect(grid.get("d")).toEqual({ x: 50, y: 50, w: 50, h: 50 });
    const rows = placeChildren({ type: "rows", rows: [["a", "b"], ["c", "d"]], gap: 0 }, kids, { x: 0, y: 0, w: 100, h: 100 });
    expect(rows.get("a")?.w).toBe(75);
    expect(rows.get("b")?.x).toBe(75);
  });
});
