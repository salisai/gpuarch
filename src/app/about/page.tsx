import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { ProvenanceBadge } from "@/components/panel/ProvenanceBadge";
import { siteConfig } from "@/config/site";
import { allSources } from "@/data/sources";

export const metadata: Metadata = {
  title: "About and methodology",
  description: "How GPU Atlas gets its numbers: datasheet and whitepaper figures, derivation rules for per-unit metrics, the Tensor Core clock quirk, and every source used.",
  alternates: { canonical: "/about" },
};

function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-12 mb-3 text-h2">{children}</h2>;
}

const PROVENANCE = [
  ["datasheet", "Printed in the vendor's datasheet or product page. Example: H100 SXM5 memory bandwidth, 3.35 TB/s."],
  ["whitepaper", "Stated in the vendor's architecture documentation (whitepaper, technical blog, CUDA or ROCm documentation). Example: 128 FP32 cores per SM."],
  ["derived", "Computed from published numbers. Hover the badge to see the formula. Example: FP16 per SM = 989.5 TFLOPS ÷ 132 SMs."],
  ["measured", "Measured by independent microbenchmarks. Used only where the vendor publishes nothing, and labeled as such."],
  ["unpublished", "The vendor has not published this value. We show “Not published by NVIDIA” (or AMD) rather than guess."],
] as const;

export default function AboutPage() {
  return (
    <PageBody>
      <PageHeader eyebrow="About" title="About and methodology" lead={siteConfig.description} />
      <div className="text-body text-fg-muted [&_p+p]:mt-4">
        <H2>Why this exists</H2>
        <p>
          ML engineers spend their days on hardware they rarely see. Block diagrams in whitepapers are dense and static, and spec tables do not show how
          a 989 TFLOPS GPU breaks down into SMs and Tensor Cores. GPU Atlas lets you zoom from a server to a single Tensor Core and see a cited number
          at every level.
        </p>

        <H2>Where numbers come from</H2>
        <p>Every number on the site carries one of five provenance badges:</p>
        <dl className="mt-4 divide-y divide-border border-y border-border">
          {PROVENANCE.map(([p, text]) => (
            <div key={p} className="grid gap-2 py-3 sm:grid-cols-[130px_1fr]">
              <dt>
                <ProvenanceBadge metric={{ provenance: p, sources: [], formula: undefined }} />
              </dt>
              <dd className="text-small">{text}</dd>
            </div>
          ))}
        </dl>

        <H2>How per-unit numbers are derived</H2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="text-fg">The datasheet total per GPU is the source of truth.</strong> Per-unit compute is the GPU total times the share of
            enabled SMs (or, on AMD, CUs) in that unit, so per-unit numbers always add up exactly to the vendor&apos;s figure. Automated tests check this for every precision and
            product.
          </li>
          <li>SM = GPU total ÷ enabled SMs. TPC and GPC = SM value × enabled SMs inside. SMSP and Tensor Core = SM ÷ 4.</li>
          <li>FP32 core = SM FP32 ÷ 128; FP64 core = SM FP64 ÷ 64.</li>
          <li>MI300X: CU = GPU total ÷ 304 enabled CUs. XCD and I/O die = CU value × enabled CUs inside. SIMD and Matrix Core = CU ÷ 4.</li>
          <li>
            NVIDIA quotes most Tensor Core peaks “with sparsity”. Dense = sparse ÷ 2, stored as derived. Dense is the default view because it is what
            ordinary models get.
          </li>
          <li>Node totals = GPU totals × GPUs in the node. HBM per stack = GPU bandwidth or capacity ÷ active stacks.</li>
          <li>Bandwidth and FLOPS use decimal units (1 TB/s = 10¹² B/s). Memory capacity follows NVIDIA&apos;s convention (“80 GB”).</li>
        </ul>

        <H2>The clock quirk</H2>
        <p>
          For H100, dividing NVIDIA&apos;s FP32 peak by (SMs × FLOP per clock) gives an implied clock close to the maximum boost clock, but the same
          calculation for Tensor Core peaks gives a lower clock. In other words, the published H100 Tensor Core figures are not simply “per-clock rate ×
          boost clock”. (A100 is simpler: NVIDIA states that every A100 peak is based on the 1,410 MHz boost clock, and the arithmetic agrees. So is MI300X: every AMD peak equals per-CU rate × 304 CUs × the 2,100 MHz peak engine clock.) That is
          why GPU Atlas never recomputes GPU totals from per-clock rates and only ever divides the published totals. We show the implied FP32 clock as a
          derived metric; per-SM Tensor Core rates appear only where NVIDIA states them in text (A100) and are marked unpublished otherwise (H100).
        </p>

        <H2>Fused-off units are illustrative</H2>
        <p>
          The full GH100 die has 144 SMs; products enable 132 or 114. The full GA100 die has 128 SMs in 8 GPCs; A100 enables 108 SMs in 7 GPCs. Each
          MI300X XCD has 40 CUs, of which 38 are active. Which units are disabled varies from chip to chip and is not published. The explorer uses a fixed, deterministic layout (whole TPCs
          on NVIDIA, the last two CUs of each XCD on AMD; highest indices first) and says so wherever fused-off units appear.
        </p>

        <H2>Sources</H2>
        <ul className="space-y-1.5 text-small">
          {allSources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-data-text hover:underline">
                {s.title} <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
              </a>
            </li>
          ))}
        </ul>

        <H2>Disclaimer</H2>
        <p>{siteConfig.disclaimer}</p>
        <p>
          Found a wrong number? Please{" "}
          <a className="text-data-text underline" href={`${siteConfig.repo.url}/issues/new?template=data-correction.yml`} target="_blank" rel="noreferrer">
            open a data correction
          </a>{" "}
          with a source.
        </p>
      </div>
    </PageBody>
  );
}
