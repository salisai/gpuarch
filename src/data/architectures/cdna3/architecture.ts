import { defineArchitecture } from "@/data/define";
import type { Architecture, ArchitectureInput } from "@/data/schema";
import { cite } from "@/data/sources";

const wp = (locator: string) => [cite("cdna3-whitepaper", locator)];
const table1 = [cite("cdna3-whitepaper", "Table 1: FLOPS/clock/CU"), cite("rocm-mi300-microarch", "Peak-performance capabilities of the MI300X: FLOPS/CLOCK/CU")];

/**
 * AMD CDNA 3 (MI300 series) family facts. Per-clock rates are per Compute Unit (CU) and are
 * never multiplied into GPU totals: per-unit numbers divide AMD's datasheet totals instead.
 */
const cdna3: ArchitectureInput = {
  id: "cdna3",
  name: "CDNA 3",
  vendor: "AMD",
  year: 2023,
  terms: {
    block: "CU",
    blocks: "CUs",
    matrixUnit: "Matrix Core",
    matrixUnits: "Matrix Cores",
    matrixShort: "Matrix",
    vectorEngine: "SIMD vector units",
    vectorCores: "Stream processors",
    kindNames: { scheduler: "Scheduler", ldst: "Vector memory (load/store)" },
  },
  smNotes: [
    "AMD's peak figures equal per-clock rate × 304 CUs × the 2,100 MHz peak engine clock, for vector and matrix alike: 304 × 2,048 FLOP/clk × 2.1 GHz = 1,307.4 TFLOPS FP16. Per-unit numbers still divide the datasheet total, so they add up to it exactly.",
    "Each XCD has 40 CUs, of which 38 are active (2 disabled for yield). Which two are disabled varies from chip to chip; the explorer shows the last two of each XCD as fused off, as an illustration.",
  ],
  summary:
    "AMD's 2023 data-center GPU architecture, built from chiplets: eight accelerator complex dies (XCDs, 38 active Compute Units each) stacked on four I/O dies that hold a 256 MB Infinity Cache and the HBM3 interfaces. Matrix Cores add FP8, TF32 and 2:4 structured sparsity.",
  metrics: [
    { key: "perclk.fp64", label: "FP64 vector FLOP per clock per CU", value: 128, unit: "flops", provenance: "whitepaper", sources: table1 },
    { key: "perclk.fp64tc", label: "FP64 matrix FLOP per clock per CU", value: 256, unit: "flops", provenance: "whitepaper", sources: table1 },
    { key: "perclk.fp32", label: "FP32 vector FLOP per clock per CU", value: 256, unit: "flops", provenance: "whitepaper", sources: table1 },
    { key: "perclk.fp32m", label: "FP32 matrix FLOP per clock per CU", value: 256, unit: "flops", provenance: "whitepaper", sources: table1 },
    {
      key: "perclk.tf32",
      label: "TF32 matrix FLOP per clock per CU (dense)",
      value: 1024,
      unit: "flops",
      provenance: "whitepaper",
      sources: table1,
      note: "The white paper lists TF32 as a matrix format; ROCm's MI300 page labels the same row \"Vector TF32\".",
    },
    { key: "perclk.fp16", label: "FP16 / BF16 matrix FLOP per clock per CU (dense)", value: 2048, unit: "flops", provenance: "whitepaper", sources: table1 },
    { key: "perclk.fp8", label: "FP8 matrix FLOP per clock per CU (dense)", value: 4096, unit: "flops", provenance: "whitepaper", sources: table1 },
    { key: "perclk.int8", label: "INT8 matrix ops per clock per CU (dense)", value: 4096, unit: "ops", provenance: "whitepaper", sources: table1 },
    {
      key: "perclk.sparse",
      label: "Matrix ops per clock per CU, with sparsity (max)",
      value: 8192,
      unit: "ops",
      provenance: "whitepaper",
      sources: wp("Compute unit architecture: sparsity \"doubling the computational throughput up to an incredible 8K operations per clock for a CU\""),
    },
  ],
  innovations: [
    {
      id: "chiplets",
      title: "Chiplets in 3D: XCDs on I/O dies",
      summary:
        "Compute and memory/communication are split across a dozen chiplets: eight 5 nm accelerator complex dies (XCDs) stacked vertically on four 6 nm I/O dies (IODs), all tied together with AMD Infinity Fabric. Software still sees one logical GPU.",
      sources: wp("Introduction; AMD CDNA 3 memory hierarchy"),
    },
    {
      id: "matrix-cores",
      title: "Matrix Cores with FP8, TF32 and sparsity",
      summary:
        "Matrix Cores add FP8 (E4M3 and E5M2) and TF32, and double FP16/BF16 throughput per CU per clock over CDNA 2 (2,048 vs 1,024 FLOP). When at least two of every four inputs are zero, sparse mode doubles throughput again, to up to 8K operations per clock per CU.",
      sources: wp("Compute unit architecture; Table 1"),
    },
    {
      id: "infinity-cache",
      title: "256 MB AMD Infinity Cache",
      summary:
        "A memory-side last-level cache on the I/O dies: 128 channels of 2 MB in front of the eight HBM3 stacks, with 17.2 TB/s peak bandwidth. It caches memory contents and does not take part in coherency, so it absorbs no snoop traffic.",
      sources: wp("AMD Infinity Cache"),
    },
    {
      id: "l2-coherence",
      title: "A 4 MB L2 per XCD, coherent across dies",
      summary:
        "Each XCD's 4 MB, 16-channel L2 coalesces the traffic of its 38 CUs before it crosses to the I/O dies. A snoop filter in the Infinity Cache resolves coherent requests between XCDs' L2s without disturbing them.",
      sources: wp("Memory hierarchy: L2"),
    },
    {
      id: "cu",
      title: "A wider Compute Unit",
      summary:
        "The instruction cache is shared by two CUs and doubled to 64 KB; the L1 vector cache moves to 128-byte lines and doubles to 32 KB; the 64 KB Local Data Share stays. Vector and matrix throughput per CU doubles or quadruples for many formats.",
      sources: wp("AMD CDNA 3 compute unit architecture"),
    },
    {
      id: "hbm3",
      title: "192 GB of HBM3 at 5.3 TB/s",
      summary: "Eight HBM3 stacks of 24 GB on an 8,192-bit interface at 5.2 Gbps give 192 GB and 5.3 TB/s peak per MI300X.",
      sources: wp("AMD Infinity Cache; Table 2"),
    },
    {
      id: "partitioning",
      title: "Spatial partitioning",
      summary:
        "An MI300X can run as one GPU or be split into up to eight partitions, one per XCD, with SR-IOV isolation. Memory can be split separately into one or four NUMA partitions (NPS1 / NPS4).",
      sources: wp("Spatial partitioning"),
    },
    {
      id: "fabric",
      title: "4th Gen Infinity Fabric, fully connected 8-GPU nodes",
      summary:
        "Each I/O die has two x16 Infinity Fabric links running at up to 32 Gbps. On the MI300X Platform, each GPU uses seven of them to reach every other GPU directly (128 GB/s each), and one serves as its PCIe Gen5 x16 host link.",
      sources: [...wp("Communication and scaling"), cite("mi300x-platform-datasheet", "AMD Instinct MI300X Platform")],
    },
  ],
  sources: [cite("cdna3-whitepaper"), cite("mi300x-datasheet"), cite("rocm-mi300-microarch"), cite("rocm-gpu-specs"), cite("hip-hardware")],
};

export const cdna3Architecture: Architecture = defineArchitecture(cdna3);
