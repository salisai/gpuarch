## What does this change?

<!-- One or two sentences. Link the issue: Closes #… -->

## Type

- [ ] Data (new architecture/variant, correction)
- [ ] Feature / UI
- [ ] Fix
- [ ] Docs / chore

## Checklist

- [ ] `pnpm lint && pnpm typecheck && pnpm check:colors && pnpm test && pnpm build` pass
- [ ] Every new number has a source (or is `null` with `provenance: "unpublished"`)
- [ ] No color literals outside `src/styles/theme.css`, no motion literals outside `src/config/motion.ts`
- [ ] Checked in dark **and** light theme, desktop **and** mobile
- [ ] Keyboard and reduced-motion behavior still work

## Screenshots

<!-- Before / after, both themes if UI changed. -->
