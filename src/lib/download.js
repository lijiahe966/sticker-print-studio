// Browser download helpers. Only touch the DOM when actually called, so the
// module can be imported in Node tests without a document.

/**
 * Trigger a browser download for in-memory bytes.
 * @param {Uint8Array|Blob} bytes
 * @param {string} filename
 * @param {string} [mime]
 */
export function downloadBytes(bytes, filename, mime = 'application/octet-stream') {
  const blob =
    bytes instanceof Blob ? bytes : new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke on the next tick so the download has started.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
