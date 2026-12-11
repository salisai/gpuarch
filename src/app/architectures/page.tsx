import type { Metadata } from "next";

import { ArchGallery } from "@/components/landing/ArchGallery";
import { PageBody, PageHeader } from "@/components/page/PageHeader";

export const metadata: Metadata = {
  title: "GPU architectures",
  description: "Every GPU architecture in GPU Atlas. NVIDIA Hopper (H100), Ampere (A100) and AMD CDNA 3 (MI300X) are live; B200 is open for contributors.",
  alternates: { canonical: "/architectures" },
};

export default function ArchitecturesPage() {
  return (
    <PageBody wide>
      <PageHeader
        eyebrow="Architectures"
        title="GPU architectures"
        lead="Each architecture is pure data: a die topology, its products and cited numbers. Adding one needs no new components, only data files and a little text."
      />
      <div className="mt-10">
        <ArchGallery />
      </div>
    </PageBody>
  );
}
