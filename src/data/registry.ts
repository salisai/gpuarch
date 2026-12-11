/**
 * THE place to register architectures, dies and variants. Adding a product means
 * adding data files and one line here; no component changes are needed.
 */
import { ampereArchitecture } from "@/data/architectures/ampere/architecture";
import { ga100Die } from "@/data/architectures/ampere/die-ga100";
import { a100Sxm4 } from "@/data/architectures/ampere/variants/a100-sxm4-80gb";
import { cdna3Architecture } from "@/data/architectures/cdna3/architecture";
import { mi300xDie } from "@/data/architectures/cdna3/die-mi300x";
import { mi300x } from "@/data/architectures/cdna3/variants/mi300x";
import { hopperArchitecture } from "@/data/architectures/hopper/architecture";
import { gh100Die } from "@/data/architectures/hopper/die-gh100";
import { h100Nvl } from "@/data/architectures/hopper/variants/h100-nvl";
import { h100Pcie } from "@/data/architectures/hopper/variants/h100-pcie";
import { h100Sxm } from "@/data/architectures/hopper/variants/h100-sxm";
import { hopperH200Architecture } from "@/data/architectures/hopper-h200/architecture";
import { gh100H200Die } from "@/data/architectures/hopper-h200/die-gh100-h200";
import { h200Nvl } from "@/data/architectures/hopper-h200/variants/h200-nvl";
import { h200Sxm } from "@/data/architectures/hopper-h200/variants/h200-sxm";
import { rubinArchitecture } from "@/data/architectures/rubin/architecture";
import { rubinDie } from "@/data/architectures/rubin/die-rubin";
import { rubinNvl72 } from "@/data/architectures/rubin/variants/rubin-nvl72";
import { voltaArchitecture } from "@/data/architectures/volta/architecture";
import { gv100Die } from "@/data/architectures/volta/die-gv100";
import { v100Sxm2 } from "@/data/architectures/volta/variants/v100-sxm2";
import { blackwellRtxArchitecture } from "@/data/architectures/blackwell-rtx/architecture";
import { gb202Die } from "@/data/architectures/blackwell-rtx/die-gb202";
import { rtx5090 } from "@/data/architectures/blackwell-rtx/variants/rtx-5090";
import type { Architecture, Die, NodeTemplate, Variant } from "@/data/schema";

export const architectures: readonly Architecture[] = [rubinArchitecture, blackwellRtxArchitecture, hopperArchitecture, hopperH200Architecture, ampereArchitecture, voltaArchitecture, cdna3Architecture];
export const dies: readonly Die[] = [gh100Die, gh100H200Die, ga100Die, mi300xDie, rubinDie, gv100Die, gb202Die];
/** Order = order in the variant switcher (which lists the variants of one architecture). */
export const variants: readonly Variant[] = [h100Sxm, h100Pcie, h100Nvl, h200Sxm, h200Nvl, a100Sxm4, mi300x, rubinNvl72, v100Sxm2, rtx5090];

/** Architectures we want next; shown as "Contribute this" cards. */
export const plannedArchitectures = [
  { id: "blackwell", name: "Blackwell", product: "B200", vendor: "NVIDIA", year: 2024 },
] as const;

export const liveVariants: readonly Variant[] = variants.filter((v) => v.status === "live");
export const liveVariantIds: readonly string[] = liveVariants.map((v) => v.id);

export function getVariant(id: string): Variant | undefined {
  return variants.find((v) => v.id === id);
}

export function getArchitecture(id: string): Architecture | undefined {
  return architectures.find((a) => a.id === id);
}

export function getDie(id: string): Die | undefined {
  return dies.find((d) => d.id === id);
}

export function getNodeTemplate(die: Die, id: string): NodeTemplate | undefined {
  return die.nodeTemplates.find((t) => t.id === id);
}

export function variantsOf(architectureId: string): Variant[] {
  return liveVariants.filter((v) => v.architecture === architectureId);
}

/** Resolve everything a variant needs, or throw (data bugs must fail loudly at build/test time). */
export function resolveVariant(id: string): { variant: Variant; die: Die; architecture: Architecture; template: NodeTemplate } {
  const variant = getVariant(id);
  if (!variant) throw new Error(`Unknown variant "${id}"`);
  const die = getDie(variant.die);
  if (!die) throw new Error(`Variant "${id}" references unknown die "${variant.die}"`);
  const architecture = getArchitecture(variant.architecture);
  if (!architecture) throw new Error(`Variant "${id}" references unknown architecture "${variant.architecture}"`);
  const template = getNodeTemplate(die, variant.node.template);
  if (!template) throw new Error(`Variant "${id}" references unknown node template "${variant.node.template}"`);
  return { variant, die, architecture, template };
}
