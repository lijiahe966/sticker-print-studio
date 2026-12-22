// Minimal ZIP writer using "store" compression (method 0).
//
// Output PNG/JPG/WebP files are already compressed, so deflate would waste
// CPU for almost no size gain. Keeping store mode makes this module tiny,
// dependency-free and auditable, and it runs identically in the browser and
// in Node (useful for tests).
//
// Spec: PKWARE APPNOTE 6.3.x, little-endian fields, UTF-8 name flag (bit 11).

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

/**
 * CRC-32 (ISO-HDLC / zlib polynomial) of a byte array.
 * Known vector: crc32("123456789") === 0xCBF43926.
 * @param {Uint8Array} bytes
 * @returns {number} unsigned 32-bit
 */
export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concat(chunks) {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

function setU16(view, offset, value) {
  view.setUint16(offset, value, true);
}

function setU32(view, offset, value) {
  view.setUint32(offset, value >>> 0, true);
}

// Fixed legal DOS timestamp: 1980-01-01 00:00:00 (avoids day/month = 0).
const DOS_TIME = 0x0000;
const DOS_DATE = 0x0021;

/**
 * Build a ZIP archive from in-memory files.
 *
 * @param {Array<{name: string, data: Uint8Array}>} files
 *        File names should already be unique and use "/" separators.
 * @returns {Uint8Array} complete ZIP bytes
 */
export function createZip(files) {
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('createZip requires at least one file');
  }
  if (files.length > 0xffff) {
    throw new Error('ZIP supports at most 65535 entries in this writer');
  }

  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data =
      file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
    const crc = crc32(data);
    const size = data.length;

    // ---- Local file header (30 bytes + name) ----
    const local = new ArrayBuffer(30);
    const lv = new DataView(local);
    setU32(lv, 0, 0x04034b50); // local file header signature
    setU16(lv, 4, 20); // version needed to extract: 2.0
    setU16(lv, 6, 0x0800); // bit 11: UTF-8 file names
    setU16(lv, 8, 0); // compression method: store
    setU16(lv, 10, DOS_TIME);
    setU16(lv, 12, DOS_DATE);
    setU32(lv, 14, crc);
    setU32(lv, 18, size); // compressed size
    setU32(lv, 22, size); // uncompressed size
    setU16(lv, 26, nameBytes.length);
    setU16(lv, 28, 0); // extra field length

    const localRecord = concat([
      new Uint8Array(local),
      nameBytes,
      data,
    ]);
    localParts.push(localRecord);

    // ---- Central directory header (46 bytes + name) ----
    const central = new ArrayBuffer(46);
    const cv = new DataView(central);
    setU32(cv, 0, 0x02014b50); // central file header signature
    setU16(cv, 4, 20); // version made by
    setU16(cv, 6, 20); // version needed
    setU16(cv, 8, 0x0800);
    setU16(cv, 10, 0);
    setU16(cv, 12, DOS_TIME);
    setU16(cv, 14, DOS_DATE);
    setU32(cv, 16, crc);
    setU32(cv, 20, size);
    setU32(cv, 24, size);
    setU16(cv, 28, nameBytes.length);
    setU16(cv, 30, 0); // extra
    setU16(cv, 32, 0); // file comment length
    setU16(cv, 34, 0); // disk number start
    setU16(cv, 36, 0); // internal file attributes
    setU32(cv, 38, 0); // external file attributes
    setU32(cv, 42, offset); // relative offset of local header

    centralParts.push(concat([new Uint8Array(central), nameBytes]));

    offset += localRecord.length;
  }

  const centralDirectory = concat(centralParts);
  const centralSize = centralDirectory.length;
  const centralOffset = offset;

  // ---- End of central directory record (22 bytes) ----
  const eocd = new ArrayBuffer(22);
  const ev = new DataView(eocd);
  setU32(ev, 0, 0x06054b50); // EOCD signature
  setU16(ev, 4, 0); // disk number
  setU16(ev, 6, 0); // disk with central directory
  setU16(ev, 8, files.length); // entries on this disk
  setU16(ev, 10, files.length); // total entries
  setU32(ev, 12, centralSize);
  setU32(ev, 16, centralOffset);
  setU16(ev, 20, 0); // comment length

  return concat([
    ...localParts,
    centralDirectory,
    new Uint8Array(eocd),
  ]);
}
