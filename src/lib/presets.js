// Common sticker / POD sheet sizes.
// NOTE: These are general-purpose starting points, NOT official vendor specs.
// Always confirm trim, bleed and safe margins with your printer or platform
// template before a paid print run.

/**
 * @typedef {Object} SizePreset
 * @property {string} id
 * @property {'sticker'|'sheet'|'custom'} category
 * @property {string} label
 * @property {number} width
 * @property {number} height
 * @property {'in'|'mm'} unit
 * @property {number} bleed   Bleed per side, in `unit`.
 * @property {number} safe    Safe margin inside trim, in `unit`.
 */

/** @type {SizePreset[]} */
export const PRESETS = [
  // Die-cut / kiss-cut sticker singles (common square/circle footprint).
  { id: 'sticker-1', category: 'sticker', label: '1 × 1 in', width: 1, height: 1, unit: 'in', bleed: 0.125, safe: 0.0625 },
  { id: 'sticker-15', category: 'sticker', label: '1.5 × 1.5 in', width: 1.5, height: 1.5, unit: 'in', bleed: 0.125, safe: 0.125 },
  { id: 'sticker-2', category: 'sticker', label: '2 × 2 in', width: 2, height: 2, unit: 'in', bleed: 0.125, safe: 0.125 },
  { id: 'sticker-25', category: 'sticker', label: '2.5 × 2.5 in', width: 2.5, height: 2.5, unit: 'in', bleed: 0.125, safe: 0.125 },
  { id: 'sticker-3', category: 'sticker', label: '3 × 3 in', width: 3, height: 3, unit: 'in', bleed: 0.125, safe: 0.125 },
  { id: 'sticker-4', category: 'sticker', label: '4 × 4 in', width: 4, height: 4, unit: 'in', bleed: 0.125, safe: 0.125 },
  // Common sticker sheets.
  { id: 'sheet-letter', category: 'sheet', label: 'US Letter 8.5 × 11 in', width: 8.5, height: 11, unit: 'in', bleed: 0.125, safe: 0.25 },
  { id: 'sheet-a4', category: 'sheet', label: 'A4 210 × 297 mm', width: 210, height: 297, unit: 'mm', bleed: 3, safe: 5 },
  { id: 'sheet-a3', category: 'sheet', label: 'A3 297 × 420 mm', width: 297, height: 420, unit: 'mm', bleed: 3, safe: 5 },
];

export const DEFAULT_PRESET_ID = 'sticker-3';

/**
 * @param {string} id
 * @returns {SizePreset | undefined}
 */
export function getPreset(id) {
  return PRESETS.find((p) => p.id === id);
}
