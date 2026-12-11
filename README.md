# GPU Atlas

**Zoom from a rack of 8 GPUs down to a single Tensor Core, with real numbers at every level.**

<!-- TODO(maintainer): record a ~10 s screen capture (node → GPU → GPC → TPC → SM → SMSP, then a variant switch)
     and save it as .github/media/demo.gif. -->
![GPU Atlas demo](.github/media/demo.gif)

**Live demo:** _coming soon_. The first Vercel deployment will be linked here. To run it locally, see [Quick start](#quick-start).

GPU Atlas is an open-source, interactive explainer of GPU architectures. Click through the hardware hierarchy with a smooth camera zoom. Every unit is labeled and carries its real metrics, and each number is tagged with where it came from.

## Features

- **Zoom from the rack to the Tensor Core:** node (8 GPUs + interconnect) → GPU die (GH100 / GA100) → GPC → TPC → SM → SM sub-partition → unit detail. On AMD MI300X: node → package → I/O die → XCD → Compute Unit → unit detail (SIMDs, Matrix Cores, LDS …). Every level has its own URL, so deep links open straight at that level.
- **Real, cited metrics:** peak FLOPS per precision (dense and 2:4 sparse), bandwidth, capacity and counts. Every number carries a provenance badge (`Datasheet` · `Whitepaper` · `Derived` · `Measured` · `Not published`), and derived values show their formula.
- **Seven gallery entries, ten products:** GeForce RTX 5090 (Blackwell RTX: a standalone desktop card with RT Cores, raster engines and ROPs next to its Tensor Cores; the fused-off units are illustrative), V100 SXM2 (Volta, the first Tensor Cores, in a DGX-1 whose eight GPUs are wired directly in an NVLink hybrid cube mesh), Vera Rubin NVL72 (Rubin: a 72-GPU, 36-CPU rack in one NVLink 6 domain, each GPU two compute dies with 224 SMs; the SMs-per-GPC split is illustrative and marked so), H100 SXM5, PCIe and NVL (Hopper), H200 SXM and NVL (Hopper with 141 GB of HBM3e, on an HGX H200 board or 4-way NVLink-bridged PCIe cards), A100 SXM4 80GB (Ampere, on an HGX A100 board with six NVSwitches) and AMD Instinct MI300X (CDNA 3, eight GPUs fully connected by Infinity Fabric). Switching keeps your place. Fused-off units hatch in or out and numbers count to their new values. The node view shows why NVSwitch (SXM5, H200 SXM, A100) differs from NVLink-bridged pairs (H100 PCIe/NVL), 4-way bridges (H200 NVL) from a switchless, fully connected mesh (MI300X), and how a whole rack shares one switched domain (Vera Rubin NVL72).
- **Dark and light themes:** both first-class, with a circular reveal on toggle.
- **Mobile:** tap to select, tap again to zoom, pinch and pan, plus a bottom sheet with snap points.
- **Accessible:** full keyboard navigation (`Enter`, `Esc`, arrows, `?`, `Ctrl/⌘ K`), a screen-reader mirror of the hierarchy, `prefers-reduced-motion` support and WCAG AA contrast (tested).
- **Every page is static and crawlable:** server-rendered panel text, per-unit Open Graph images, a sitemap, and a glossary of 41 terms.

## Quick start

Requires Node 24+ and pnpm.

```bash
pnpm i
pnpm dev            # http://localhost:3000
```

| Command | What it does |
|---|---|
| `pnpm build` | Production build (static generation of ~2,400 pages) |
| `pnpm lint` / `pnpm typecheck` | ESLint / `tsc --noEmit` (strict) |
| `pnpm test` | Vitest: data integrity, metric sums, layout, contrast, formatting |
| `pnpm e2e` | Playwright on desktop and mobile: explorer flow, axe-core, overflow at 360–1920 px (run `pnpm build` first) |
| `pnpm check:colors` | Fails if a color literal appears outside `src/styles/theme.css` |
| `pnpm validate:data` | Zod-validates every architecture, die and variant |

## Add an architecture in 5 steps

Adding a GPU means adding **data files only**. No component changes are needed.

1. Copy `src/data/architectures/_template/` to `src/data/architectures/<family>/` (e.g. `ampere/`).
2. Fill in `architecture.ts`, `die-<chip>.ts` and `variants/*.ts` with **cited** numbers.
3. Add `units/*.mdx` text for any unit kind Hopper does not already describe.
4. Register the variant(s) in `src/data/registry.ts`.
5. Run `pnpm validate:data && pnpm test`. The tests check that per-unit numbers add up to the datasheet totals.

The only case that touches code is a brand-new unit kind (`schema.ts` + `unit-style.ts` + a token in `theme.css`). See [CONTRIBUTING.md](CONTRIBUTING.md).

## Data accuracy policy

Accuracy is the product. Every number has a provenance:

| Provenance | Meaning |
|---|---|
| `datasheet` | Printed in the vendor's datasheet or product page |
| `whitepaper` | Stated in the vendor's architecture whitepaper, technical blog or official documentation |
| `derived` | Computed from cited numbers; the formula is shown (e.g. `989.4 TFLOPS ÷ 132 SMs`) |
| `measured` | From a peer-reviewed or reproducible microbenchmark |
| `unpublished` | The vendor has not published it. Stored as `null` and shown as "Not published by NVIDIA" (or AMD) |

Per-unit metrics are always **the datasheet total divided by the enabled units**, never per-clock rate × boost clock. For H100, NVIDIA quotes Tensor Core peaks at a lower clock than the FP32 boost clock, and the explorer shows that quirk (A100's peaks all use its 1,410 MHz boost clock; MI300X's all use its 2,100 MHz peak engine clock). The layout of fused-off SMs and CUs is illustrative: the real disabled units vary from chip to chip, and the UI says so. Found a wrong number? Open a [data correction](https://github.com/salisai/gpuarch/issues/new?template=data-correction.yml) with a source.

## Roadmap

- NVIDIA Ampere: A100 PCIe and A100 40GB (A100 SXM4 80GB is live)
- NVIDIA Blackwell (B200), once NVIDIA publishes its GPC/TPC layout
- AMD CDNA 3: MI325X and MI300A (MI300X is live)
- DGX SuperPOD level (256 GPUs over the NVLink Switch System)
- Data-flow animations (a GEMM tile moving HBM → L2 → SMEM → Tensor Core)
- Internationalization

## Contributing

Contributions are welcome, especially new architectures and data corrections. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started.

## Deployment

The site is fully static apart from on-demand Open Graph images (`/og/...`), and deploys to Vercel with no configuration (no `vercel.json` needed):

1. Import the repository in Vercel (framework preset: Next.js, install command `pnpm i`).
2. Set `NEXT_PUBLIC_SITE_URL` to the production URL. It is used for canonical URLs, the sitemap and OG images.

Pages revalidate once a day so the GitHub star count in the top bar stays fresh.

## Disclaimer

Independent educational project. Not affiliated with or endorsed by NVIDIA or AMD. NVIDIA, Hopper, H100, H200, Ampere, A100, Volta, V100, Blackwell, GeForce, RTX, DGX, Rubin, Vera, NVLink and NVFP4 are trademarks of NVIDIA Corporation. AMD, Instinct, CDNA, Infinity Cache and Infinity Fabric are trademarks of Advanced Micro Devices, Inc.

## License

[MIT](LICENSE)
