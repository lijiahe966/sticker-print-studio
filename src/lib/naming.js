// Output file naming: template rendering, sanitization and de-duplication.

const ILLEGAL_CHARS = /[\\/:*?"<>|\x00-\x1f]/g;
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
const TRAILING_EXT = /\.[a-z0-9]{2,5}$/i;

/**
 * Sanitize a file stem for cross-platform use (macOS / Windows / Linux).
 * @param {string} name
 * @returns {string}
 */
export function sanitizeBase(name) {
  let s = String(name ?? '')
    .replace(ILLEGAL_CHARS, '_')
    .replace(/\s+/g, ' ')
    .trim();

  // Windows disallows leading/trailing dots or spaces.
  s = s.replace(/^[.\s]+|[.\s]+$/g, '');

  if (!s) s = 'sticker';
  if (WINDOWS_RESERVED.test(s)) s = `_${s}`;
  if (s.length > 120) s = s.slice(0, 120).trim().replace(/[.\s]+$/, '');
  return s || 'sticker';
}

/**
 * Render a naming template such as "{name}_{w}x{h}_{dpi}dpi".
 * Unknown placeholders are left intact so users notice typos.
 * @param {string} template
 * @param {Record<string, string|number>} ctx
 * @returns {string}
 */
export function renderTemplate(template, ctx) {
  return String(template || '{name}').replace(/\{(\w+)\}/g, (match, key) => {
    if (Object.prototype.hasOwnProperty.call(ctx, key) && ctx[key] != null) {
      return String(ctx[key]);
    }
    return match;
  });
}

/**
 * Build a final file name with extension from a template.
 * A trailing image extension in the template is stripped to avoid doubles.
 *
 * @param {string} template
 * @param {Record<string, string|number>} ctx
 * @param {string} format e.g. "png" | "jpg" | "webp"
 * @returns {string}
 */
export function buildFileName(template, ctx, format) {
  let base = renderTemplate(template, ctx);
  base = base.replace(TRAILING_EXT, '');
  base = sanitizeBase(base);
  const ext = String(format || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${base}.${ext || 'png'}`;
}

/**
 * Return a unique file name within `used`. If `name` already exists,
 * append -2, -3, ... before the extension. The chosen name is added to the set.
 *
 * @param {string} name
 * @param {Set<string>} used
 * @returns {string}
 */
export function uniqueName(name, used) {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }

  const dot = name.lastIndexOf('.');
  const hasExt = dot > 0 && dot > name.lastIndexOf('/');
  const stem = hasExt ? name.slice(0, dot) : name;
  const ext = hasExt ? name.slice(dot) : '';

  let i = 2;
  let candidate = `${stem}-${i}${ext}`;
  while (used.has(candidate)) {
    i += 1;
    candidate = `${stem}-${i}${ext}`;
  }
  used.add(candidate);
  return candidate;
}
