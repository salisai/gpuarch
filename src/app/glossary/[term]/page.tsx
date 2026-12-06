import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/page/JsonLd";
import { PageBody, PageHeader } from "@/components/page/PageHeader";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getGlossaryEntry, glossary } from "@/data/glossary";
import { getSource } from "@/data/sources";
import { variantsOf } from "@/data/registry";
import { explorerHref } from "@/lib/paths";

export const dynamicParams = false;

export function generateStaticParams() {
  return glossary.map((g) => ({ term: g.slug }));
}

interface Props {
  params: Promise<{ term: string }>;
}

async function load(props: Props) {
  const { term } = await props.params;
  const g = getGlossaryEntry(term);
  if (!g) notFound();
  return g;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const g = await load(props);
  return {
    title: `What is ${g.title.replace(/ \(.*\)$/, "")}?`,
    description: g.summary,
    alternates: { canonical: `/glossary/${g.slug}` },
  };
}

export default async function GlossaryTermPage(props: Props) {
  const g = await load(props);
  const Body = g.default;
  const variant = variantsOf(g.architecture).find((v) => v.status === "live")?.id ?? siteConfig.defaultVariant;
  const href = explorerHref(variant, g.explore.path, { unit: g.explore.unit });
  const related = g.related.map((s) => getGlossaryEntry(s)).filter((x) => x !== undefined);
  return (
    <PageBody>
      <JsonLd
        data={{
          "@type": "TechArticle",
          headline: g.title,
          description: g.summary,
          url: `${siteConfig.url}/glossary/${g.slug}`,
          isPartOf: { "@type": "WebSite", name: siteConfig.name, url: siteConfig.url },
        }}
      />
      <nav aria-label="Breadcrumb" className="mb-6 font-mono text-xs text-fg-subtle">
        <Link href="/glossary" className="hover:text-fg">
          Glossary
        </Link>{" "}
        / <span className="text-fg-muted">{g.title}</span>
      </nav>
      <PageHeader eyebrow="Glossary" title={g.title} lead={g.summary}>
        <div className="pt-2">
          <Button asChild variant="primary">
            <Link href={href}>
              See it in the explorer <ArrowRight className="size-4" strokeWidth={1.5} />
            </Link>
          </Button>
        </div>
      </PageHeader>
      <article className="prose-panel mt-8 text-body text-fg-muted">
        <Body />
      </article>
      {related.length > 0 && (
        <section className="mt-10 space-y-3" aria-labelledby="related">
          <h2 id="related" className="text-h3">
            Related terms
          </h2>
          <ul className="flex flex-wrap gap-2">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={`/glossary/${r.slug}`} className="inline-flex h-8 items-center rounded-sm border border-border px-3 text-small text-fg-muted hover:bg-surface-3 hover:text-fg">
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-10 space-y-2" aria-labelledby="sources">
        <h2 id="sources" className="text-h3">
          Sources
        </h2>
        <ul className="space-y-1 text-small">
          {g.sources.map((id) => {
            const s = getSource(id);
            return s ? (
              <li key={id}>
                <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-data-text hover:underline">
                  {s.title} <ArrowUpRight className="size-3.5" strokeWidth={1.5} aria-hidden />
                </a>
              </li>
            ) : null;
          })}
        </ul>
      </section>
    </PageBody>
  );
}
