import { test } from 'node:test';
import assert from 'node:assert/strict';

import { crc32, createZip } from '../src/lib/zip.js';

const encoder = new TextEncoder();

test('CRC32 matches the standard check vector', () => {
  // crc32 of ASCII "123456789"
  assert.equal(crc32(encoder.encode('123456789')), 0xcbf43926);
});

test('createZip writes EOCD with correct entry count and offsets', () => {
  const files = [
    { name: 'a.txt', data: encoder.encode('hello') },
    { name: 'b.txt', data: encoder.encode('world!') },
  ];
  const zip = createZip(files);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

  // First local file header signature.
  assert.equal(view.getUint32(0, true), 0x04034b50);

  // Find EOCD by scanning backwards for its signature.
  let eocdOffset = -1;
  for (let i = zip.length - 22; i >= 0; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  assert.ok(eocdOffset >= 0, 'EOCD record present');
  assert.equal(view.getUint16(eocdOffset + 10, true), 2); // total entries
  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  assert.equal(cdOffset + cdSize, eocdOffset);
});

test('stored file bytes are recoverable at the local header data offset', () => {
  const content = encoder.encode('print-ready-bytes');
  const zip = createZip([{ name: 'x.bin', data: content }]);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

  const nameLen = view.getUint16(26, true);
  const dataOffset = 30 + nameLen;
  const stored = zip.slice(dataOffset, dataOffset + content.length);
  assert.deepEqual(stored, content);

  const crc = view.getUint32(14, true);
  assert.equal(crc, crc32(content));
});

test('createZip rejects empty input', () => {
  assert.throws(() => createZip([]));
});
