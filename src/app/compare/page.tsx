import type { Metadata } from "next";
import Link from "next/link";

import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { SpecTable } from "@/components/page/SpecTable";
import { liveVariants } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { specSections } from "@/lib/specs";

export const metadata: Metadata = {
  title: "Compare H100 SXM5, PCIe and NVL",
  description: "Side-by-side comparison of the H100 SXM5, H100 PCIe and H100 NVL: peak TFLOPS per precision, enabled SMs, memory, bandwidth, NVLink and power, each with its source.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  const trees = liveVariants.map((v) => buildTree(v.id));
  return (
    <PageBody wide>
      <PageHeader
        eyebrow="Compare"
        title="H100 SXM5 vs PCIe vs NVL"
        lead="The three H100 products use the same GH100 die with different units enabled, memory, clocks and power limits. Every number links back to NVIDIA's documents or to a formula."
      >
        <p className="text-small text-fg-muted">
          Explore each one:{" "}
          {trees.map((t, i) => (
            <span key={t.variant.id}>
              {i > 0 && " · "}
              <Link className="text-data-text underline underline-offset-2" href={`/${t.variant.id}/gpu`}>
                {t.variant.name}
              </Link>
            </span>
          ))}
        </p>
      </PageHeader>
      <div className="mt-10">
        <SpecTable sections={specSections(trees)} columns={trees.map((t) => t.variant.shortName)} />
      </div>
    </PageBody>
  );
}
