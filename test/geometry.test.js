import { test } from 'node:test';
import assert from 'node:assert/strict';

import { computeLayout } from '../src/lib/geometry.js';

const base = {
  trimW: 3,
  trimH: 3,
  bleed: 0.125,
  safe: 0.125,
  dpi: 300,
};

test('canvas includes bleed on all sides', () => {
  const l = computeLayout(base);
  // (3 + 2*0.125) * 300 = 975
  assert.equal(l.canvas.w, 975);
  assert.equal(l.canvas.h, 975);
  assert.equal(l.trimRect.x, 37.5);
  assert.equal(l.trimRect.y, 37.5);
  assert.equal(l.trimRect.w, 900);
});

test('safe rect is inset inside trim', () => {
  const l = computeLayout(base);
  // bleed 37.5 + safe 37.5 = 75; width = 900 - 75 = 825
  assert.equal(l.safeRect.x, 75);
  assert.equal(l.safeRect.w, 825);
});

test('safe margin is clamped when larger than half the trim', () => {
  const l = computeLayout({ ...base, safe: 10 });
  assert.ok(l.safeIn <= 1.5);
  assert.equal(l.safeRect.w, 0);
});

test('contain fits whole image inside trim and centers it', () => {
  const l = computeLayout({
    ...base,
    sourceWidth: 1000,
    sourceHeight: 500,
    fit: 'contain',
  });
  // scale = min(900/1000, 900/500) = 0.9 -> 900x450
  assert.equal(l.imageRect.w, 900);
  assert.equal(l.imageRect.h, 450);
  assert.equal(l.imageRect.x, 37.5); // trim x
  // vertically centered in 900px trim: 37.5 + (900-450)/2 = 262.5
  assert.equal(l.imageRect.y, 262.5);
});

test('cover fills the bleed canvas and may overflow', () => {
  const l = computeLayout({
    ...base,
    sourceWidth: 1000,
    sourceHeight: 1000,
    fit: 'cover',
  });
  // target is the 975x975 bleed rect, scale 0.975 -> exactly fills.
  assert.equal(l.imageRect.w, 975);
  assert.equal(l.imageRect.h, 975);
  assert.equal(l.imageRect.x, 0);
  assert.equal(l.imageRect.y, 0);
});

test('stretch fills the trim exactly regardless of ratio', () => {
  const l = computeLayout({
    ...base,
    sourceWidth: 1000,
    sourceHeight: 500,
    fit: 'stretch',
  });
  assert.equal(l.imageRect.x, 37.5);
  assert.equal(l.imageRect.y, 37.5);
  assert.equal(l.imageRect.w, 900);
  assert.equal(l.imageRect.h, 900);
});

test('missing source dimensions yield no image rect but still canvas', () => {
  const l = computeLayout(base);
  assert.equal(l.imageRect, null);
  assert.equal(l.canvas.w, 975);
});

test('effective PPI is reported for the trim size', () => {
  const l = computeLayout({ ...base, sourceWidth: 600, sourceHeight: 600 });
  assert.equal(l.effectivePpi, 200);
  assert.equal(l.ppiLevel, 'acceptable');
});
