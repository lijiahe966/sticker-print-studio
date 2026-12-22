import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  MM_PER_INCH,
  toInch,
  fromInch,
  inchToPx,
  effectivePpi,
  ppiLevel,
  formatInch,
  formatLength,
} from '../src/lib/units.js';

test('mm/inch conversion round-trips', () => {
  assert.equal(toInch(25.4, 'mm'), 1);
  assert.equal(toInch(1, 'in'), 1);
  assert.ok(Math.abs(fromInch(1, 'mm') - MM_PER_INCH) < 1e-9);
  assert.ok(Math.abs(fromInch(toInch(210, 'mm'), 'mm') - 210) < 1e-9);
});

test('inchToPx rounds to nearest pixel and never returns 0', () => {
  assert.equal(inchToPx(3, 300), 900);
  assert.equal(inchToPx(0.125, 300), 38); // 37.5 -> 38
  assert.equal(inchToPx(0, 300), 1);
});

test('effectivePpi uses the conservative smaller edge', () => {
  // 900x900 source over 3x3in => 300 PPI.
  assert.equal(effectivePpi(900, 900, 3, 3), 300);
  // Wide image constrained by height: smaller ratio wins.
  assert.equal(effectivePpi(3000, 900, 3, 3), 300);
  assert.equal(effectivePpi(0, 900, 3, 3), 0);
});

test('ppiLevel thresholds', () => {
  assert.equal(ppiLevel(0), 'unknown');
  assert.equal(ppiLevel(150), 'low');
  assert.equal(ppiLevel(250), 'acceptable');
  assert.equal(ppiLevel(300), 'good');
  assert.equal(ppiLevel(600), 'good');
});

test('formatInch trims trailing zeros', () => {
  assert.equal(formatInch(2), '2');
  assert.equal(formatInch(2.5), '2.5');
  assert.equal(formatInch(0.125), '0.125');
});

test('formatLength respects unit', () => {
  assert.equal(formatLength(1, 'in'), '1in');
  assert.equal(formatLength(1, 'mm'), '25.4mm');
});
