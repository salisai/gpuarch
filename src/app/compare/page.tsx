import type { Metadata } from "next";
import Link from "next/link";

import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { SpecTable } from "@/components/page/SpecTable";
import { liveVariants } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { specSections } from "@/lib/specs";

export const metadata: Metadata = {
  title: "Compare H100, A100 and MI300X",
  description: "Side-by-side comparison of the H100 SXM5, H100 PCIe, H100 NVL, A100 SXM4 80GB and AMD Instinct MI300X: peak TFLOPS per precision, compute units, memory, bandwidth, interconnect and power, each with its source.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  const trees = liveVariants.map((v) => buildTree(v.id));
  return (
    <PageBody wide>
      <PageHeader
        eyebrow="Compare"
        title="H100 vs A100 vs MI300X"
        lead="The three H100 products use the same GH100 die with different units enabled, memory, clocks and power limits; the A100 SXM4 80GB is the previous generation on the GA100 die; the AMD Instinct MI300X is a chiplet GPU from another vendor. Each vendor counts its compute blocks differently (SMs vs CUs), so compare the GPU totals, not the counts. Every number links back to the vendor's documents or to a formula."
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
        <SpecTable sections={specSections(trees)} columns={trees.map((t) => t.variant.name)} vendors={trees.map((t) => t.architecture.vendor)} />
      </div>
    </PageBody>
  );
}
