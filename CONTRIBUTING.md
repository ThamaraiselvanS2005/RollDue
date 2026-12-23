# Contributing to RollDue

Start with the [demo](https://thamaraiselvans2005.github.io/RollDue/?demo=1) and [architecture](docs/ARCHITECTURE.md). Search [existing issues](https://github.com/ThamaraiselvanS2005/RollDue/issues). Describe a real need before a large change. Small fixes can go straight to a pull request.

1. Fork and branch from main. Use Node 24 and `npm ci --ignore-scripts`. Run `npm run dev` for UI work. Stop the development server before production tests.
2. Keep matching, timing and receipt decisions in pure functions. Preserve archive compatibility, the manual path and the Marigold design. Never add telemetry or automatic photo uploads.
3. Run `npm test`, `npm run build` and the relevant [browser checks](docs/TESTING.md). Format changed files with Prettier. Test both themes, keyboard navigation, 320px and offline use. Include a failing case and the fix where possible.
4. Review the staged diff. Exclude generated test outputs, personal images, face data, names, backups and credentials. Submit one focused change with test results and known limitations. Use fictional examples only. Follow the [conduct guide](CODE_OF_CONDUCT.md).

## First contributions

- Review a short set of English demo messages for natural Tamil equivalents. Add translation tests for fallback and expansion. Keep a partial translation behind review.
- Check the [Realme guide](docs/ANDROID.md) on a different handset. Report one precise browser difference, including versions.
- Test a keyboard-only path in the [trial](docs/TRIAL.md). Report where focus was lost and how to reproduce it.
- Suggest an event template with three distinct wishes and a test that they are not duplicated by current suggestions.

Maintainers should reproduce reports with safe fixtures, prioritise data loss and privacy, review regression tests and document user-visible changes in the changelog. Keep release approval separate from merging a fix. See [Security](SECURITY.md) for private reports.
