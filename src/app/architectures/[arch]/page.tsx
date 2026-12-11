import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/page/JsonLd";
import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { SpecTable } from "@/components/page/SpecTable";
import { Button } from "@/components/ui/button";
import { getSource } from "@/data/sources";
import { architectures, getArchitecture, variantsOf } from "@/data/registry";
import { buildTree } from "@/lib/build-tree";
import { specSections } from "@/lib/specs";

export const dynamicParams = false;

export function generateStaticParams() {
  return architectures.map((a) => ({ arch: a.id }));
}

interface Props {
  params: Promise<{ arch: string }>;
}

async function load(props: Props) {
  const { arch } = await props.params;
  const a = getArchitecture(arch);
  if (!a) notFound();
  return a;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const a = await load(props);
  return {
    title: `${a.vendor} ${a.name} architecture`,
    description: `What is new in ${a.vendor} ${a.name}, and how its products compare. ${a.summary}`.slice(0, 300),
    alternates: { canonical: `/architectures/${a.id}` },
  };
}

export default async function ArchitecturePage(props: Props) {
  const a = await load(props);
  const trees = variantsOf(a.id)
    .filter((v) => v.status === "live")
    .map((v) => buildTree(v.id));
  const first = trees[0];
  return (
    <PageBody wide>
      <JsonLd data={{ "@type": "TechArticle", headline: `${a.vendor} ${a.name} architecture`, description: a.summary }} />
      <PageHeader eyebrow={[a.vendor, a.year, a.computeCapability ? `compute capability ${a.computeCapability}` : null].filter(Boolean).join(" · ")} title={a.name} lead={a.summary}>
        {first && (
          <div className="flex flex-wrap gap-2 pt-2">
            {trees.map((t, i) => (
              <Button key={t.variant.id} asChild variant={i === 0 ? "primary" : "secondary"}>
                <Link href={`/${t.variant.id}`}>Explore {t.variant.name}</Link>
              </Button>
            ))}
          </div>
        )}
      </PageHeader>

      <section className="mt-12 space-y-6" aria-labelledby="innovations">
        <h2 id="innovations" className="text-h2">
          Key innovations
        </h2>
        <ol className="grid gap-px border border-border bg-border md:grid-cols-2">
          {a.innovations.map((inn, i) => (
            <li key={inn.id} className="space-y-2 bg-surface-1 p-5">
              <p className="label-mono text-[11px] text-fg-subtle">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="text-h3">{inn.title}</h3>
              <p className="text-small text-fg-muted">{inn.summary}</p>
              <p className="flex flex-col gap-1 text-xs">
                {inn.sources.map((s) => {
                  const src = getSource(s.id);
                  return src ? (
                    <a key={`${s.id}${s.locator ?? ""}`} href={src.url} target="_blank" rel="noreferrer" className="text-data-text hover:underline">
                      {src.title}
                      {s.locator ? `, ${s.locator}` : ""}
                      <ArrowUpRight className="ml-0.5 inline size-3 align-baseline" strokeWidth={1.5} aria-hidden />
                    </a>
                  ) : null;
                })}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {trees.length > 0 && (
        <section className="mt-14 space-y-6" aria-labelledby="variants">
          <h2 id="variants" className="text-h2">
            Products compared
          </h2>
          <SpecTable sections={specSections(trees).slice(0, 3)} columns={trees.map((t) => t.variant.shortName)} vendors={trees.map((t) => t.architecture.vendor)} />
          <Link href="/compare" className="inline-block text-small text-data-text hover:underline">
            Full comparison →
          </Link>
        </section>
      )}
    </PageBody>
  );
}
