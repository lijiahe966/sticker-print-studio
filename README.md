# Sticker Print Studio

> Free, private, in-browser batch image prep for sticker and print-on-demand sellers.
> Exact print sizes, bleed & safe guides, DPI warnings, file naming and ZIP export — with **zero uploads**.

[![CI](https://github.com/lijiahe966/sticker-print-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/lijiahe966/sticker-print-studio/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

**[▶ Open the web app](https://lijiahe966.github.io/sticker-print-studio/)** · [中文说明](./README.zh-CN.md)

![Screenshot](./docs/screenshot.png)

---

## Why this exists

Preparing dozens of sticker listings for print usually means repeating the same
manual steps in a design tool: resize to each die-cut size, add bleed, check
resolution, rename files, and export one by one. Most online "bulk resizers"
also require uploading your artwork to a server.

Sticker Print Studio does all of it locally in your browser:

- **Batch queue** — drag in many PNG / JPG / WebP files and process them with one preset.
- **Print canvas** — trim size, per-side bleed and safe margin, at 150 / 300 / 600 DPI.
- **Fit modes** — `contain` (whole artwork inside trim), `cover` (fill bleed and crop), or `stretch`.
- **Live guides** — bleed, trim and safe-area overlays while previewing; never baked into exports.
- **DPI warnings** — effective PPI is estimated from source pixels and the trim size.
- **Background handling** — keep transparency for die-cut PNGs, flatten to a color, or auto-flatten JPG.
- **Naming templates** — `{name}`, `{w}`, `{h}`, `{dpi}`, `{format}`, `{index}`, `{date}`, with automatic de-duplication.
- **One-click ZIP** — exports are packed in-browser with a small dependency-free ZIP writer.
- **Remembers your setup** — last used settings are stored in `localStorage`.

No account, no watermark, no server-side image processing.

## Quick start

### Use it online

The latest version is published via GitHub Pages:

<https://lijiahe966.github.io/sticker-print-studio/>

### Run locally

The app is a static site with **no build step and no runtime dependencies**.

```bash
# from the project folder
python3 -m http.server 8080
# then open http://localhost:8080
```

On macOS you can also double-click `start.command`.

> Opening `index.html` directly via `file://` may block ES module loading in some
> browsers; serving the folder over a tiny local HTTP server avoids that.

## How to use

1. Add images (drag & drop, browse, or click **Try a generated sample**).
2. Pick a size preset or enter a custom trim size, bleed and safe margin.
3. Choose the fit mode, background and output format.
4. Check the preview guides and the DPI banner.
5. Export the selected image, or **Export all as ZIP**.

File names follow the template, for example:

```
{name}_{w}x{h}_{dpi}dpi  →  cat_3x3_300dpi.png
```

## Size presets

Built-in presets cover common die-cut sticker footprints (1–4 in) and common
sheet sizes (US Letter, A4, A3). They are general starting points only — see
[`src/lib/presets.js`](./src/lib/presets.js) and
[Contributing](./CONTRIBUTING.md#adding-or-fixing-a-preset) to add yours.

> ⚠️ **Print disclaimer:** Presets are **not** official vendor or printer
> specifications. Always confirm trim, bleed, safe margin, color mode and
> resolution with your printer or the marketplace template before a paid run.

## Project structure

```
index.html              UI markup
src/styles.css          Styles
src/app.js              UI state, canvas rendering and export orchestration
src/lib/units.js        Unit / PPI helpers
src/lib/geometry.js     Bleed / trim / safe / fit geometry
src/lib/naming.js       Template rendering, sanitization, de-duplication
src/lib/presets.js      Size presets (community-editable)
src/lib/zip.js          Dependency-free store-mode ZIP writer + CRC-32
src/lib/download.js     Browser download helper
test/                   Node built-in test runner specs
```

Core geometry, naming and ZIP logic are pure modules covered by unit tests:

```bash
npm test
# or: node --test
```

## Roadmap

Ideas that are good first issues:

- [ ] PDF/X export with trim and crop marks
- [ ] Embed output DPI metadata (pHYs) in PNG exports
- [ ] More marketplace / print-vendor presets
- [ ] UI internationalization (中文 / Español / Deutsch)
- [ ] Folder-watching CLI for fully local automated batches
- [ ] Web Worker processing for very large batches

Have another idea? [Open an issue](https://github.com/lijiahe966/sticker-print-studio/issues).

## Contributing

Contributions are welcome — bug reports, preset corrections, features and docs.
Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

## License

[MIT](./LICENSE) © Jiahe Li
