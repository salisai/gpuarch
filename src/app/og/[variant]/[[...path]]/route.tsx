import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";
import { liveVariantIds } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { crumbLabel, kindName } from "@/lib/describe";
import { formatMetric } from "@/lib/format";
import { layoutTree } from "@/lib/layout";
import { unitMetrics } from "@/lib/metrics";
import { NODE_PATH, segmentsToPath } from "@/lib/paths";
import { DEFAULT_PRECISION, getPrecision } from "@/lib/precision";
import { token } from "@/lib/theme-tokens";
import { styleFor } from "@/lib/unit-style";

/** Open Graph image for an explorer page: schematic of the unit + its headline metric. */
const size = { width: 1200, height: 630 };

export async function GET(_req: Request, { params }: { params: Promise<{ variant: string; path?: string[] }> }) {
  const { variant, path } = await params;
  const tree = buildTree(liveVariantIds.includes(variant) ? variant : siteConfig.defaultVariant);
  const node = tree.index.get(segmentsToPath(path)) ?? tree.node;

  const c = {
    bg: token("bg"),
    surface: token("surface-2"),
    border: token("border-strong"),
    fg: token("fg"),
    muted: token("fg-muted"),
    subtle: token("fg-subtle"),
    accent: token("hue-accent"),
    accentText: token("accent-text"),
    data: token("hue-data"),
    hatch: token("hatch"),
  };
  const strokeFor = (kind: Parameters<typeof styleFor>[0], enabled: boolean) => {
    if (!enabled) return c.hatch;
    const g = styleFor(kind).group;
    return g === "compute" ? c.accent : g === "memory" || g === "interconnect" ? c.data : c.border;
  };

  // Schematic of the unit's children, scaled into the right half.
  const box = { x: 640, y: 70, w: 500, h: 490 };
  const root = node.path === NODE_PATH ? tree.node : node;
  const lay = root.layout;
  const aspect = lay?.type === "absolute" ? lay.size.w / lay.size.h : 1;
  const w = Math.min(box.w, box.h * aspect);
  const h = w / aspect;
  const rects = layoutTree(root, { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h });
  const kids = root.children.map((k) => ({ k, r: rects.get(k.path) })).filter((x) => x.r);

  const m = unitMetrics(tree, node, DEFAULT_PRECISION, "dense");
  const headline = m.headline ? formatMetric(m.headline.value, m.headline.unit) : null;
  const pLabel = m.precision?.label ?? getPrecision(DEFAULT_PRECISION)?.label;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: c.bg, color: c.fg, position: "relative", fontFamily: "monospace" }}>
        <div style={{ position: "absolute", left: 64, top: 64, display: "flex", flexDirection: "column", width: 540 }}>
          <div style={{ fontSize: 22, letterSpacing: 2, color: c.accentText, display: "flex" }}>{siteConfig.wordmark}</div>
          <div style={{ fontSize: 22, color: c.muted, marginTop: 48, display: "flex" }}>
            {tree.variant.name} · {kindName(node.kind, tree.architecture.terms)}
          </div>
          <div style={{ fontSize: 64, fontWeight: 700, marginTop: 12, lineHeight: 1.05, display: "flex" }}>{crumbLabel(tree, node)}</div>
          {headline && (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 48 }}>
              <div style={{ fontSize: 20, color: c.subtle, display: "flex" }}>Peak {pLabel} · dense</div>
              <div style={{ fontSize: 48, marginTop: 6, display: "flex" }}>{headline}</div>
            </div>
          )}
          {m.share && <div style={{ fontSize: 20, color: c.muted, marginTop: 16, display: "flex" }}>{m.share.text}</div>}
        </div>
        <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, display: "flex" }} />
        {kids.map(({ k, r }) =>
          r ? (
            <div
              key={k.path}
              style={{
                position: "absolute",
                left: r.x,
                top: r.y,
                width: Math.max(1, r.w),
                height: Math.max(1, r.h),
                background: k.enabled ? c.surface : c.bg,
                border: `1px solid ${strokeFor(k.kind, k.enabled)}`,
                display: "flex",
              }}
            />
          ) : null,
        )}
        <div style={{ position: "absolute", left: 64, bottom: 48, fontSize: 18, color: c.subtle, display: "flex" }}>
          Independent educational project · not affiliated with NVIDIA or AMD
        </div>
      </div>
    ),
    size,
  );
}
