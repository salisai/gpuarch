import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/page/JsonLd";
import { siteConfig } from "@/config/site";
import { kindName } from "@/lib/describe";
import { liveVariantIds } from "@/data/registry";
import { buildTree, zoomablePaths, type ResolvedNode, type ResolvedTree } from "@/lib/build-tree";
import { explorerHref, pathToSegments, segmentsToPath } from "@/lib/paths";

export const dynamicParams = false;

export function generateStaticParams() {
  return liveVariantIds.flatMap((variant) =>
    zoomablePaths(buildTree(variant)).map((p) => ({ variant, path: pathToSegments(p) })),
  );
}

interface Props {
  params: Promise<{ variant: string; path?: string[] }>;
}

async function resolve(props: Props): Promise<{ tree: ResolvedTree; node: ResolvedNode }> {
  const { variant, path } = await props.params;
  if (!liveVariantIds.includes(variant)) notFound();
  const tree = buildTree(variant);
  const node = tree.index.get(segmentsToPath(path));
  if (!node || (!node.zoomable && node.path !== "")) notFound();
  return { tree, node };
}

function titleOf(tree: ResolvedTree, node: ResolvedNode): string {
  if (node.path === "") return `${tree.variant.name} server node`;
  if (node.path === "gpu") return `${tree.variant.name} GPU (${tree.die.name})`;
  return `${node.label} · ${tree.variant.name}`;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { tree, node } = await resolve(props);
  const title = titleOf(tree, node);
  return {
    title,
    description: `${title}: ${kindName(node.kind, tree.architecture.terms)} in ${tree.architecture.vendor} ${tree.variant.name}, explained with cited metrics.`,
    alternates: { canonical: explorerHref(tree.variant.id, node.path) },
    openGraph: {
      title,
      images: [{ url: `/og/${tree.variant.id}${node.path ? `/${node.path}` : ""}`, width: 1200, height: 630, alt: `Schematic of ${title}` }],
    },
  };
}

/** The explorer and its panel live in the (explorer) layout; the page adds metadata only. */
export default async function ExplorerPage(props: Props) {
  const { tree, node } = await resolve(props);
  const title = titleOf(tree, node);
  return (
    <JsonLd
      data={{
        "@type": "TechArticle",
        headline: title,
        description: `${kindName(node.kind, tree.architecture.terms)} in ${tree.architecture.vendor} ${tree.variant.name}.`,
        url: `${siteConfig.url}${explorerHref(tree.variant.id, node.path)}`,
        about: { "@type": "Thing", name: tree.variant.name },
        isPartOf: { "@type": "WebSite", name: siteConfig.name, url: siteConfig.url },
      }}
    />
  );
}
