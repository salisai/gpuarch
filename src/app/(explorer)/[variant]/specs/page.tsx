import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/page/JsonLd";
import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { SpecTable } from "@/components/page/SpecTable";
import { Button } from "@/components/ui/button";
import { getSource } from "@/data/sources";
import { getVariant, liveVariantIds } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { specSections } from "@/lib/specs";

export const dynamicParams = false;

export function generateStaticParams() {
  return liveVariantIds.map((variant) => ({ variant }));
}

interface Props {
  params: Promise<{ variant: string }>;
}

async function load(props: Props) {
  const { variant } = await props.params;
  const v = getVariant(variant);
  if (!v || v.status !== "live") notFound();
  return buildTree(v.id);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const tree = await load(props);
  const title = `${tree.variant.name} specifications`;
  return {
    title,
    description: `Every published ${tree.variant.name} number (peak TFLOPS per precision, memory, bandwidth, interconnect, power) with its ${tree.architecture.vendor} source or derivation.`,
    alternates: { canonical: `/${tree.variant.id}/specs` },
  };
}

export default async function SpecsPage(props: Props) {
  const tree = await load(props);
  const v = tree.variant;
  return (
    <PageBody wide>
      <JsonLd data={{ "@type": "TechArticle", headline: `${v.name} specifications`, about: v.name }} />
      <PageHeader
        eyebrow={`${tree.architecture.name} · ${tree.die.name}`}
        title={`${v.name} specifications`}
        lead={`Per-GPU figures as ${tree.architecture.vendor} publishes them, plus the numbers derived from them. Where only a “with sparsity” figure is printed, the dense figure is half of it. Hover a badge for its source or formula.`}
      >
        <div className="flex flex-wrap gap-2 pt-2">
          <Button asChild variant="primary">
            <Link href={`/${v.id}/gpu`}>Explore the {v.shortName} GPU</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/compare">Compare variants</Link>
          </Button>
        </div>
      </PageHeader>
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <SpecTable sections={specSections([tree])} columns={[v.name]} vendors={[tree.architecture.vendor]} />
        <aside className="min-w-0 space-y-8 text-small">
          <section className="space-y-2">
            <h2 className="text-h3">At a glance</h2>
            <dl className="divide-y divide-border border-y border-border">
              {Object.entries(v.facts).map(([k, val]) => (
                <div key={k} className="py-2">
                  <dt className="label-mono text-[10px] text-fg-subtle">{k.replace(/([A-Z])/g, " $1")}</dt>
                  <dd className="text-fg-muted">{val}</dd>
                </div>
              ))}
            </dl>
          </section>
          {v.notes.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-h3">Notes</h2>
              <ul className="space-y-2 text-fg-muted">
                {v.notes.map((n) => (
                  <li key={n} className="border-l-2 border-data pl-3">
                    {n}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="space-y-2">
            <h2 className="text-h3">Sources</h2>
            <ul className="space-y-1.5">
              {v.sources.map((s) => {
                const src = getSource(s.id);
                return src ? (
                  <li key={s.id}>
                    <a href={src.url} target="_blank" rel="noreferrer" className="text-data-text hover:underline">
                      {src.title}
                    </a>
                  </li>
                ) : null;
              })}
            </ul>
          </section>
        </aside>
      </div>
    </PageBody>
  );
}
