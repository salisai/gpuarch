import type { Terms } from "@/data/schema";

/** NVIDIA's vocabulary: the default for every architecture that does not set `terms`. */
export const DEFAULT_TERMS: Terms = {
  block: "SM",
  blocks: "SMs",
  matrixUnit: "Tensor Core",
  matrixUnits: "Tensor Cores",
  matrixShort: "TC",
  vectorEngine: "CUDA cores",
  vectorCores: "FP32 CUDA cores",
  kindNames: {},
  precisionLabels: {},
};
