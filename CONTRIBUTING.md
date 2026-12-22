# Contributing to Sticker Print Studio

Thanks for your interest! This project is intentionally small and dependency-free.
Bug reports, printer preset corrections, documentation and code improvements are all welcome.

## Development setup

You only need Node.js 18+ (for the test runner) and a browser.

```bash
# Run the local static server
python3 -m http.server 8080
# open http://localhost:8080

# Run unit tests
npm test
```

There is no bundler, framework or install step. The app uses native ES modules,
HTML and CSS. Please keep it that way unless a dependency clearly earns its cost.

## Project layout

- `src/lib/` contains pure, DOM-free logic (geometry, naming, units, presets, ZIP).
  These modules are unit-tested and must stay importable from Node.
- `src/app.js` owns DOM state, canvas rendering and export orchestration.
- `test/` contains `node:test` specs.

## Before opening a PR

1. Add or update tests for any logic change under `src/lib/`.
2. Run `npm test` and make sure everything passes.
3. Manually verify the UI flow you touched (add image → change settings → export).
4. Keep PRs focused; describe what changed and why.

## Adding or fixing a preset

Size presets live in [`src/lib/presets.js`](./src/lib/presets.js). Each preset has:

```js
{
  id: 'sticker-3',          // unique, kebab-case
  category: 'sticker',      // 'sticker' | 'sheet'
  label: '3 × 3 in',
  width: 3, height: 3,      // in `unit`
  unit: 'in',               // 'in' or 'mm'
  bleed: 0.125,             // per side, in `unit`
  safe: 0.125,              // inside the trim, in `unit`
}
```

If a preset comes from a specific printer or marketplace template, please link
the source in your PR description so it can be verified. Do not claim a preset is
official unless the source confirms it.

## Reporting bugs

Please use the bug report template and include:

- browser + OS version,
- the input image format/size (or a reproducible generated sample),
- the settings used,
- expected vs actual output.

Do not upload private artwork to a public issue — reproduce with a generated or
synthetic image where possible.

## Code of conduct

Be respectful and constructive. By participating you agree to collaborate in good faith.
