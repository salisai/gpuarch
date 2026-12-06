import type { Metadata } from "next";
import { notFound } from "next/navigation";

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
    description: `${title}: ${kindName(node.kind)} in NVIDIA ${tree.variant.name}, explained with cited metrics.`,
    alternates: { canonical: explorerHref(tree.variant.id, node.path) },
  };
}

/** The explorer and its panel live in the (explorer) layout; the page adds metadata only. */
export default async function ExplorerPage(props: Props) {
  await resolve(props);
  return null;
}
