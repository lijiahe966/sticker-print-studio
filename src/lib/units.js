// Unit conversion and resolution helpers.
// All internal geometry is computed in inches; pixels are derived via DPI.

export const MM_PER_INCH = 25.4;

/**
 * Convert a length to inches.
 * @param {number} value
 * @param {'in'|'mm'} unit
 * @returns {number}
 */
export function toInch(value, unit) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (unit === 'mm') return n / MM_PER_INCH;
  return n; // inches
}

/**
 * Convert inches to the requested display unit.
 * @param {number} inch
 * @param {'in'|'mm'} unit
 */
export function fromInch(inch, unit) {
  return unit === 'mm' ? inch * MM_PER_INCH : inch;
}

/**
 * Inch length -> output pixels at a given DPI, rounded to the nearest pixel.
 * @param {number} inch
 * @param {number} dpi
 */
export function inchToPx(inch, dpi) {
  return Math.max(1, Math.round(inch * dpi));
}

/**
 * Effective resolution (PPI) of a source image against a trim size.
 * Uses the smaller source edge divided by the smaller trim dimension ratio,
 * which is a conservative estimate of print sharpness.
 *
 * @param {number} sourceWidthPx
 * @param {number} sourceHeightPx
 * @param {number} trimWIn
 * @param {number} trimHIn
 * @returns {number}
 */
export function effectivePpi(sourceWidthPx, sourceHeightPx, trimWIn, trimHIn) {
  if (
    !Number.isFinite(sourceWidthPx) ||
    !Number.isFinite(sourceHeightPx) ||
    trimWIn <= 0 ||
    trimHIn <= 0
  ) {
    return 0;
  }
  return Math.min(sourceWidthPx / trimWIn, sourceHeightPx / trimHIn);
}

/**
 * Classify an effective PPI value for user-facing warnings.
 * @param {number} ppi
 * @returns {'unknown'|'low'|'acceptable'|'good'}
 */
export function ppiLevel(ppi) {
  if (!ppi || ppi <= 0) return 'unknown';
  if (ppi < 200) return 'low';
  if (ppi < 300) return 'acceptable';
  return 'good';
}

/**
 * Format an inch value for file names / labels, trimming trailing zeros.
 * 2.0 -> "2", 2.5 -> "2.5", 0.125 -> "0.125".
 * @param {number} inch
 * @param {number} [maxDecimals]
 */
export function formatInch(inch, maxDecimals = 3) {
  if (!Number.isFinite(inch)) return '0';
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(inch * factor) / factor;
  return String(rounded);
}

/**
 * Format a length in the requested unit for display.
 * @param {number} inch
 * @param {'in'|'mm'} unit
 */
export function formatLength(inch, unit) {
  if (unit === 'mm') {
    const mm = fromInch(inch, 'mm');
    return `${Math.round(mm * 10) / 10}mm`;
  }
  return `${formatInch(inch)}in`;
}
