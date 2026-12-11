# Contributing to GPU Atlas

Thanks for helping. The most valuable contributions are **new architectures** and **data corrections**. Both are mostly data and text, not code.

## Setup

Requires Node 24+ and pnpm.

```bash
pnpm i
pnpm dev                      # http://localhost:3000
pnpm exec playwright install chromium   # once, for pnpm e2e
```

## Project structure

```
src/
  app/                 routes (App Router). The explorer lives in app/(explorer)/[variant]/[[...path]]
  components/
    explorer/          canvas, camera, unit rendering, breadcrumb, minimap, legend
    panel/             detail panel, mobile sheet, metrics, provenance badges
    controls/          variant / precision / sparsity / theme / command palette
  config/
    site.ts            product name and links (the ONLY place the name lives)
    motion.ts          every duration, easing and spring (the ONLY place)
  data/
    schema.ts          zod schemas + types (validation runs in tests and CI)
    define.ts          zod-free constructors used by data files
    registry.ts        the ONLY place architectures and variants are registered
    sources.ts         shared citations
    architectures/
      _template/       copy this to add an architecture
      hopper/          architecture.ts, die-gh100.ts, variants/, units/*.mdx, glossary/*.mdx
      ampere/          architecture.ts, die-ga100.ts, variants/, units/*.mdx, glossary/*.mdx
      cdna3/           AMD MI300X: architecture.ts, die-mi300x.ts, variants/, units/*.mdx, glossary/*.mdx
  lib/                 pure logic: build-tree, layout, metrics, format, paths, unit-style
  styles/
    theme.css          the ONLY file with color values
e2e/                   Playwright specs
scripts/               check-colors, validate-data
```

## Adding an architecture (step by step)

1. **Copy the template.** `cp -r src/data/architectures/_template src/data/architectures/<family>` (e.g. `ampere`), then rename the `.ts.txt` files to `.ts`.
2. **`architecture.ts`:** family-level facts: per-clock throughput per SM (or CU), innovations and sources. Use `defineArchitecture(...)`. For a non-NVIDIA vendor, set `terms` so the explorer speaks its vocabulary (see `cdna3/architecture.ts`: CU, Matrix Core, stream processors).
3. **`die-<chip>.ts`:** the **full physical topology** of the chip (every GPC/TPC/SM slot, memory sites, controllers, cache partitions) plus the node templates it ships in. Use `defineDie(...)`. Layouts are data: `grid`, weighted `rows`, or hand-tuned `absolute` boxes.
4. **`variants/<product>.ts`:** one file per SKU. List which units are enabled, then add the vendor's printed **per-GPU totals** (FLOPS per precision, memory, bandwidth, clocks, TDP, interconnect). Use `defineVariant(...)`. Tensor Core precisions use `peak.<p>.sparse` from the datasheet; dense values are derived automatically.
5. **Unit text.** Add `units/<kind>.mdx` (exports `summary`, `sources`; the body is "Why it matters") for any unit kind that isn't covered yet, and register it in `units/index.ts`. Optionally add glossary terms in `glossary/`.
6. **Register.** Add the architecture, die and variants to `src/data/registry.ts`, with `status: "draft"` until it is reviewed.
7. **Validate.** Run `pnpm validate:data && pnpm test`. The tests check, among other things:
   - unique ids, and every enabled SM path exists in the die
   - the per-SM numbers summed over enabled SMs equal the datasheet total
   - every `derived` metric has a formula, and every `datasheet`/`whitepaper` metric has a source

**No component changes are needed.** If you find yourself writing `if (variant === "…")` in a component, move that difference into data instead.

**The one exception: a new unit kind** (e.g. a new kind of on-die accelerator). That touches code:
1. Add the kind to `UnitKind` in `src/data/schema.ts` and give it a name in `KIND_NAMES` (`src/lib/describe.ts`).
2. Map it to fill/stroke tokens in `src/lib/unit-style.ts` (only `var(--…)` strings).
3. If it is a compute block or a container of compute blocks (like an SM/CU or a GPC/XCD), add it to `src/lib/roles.ts` so per-unit numbers divide correctly.
4. If no existing token fits, add one to `src/styles/theme.css` (derived from `--hue-accent` / `--hue-data` with `color-mix`).

## Data rules

- **Cite everything.** Every `datasheet`, `whitepaper` or `measured` number references a source in `src/data/sources.ts` (add a locator such as "Table 3" when you can).
- **Never invent a number.** If NVIDIA (or the vendor) hasn't published it, store `value: null` with `provenance: "unpublished"`. The UI shows "Not published by <vendor>" (e.g. "Not published by NVIDIA").
- **Use the right provenance:**

  | Provenance | Use for |
  |---|---|
  | `datasheet` | Datasheet or official product page |
  | `whitepaper` | Architecture whitepaper or the vendor's technical blog |
  | `derived` | Computed from cited numbers. `formula` is required, e.g. `"989.4 TFLOPS ÷ 132 SMs"` |
  | `measured` | Reproducible microbenchmarks (cite the paper) |
  | `unpublished` | Not published. `value: null` |

- **SI base units** in data (FLOP/s, B/s, bytes, Hz, W). Formatting happens in `lib/format.ts`.
- **Per-unit numbers are derived** from the variant's totals by `lib/metrics.ts`. Don't hard-code per-SM peaks.
- Use the final datasheet numbers, not preliminary launch figures, and note revisions in the variant's `notes`.

## Design rules

- **Colors live only in `src/styles/theme.css`.** No hex/rgb/hsl/oklch anywhere else: not in components, SVG, TS or Tailwind arbitrary values. `pnpm check:colors` enforces this.
- **Motion values live only in `src/config/motion.ts`.** No inline durations or easings.
- **Hardware data lives only in `src/data/`.** Components never hard-code counts or specs.
- **Square corners:** `--radius-*` tokens (0–2 px). No `rounded-lg`/`rounded-xl` or pills.
- **Both themes, both form factors.** Check dark and light, desktop and mobile.
- **Accessibility:** everything works with the keyboard, focus is visible, `prefers-reduced-motion` is respected and contrast meets WCAG AA (`src/styles/__tests__/contrast.test.ts`).
- TypeScript strict. No `any`, no `@ts-ignore`.

## Running the checks

```bash
pnpm lint && pnpm typecheck && pnpm check:colors && pnpm validate:data && pnpm test && pnpm build
pnpm e2e        # after pnpm build; starts the production server itself
```

CI runs all of these on every pull request.

## Commits and pull requests

- [Conventional commits](https://www.conventionalcommits.org/): `feat: …`, `fix: …`, `data: …` (number changes), `docs: …`, `chore: …`.
- One topic per PR. For data changes, link the source in the PR description.
- Fill in the PR checklist, and attach screenshots in both themes for UI changes.
- Explain non-obvious decisions in the PR description.

## Reporting a wrong number

Open a [data correction issue](https://github.com/salisai/gpuarch/issues/new?template=data-correction.yml) with the unit, the value you see, the correct value, and a source.
