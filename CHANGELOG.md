# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-22

### Added

- Drag-and-drop / file-picker image queue with per-file resolution and PPI badges.
- Print canvas with configurable trim size, bleed, safe margin and DPI.
- `contain`, `cover` and `stretch` fit modes.
- Preview-only bleed / trim / safe guide overlays.
- Effective-PPI estimation with low-resolution warnings.
- Transparent / solid background handling and JPEG flattening.
- PNG / JPG / WebP export with quality control.
- File naming templates with tokens and automatic de-duplication.
- Dependency-free in-browser ZIP export for the whole queue.
- Built-in sticker and sheet size presets.
- Settings persistence via `localStorage`.
- Generated sample artwork for trying the tool without a file.
- Unit tests for geometry, units, naming and ZIP encoding (`node --test`).
- GitHub Actions CI and GitHub Pages deployment workflow.
