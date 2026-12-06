# Architecture template

Copy this folder to `src/data/architectures/<family>/` (e.g. `ampere/`) and fill it in.

1. `architecture.ts`: family facts (per-clock rates, innovations) with sources.
2. `die-<chip>.ts`: the full physical topology of the chip and the node templates it ships in.
3. `variants/<product>.ts`: one file per SKU: which units are enabled + NVIDIA's printed totals.
4. `units/*.mdx`: text for any unit kind that has no text yet (reuse Hopper's otherwise).
5. Register the variant(s) in `src/data/registry.ts`, then run `pnpm validate:data && pnpm test`.

Rules: cite every number (`sources.ts`), never invent one (use `value: null` + `provenance: "unpublished"`),
store SI base units, and keep per-unit numbers derived (the explorer divides the datasheet totals).

These files are **not** registered and are not type-checked into the app; they are a starting point only.
