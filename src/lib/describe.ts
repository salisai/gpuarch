import type { ResolvedNode, ResolvedTree } from "@/lib/build-tree";
import type { Terms } from "@/data/schema";
import { NODE_PATH } from "@/lib/paths";
import { isInactiveKind } from "@/lib/roles";

/** Human label for a crumb or a heading ("GPU" rather than the die name at that level). */
export function crumbLabel(tree: ResolvedTree, node: ResolvedNode): string {
  if (node.path === NODE_PATH) return tree.variant.name;
  if (node.path === "gpu") return "GPU";
  return node.label;
}

const KIND_NAMES: Record<ResolvedNode["kind"], string> = {
  node: "Server node",
  gpu: "GPU",
  gpc: "Graphics Processing Cluster",
  tpc: "Texture Processing Cluster",
  sm: "Streaming Multiprocessor",
  smsp: "SM sub-partition",
  "tensor-core": "Tensor Core",
  "fp32-core": "FP32 CUDA cores",
  "fp64-core": "FP64 cores",
  "int32-core": "INT32 cores",
  scheduler: "Warp scheduler",
  dispatch: "Dispatch unit",
  "register-file": "Register file",
  icache: "Instruction cache",
  "l1-smem": "L1 cache / shared memory",
  l2: "L2 cache",
  tma: "Tensor Memory Accelerator",
  sfu: "Special function units",
  ldst: "Load/store units",
  texture: "Texture units",
  hbm: "HBM stack",
  "memory-controller": "Memory controller",
  nvlink: "NVLink",
  nvswitch: "NVSwitch",
  pcie: "PCIe",
  link: "Link",
  gigathread: "GigaThread Engine",
  media: "Media engines",
  iod: "I/O die",
  xcd: "Accelerator complex die",
  cu: "Compute Unit",
  simd: "SIMD unit",
  "matrix-core": "Matrix Core",
  lds: "Local data share",
  l1: "L1 cache",
  "infinity-cache": "Infinity Cache",
  "infinity-fabric": "Infinity Fabric",
  ace: "Asynchronous compute engine",
  "scalar-unit": "Scalar unit",
  die: "Compute die",
  cpu: "CPU",
  "rt-core": "RT Core",
  raster: "Raster Engine",
  rop: "ROP partition",
  polymorph: "PolyMorph Engine",
};

/** Kind badge text, in the architecture's own words when it overrides one. */
export function kindName(kind: ResolvedNode["kind"], terms?: Pick<Terms, "kindNames">): string {
  return terms?.kindNames[kind] ?? KIND_NAMES[kind];
}

/** Accessible name for a unit button, e.g. "GPC 3, 9 TPCs, 16 enabled SMs". */
export function describeUnit(node: ResolvedNode, terms?: Pick<Terms, "blocks">): string {
  const parts = [node.label];
  if (!node.enabled) parts.push(isInactiveKind(node.kind) ? "inactive" : "fused off");
  switch (node.kind) {
    case "gpc":
      parts.push(`${node.children.length} TPCs`, `${node.sms.enabled} enabled SMs`);
      break;
    case "tpc":
      parts.push(`${node.sms.enabled} of ${node.sms.total} SMs enabled`);
      break;
    case "gpu":
      parts.push(`${node.sms.enabled} enabled ${terms?.blocks ?? "SMs"}`);
      break;
    case "sm":
      parts.push("4 sub-partitions");
      break;
    case "iod":
      parts.push(`${node.children.filter((c) => c.kind === "xcd").length} XCDs`, `${node.sms.enabled} enabled CUs`);
      break;
    case "xcd":
      parts.push(`${node.sms.enabled} of ${node.sms.total} CUs enabled`);
      break;
    case "cu":
      parts.push("4 SIMD units, 4 Matrix Cores");
      break;
    default:
      if (node.repeat) parts.push(`${node.repeat} units`);
      parts.push(kindName(node.kind));
  }
  if (node.zoomable && node.enabled) parts.push("press Enter to zoom in");
  return parts.join(", ");
}
