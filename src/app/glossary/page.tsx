import type { Metadata } from "next";
import Link from "next/link";

import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { glossary } from "@/data/glossary";

export const metadata: Metadata = {
  title: "GPU glossary",
  description: "Plain definitions of GPU hardware terms: SM, TPC, GPC, Tensor Core, warp, shared memory, HBM, NVLink, FP8, sparsity, roofline and more, each linked to the unit in the explorer.",
  alternates: { canonical: "/glossary" },
};

export default function GlossaryPage() {
  const byLetter = new Map<string, typeof glossary>();
  for (const g of glossary) {
    const l = g.title[0]?.toUpperCase() ?? "#";
    byLetter.set(l, [...(byLetter.get(l) ?? []), g]);
  }
  return (
    <PageBody>
      <PageHeader eyebrow="Glossary" title="GPU hardware, defined" lead="Short, precise definitions for the terms you meet when reading about GPUs, each linked to the unit in the explorer." />
      <div className="mt-10 space-y-8">
        {[...byLetter].map(([letter, terms]) => (
          <section key={letter} aria-labelledby={`l-${letter}`} className="grid gap-4 sm:grid-cols-[48px_1fr]">
            <h2 id={`l-${letter}`} className="font-mono text-h2 text-fg-subtle">
              {letter}
            </h2>
            <ul className="divide-y divide-border border-y border-border">
              {terms.map((t) => (
                <li key={t.slug}>
                  <Link href={`/glossary/${t.slug}`} className="group block py-3">
                    <span className="text-body font-medium text-fg group-hover:underline">{t.title}</span>
                    <span className="mt-0.5 block text-small text-fg-muted">{t.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </PageBody>
  );
}
