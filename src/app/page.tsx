import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ArchGallery } from "@/components/landing/ArchGallery";
import { Hero, type HeroBlock } from "@/components/landing/Hero";
import { JsonLd } from "@/components/page/JsonLd";
import { ProvenanceBadge } from "@/components/panel/ProvenanceBadge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getVariant } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { dieLocalRects } from "@/lib/layout";
import { formatMetric } from "@/lib/format";
import { gpuPeak } from "@/lib/metrics";
import { isGroup } from "@/lib/roles";

export const metadata: Metadata = {
  title: { absolute: `${siteConfig.name}: zoom from a GPU server down to a single Tensor Core` },
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

const STEPS = [
  ["Node", "Eight GPUs and how they connect: an NVSwitch fabric, or NVLink-bridged pairs over PCIe."],
  ["GPU", "The die (GH100 or GA100): 8 GPCs, the L2 cache, HBM stacks, NVLink and PCIe."],
  ["GPC → TPC → SM", "Clusters of Streaming Multiprocessors, with the fused-off units shown honestly."],
  ["SM sub-partition", "Warp scheduler, registers, CUDA cores and one Tensor Core, each with a real number."],
] as const;

export default function HomePage() {
  const variant = getVariant(siteConfig.defaultVariant);
  const tree = buildTree(siteConfig.defaultVariant);
  const rects = dieLocalRects(tree);
  const blocks: HeroBlock[] = [];
  let order = 0;
  for (const c of tree.gpu.children) {
    const r = rects.get(c.path);
    if (r) blocks.push({ key: c.path, kind: c.kind, enabled: c.enabled, level: 0, order: order++, ...r });
  }
  // TPCs enter together with their GPC, so the whole die is in place within ~2 s.
  for (const gpc of tree.gpu.children.filter((c) => isGroup(c.kind))) {
    const parentOrder = blocks.find((b) => b.key === gpc.path)?.order ?? 0;
    for (const tpc of gpc.children) {
      const r = rects.get(tpc.path);
      if (r) blocks.push({ key: tpc.path, kind: tpc.kind, enabled: tpc.enabled, level: 1, order: parentOrder, ...r });
    }
  }
  const layout = tree.gpu.layout;
  const size = layout?.type === "absolute" ? layout.size : { w: 1600, h: 1000 };
  const fp16 = gpuPeak(tree, "fp16", "dense");
  const bw = tree.variant.totals.find((m) => m.key === "bandwidth.hbm");
  const sms = tree.variant.totals.find((m) => m.key === "count.sms");
  const stats = [
    { label: "Enabled SMs", metric: sms },
    { label: "FP16 dense", metric: fp16 },
    { label: "HBM bandwidth", metric: bw },
  ];

  return (
    <main>
      <JsonLd data={{ "@type": "WebSite", name: siteConfig.name, url: siteConfig.url, description: siteConfig.description }} />
      <section className="bg-dot-grid border-b border-border">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-24">
          <div className="space-y-6">
            <p className="label-mono text-accent-text">Interactive GPU architecture explainer</p>
            <h1 className="text-display text-balance">Zoom from a rack of 8 GPUs down to a single Tensor Core.</h1>
            <p className="max-w-xl text-body text-fg-muted">
              Click through the hardware hierarchy of NVIDIA&apos;s H100 and A100 and AMD&apos;s MI300X with a smooth zoom. Every unit is labeled with real numbers (peak FLOPS
              per precision, bandwidth, capacity and counts), each tagged with where it came from.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="primary" size="lg">
                <Link href={`/${siteConfig.defaultVariant}`}>
                  Explore {variant?.name ?? "H100"} <ArrowRight className="size-4" strokeWidth={1.5} />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="/compare">Compare H100, A100 and MI300X</Link>
              </Button>
            </div>
            <dl className="grid max-w-md grid-cols-3 gap-px border border-border bg-border text-small">
              {stats.map(({ label, metric }) => (
                <div key={label} className="bg-surface-1 p-3">
                  <dt className="text-xs text-fg-subtle">{label}</dt>
                  <dd className="num font-mono text-fg">{metric ? formatMetric(metric.value, metric.unit) : "—"}</dd>
                  {metric && (
                    <dd className="mt-1.5">
                      <ProvenanceBadge metric={metric} />
                    </dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
          <Link href={`/${siteConfig.defaultVariant}/gpu`} aria-label={`Open the ${tree.die.name} die in the explorer`} className="block">
            <Hero blocks={blocks} size={size} label={`Schematic of the ${tree.die.name} die with its GPCs, L2 cache and HBM stacks`} />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="how">
        <h2 id="how" className="text-h1">
          How it works
        </h2>
        <ol className="mt-8 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="space-y-2 bg-surface-1 p-5">
              <p className="label-mono text-[11px] text-fg-subtle">Level {i === 2 ? "2–4" : i === 3 ? 5 : i}</p>
              <h3 className="text-h3">{title}</h3>
              <p className="text-small text-fg-muted">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-small text-fg-muted">
          Numbers carry a badge (Datasheet, Whitepaper, Derived, Measured or Not published). Derived values show their formula.{" "}
          <Link href="/about" className="text-data-text underline underline-offset-2">
            Read the methodology
          </Link>
          .
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6" aria-labelledby="archs">
        <h2 id="archs" className="text-h1">
          Architectures
        </h2>
        <div className="mt-8">
          <ArchGallery />
        </div>
      </section>

      <section className="border-t border-border bg-surface-1">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <h2 className="text-h2">Know a GPU well? Add it.</h2>
            <p className="max-w-xl text-small text-fg-muted">Architectures are data files with cited numbers. No new components needed.</p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="primary">
              <Link href="/contribute">How to contribute</Link>
            </Button>
            <Button asChild variant="secondary">
              <a href={siteConfig.repo.url} target="_blank" rel="noreferrer">
                GitHub <ArrowUpRight className="size-4" strokeWidth={1.5} />
              </a>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
