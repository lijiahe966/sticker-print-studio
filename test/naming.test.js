import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  sanitizeBase,
  renderTemplate,
  buildFileName,
  uniqueName,
} from '../src/lib/naming.js';

test('sanitizeBase replaces illegal characters and trims', () => {
  assert.equal(sanitizeBase('my/file:name?'), 'my_file_name_');
  assert.equal(sanitizeBase('  spaced   out  '), 'spaced out');
  assert.equal(sanitizeBase('...dots...'), 'dots');
  assert.equal(sanitizeBase(''), 'sticker');
  assert.equal(sanitizeBase(null), 'sticker');
});

test('sanitizeBase avoids Windows reserved names', () => {
  assert.match(sanitizeBase('CON'), /^_CON/);
});

test('renderTemplate fills known placeholders and keeps unknown ones', () => {
  const out = renderTemplate('{name}_{dpi}dpi_{mystery}', {
    name: 'cat',
    dpi: 300,
  });
  assert.equal(out, 'cat_300dpi_{mystery}');
});

test('buildFileName appends the format and strips a trailing extension', () => {
  const ctx = { name: 'dog', w: '3', h: '3', dpi: 300 };
  assert.equal(buildFileName('{name}_{w}x{h}_{dpi}dpi', ctx, 'png'), 'dog_3x3_300dpi.png');
  // User accidentally included .jpg in template; output format wins.
  assert.equal(buildFileName('{name}.jpg', ctx, 'png'), 'dog.png');
  assert.equal(buildFileName('{name}', ctx, 'JPEG'), 'dog.jpeg');
});

test('uniqueName appends counters before extension', () => {
  const used = new Set();
  assert.equal(uniqueName('a.png', used), 'a.png');
  assert.equal(uniqueName('a.png', used), 'a-2.png');
  assert.equal(uniqueName('a.png', used), 'a-3.png');
  assert.equal(uniqueName('b', used), 'b');
  assert.equal(uniqueName('b', used), 'b-2');
});
