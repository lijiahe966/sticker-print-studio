// Print-canvas geometry: bleed, trim, safe area and image fitting.
// All inputs are in inches except source pixel dimensions and DPI.

import { effectivePpi, ppiLevel } from './units.js';

/**
 * @typedef {'contain'|'cover'|'stretch'} FitMode
 *
 * @typedef {Object} LayoutInput
 * @property {number} trimW   Finished (trim) width in inches.
 * @property {number} trimH   Finished (trim) height in inches.
 * @property {number} [bleed] Bleed on every side in inches. Default 0.125.
 * @property {number} [safe]  Safe margin inside the trim in inches. Default 0.125.
 * @property {number} [dpi]   Output resolution. Default 300.
 * @property {number} [sourceWidth]  Source image width in pixels.
 * @property {number} [sourceHeight] Source image height in pixels.
 * @property {FitMode} [fit]  How the image fills its target area.
 */

/**
 * Compute all pixel rectangles needed to render one output file.
 *
 * Coordinate system: origin (0,0) is the top-left of the bleed canvas.
 * The trim rectangle is inset by `bleed` on every side.
 *
 * Image placement rules (deliberately simple and predictable):
 * - `cover`:   image fills the whole bleed canvas, cropping overflow.
 *              Use for full-bleed background artwork.
 * - `contain`: image is scaled to fit entirely inside the trim rect,
 *              centered; bleed area only receives the background fill.
 *              Use for die-cut stickers with transparent backgrounds.
 * - `stretch`: image is stretched to exactly fill the trim rect.
 *
 * @param {LayoutInput} input
 */
export function computeLayout(input) {
  const {
    trimW,
    trimH,
    bleed = 0.125,
    safe = 0.125,
    dpi = 300,
    sourceWidth = 0,
    sourceHeight = 0,
    fit = 'contain',
  } = input;

  const tw = Math.max(0.01, Number(trimW) || 0);
  const th = Math.max(0.01, Number(trimH) || 0);
  const bl = Math.max(0, Number(bleed) || 0);
  // Safe margin can never exceed half of either trim dimension.
  const sf = Math.max(0, Math.min(Number(safe) || 0, tw / 2, th / 2));
  const resolution = Math.max(72, Number(dpi) || 300);

  const totalW = tw + bl * 2;
  const totalH = th + bl * 2;

  const canvas = {
    w: Math.max(1, Math.round(totalW * resolution)),
    h: Math.max(1, Math.round(totalH * resolution)),
  };

  // Floating-point inch*DPI coordinates are intentional: common bleed values
  // (e.g. 0.125in @ 300dpi = 37.5px) land on half pixels. The canvas itself is
  // integer-sized and the background fill covers edge gaps.
  const bleedRect = { x: 0, y: 0, w: totalW * resolution, h: totalH * resolution };
  const trimRect = {
    x: bl * resolution,
    y: bl * resolution,
    w: tw * resolution,
    h: th * resolution,
  };
  const safeRect = {
    x: (bl + sf) * resolution,
    y: (bl + sf) * resolution,
    w: Math.max(0, (tw - sf * 2) * resolution),
    h: Math.max(0, (th - sf * 2) * resolution),
  };

  let imageRect = null;
  if (sourceWidth > 0 && sourceHeight > 0) {
    let target;
    if (fit === 'cover') {
      target = bleedRect; // full-bleed artwork
    } else {
      // contain and stretch both target the finished trim area.
      target = trimRect;
    }

    if (fit === 'stretch') {
      imageRect = { x: target.x, y: target.y, w: target.w, h: target.h };
    } else {
      const scale =
        fit === 'cover'
          ? Math.max(target.w / sourceWidth, target.h / sourceHeight)
          : Math.min(target.w / sourceWidth, target.h / sourceHeight);
      const dw = sourceWidth * scale;
      const dh = sourceHeight * scale;
      imageRect = {
        x: target.x + (target.w - dw) / 2,
        y: target.y + (target.h - dh) / 2,
        w: dw,
        h: dh,
      };
    }
  }

  const ppi = effectivePpi(sourceWidth, sourceHeight, tw, th);

  return {
    dpi: resolution,
    bleedIn: bl,
    safeIn: sf,
    canvas,
    bleedRect,
    trimRect,
    safeRect,
    imageRect,
    effectivePpi: ppi,
    ppiLevel: ppiLevel(ppi),
  };
}

/**
 * Draw a rectangle outline (used for on-screen guides only).
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x:number,y:number,w:number,h:number}} r
 * @param {string} color
 * @param {number} [lineWidth]
 * @param {number[]} [dash]
 */
export function strokeRect(ctx, r, color, lineWidth = 1, dash = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash(dash);
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.restore();
}
