// Sticker Print Studio — browser UI and export orchestration.
// All image processing happens locally via Canvas; nothing is uploaded.

import {
  toInch,
  fromInch,
  formatInch,
  effectivePpi,
  ppiLevel,
} from './lib/units.js';
import { computeLayout, strokeRect } from './lib/geometry.js';
import {
  buildFileName,
  uniqueName,
} from './lib/naming.js';
import { PRESETS, DEFAULT_PRESET_ID, getPreset } from './lib/presets.js';
import { createZip } from './lib/zip.js';
import { downloadBytes } from './lib/download.js';

const STORAGE_KEY = 'sps-settings-v1';

/** @type {import('./lib/geometry.js').FitMode} */
const DEFAULTS = {
  presetId: DEFAULT_PRESET_ID,
  unit: 'in',
  trimWIn: 3,
  trimHIn: 3,
  bleedIn: 0.125,
  safeIn: 0.125,
  dpi: 300,
  fit: 'contain',
  bgMode: 'transparent',
  bgColor: '#ffffff',
  format: 'png',
  quality: 0.92,
  template: '{name}_{w}x{h}_{dpi}dpi',
  guides: true,
};

const state = {
  settings: loadSettings(),
  /** @type {Array<{id:string,file:File,name:string,url:string,img:HTMLImageElement,width:number,height:number,ready:boolean}>} */
  items: [],
  selectedId: null,
  busy: false,
  idSeq: 1,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    /* ignore corrupted storage */
  }
  return { ...DEFAULTS };
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.settings));
  } catch {
    /* storage may be unavailable; settings simply won't persist */
  }
}

const $ = (id) => document.getElementById(id);

const els = {};

function toast(message, isError = false) {
  const t = $('toast');
  t.textContent = message;
  t.className = isError ? 'toast error' : 'toast';
  t.hidden = false;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    t.hidden = true;
  }, 3200);
}

function tick() {
  return new Promise((r) => setTimeout(r, 0));
}

function dateStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

function displayLength(inch) {
  if (state.settings.unit === 'mm') {
    return String(Math.round(fromInch(inch, 'mm') * 10) / 10);
  }
  return formatInch(inch);
}

function outputExtension(format) {
  return format === 'jpeg' ? 'jpg' : format;
}

function outputMime(format) {
  if (format === 'jpeg') return 'image/jpeg';
  if (format === 'webp') return 'image/webp';
  return 'image/png';
}

/** Background actually used for rendering/export (JPEG has no alpha). */
function resolveBackground() {
  const s = state.settings;
  if (s.format === 'jpeg') {
    return s.bgMode === 'color' ? s.bgColor : '#ffffff';
  }
  if (s.bgMode === 'color') return s.bgColor;
  return null;
}

// ---------------------------------------------------------------------------
// Presets / form binding
// ---------------------------------------------------------------------------

function fillPresetOptions() {
  const sel = $('presetSelect');
  const groups = [
    { key: 'sticker', label: 'Sticker sizes' },
    { key: 'sheet', label: 'Sheets' },
  ];
  let html = '';
  for (const g of groups) {
    html += `<optgroup label="${g.label}">`;
    for (const p of PRESETS.filter((x) => x.category === g.key)) {
      html += `<option value="${p.id}">${p.label}</option>`;
    }
    html += '</optgroup>';
  }
  html += '<option value="custom">Custom size</option>';
  sel.innerHTML = html;
}

function applyPreset(id) {
  const p = getPreset(id);
  if (!p) return;
  const toIn = (v) => (p.unit === 'mm' ? toInch(v, 'mm') : v);
  const s = state.settings;
  s.presetId = p.id;
  s.unit = p.unit;
  s.trimWIn = toIn(p.width);
  s.trimHIn = toIn(p.height);
  s.bleedIn = toIn(p.bleed);
  s.safeIn = toIn(p.safe);
}

function syncForm() {
  const s = state.settings;
  $('presetSelect').value = s.presetId;
  $('unitSelect').value = s.unit;
  $('dpiInput').value = String(s.dpi);
  $('trimW').value = displayLength(s.trimWIn);
  $('trimH').value = displayLength(s.trimHIn);
  $('bleedInput').value = displayLength(s.bleedIn);
  $('safeInput').value = displayLength(s.safeIn);
  $('fitSelect').value = s.fit;
  $('bgMode').value = s.bgMode;
  $('bgColor').value = s.bgColor;
  $('bgColor').disabled = s.bgMode !== 'color';
  $('formatSelect').value = s.format;
  $('qualityInput').value = String(s.quality);
  $('qualityValue').textContent = `${Math.round(s.quality * 100)}%`;
  $('qualityField').style.display =
    s.format === 'png' ? 'none' : '';
  $('nameTemplate').value = s.template;
  $('guidesToggle').checked = s.guides;
}

function onSettingsInput(e) {
  const el = e.target;
  const s = state.settings;

  if (el.id === 'unitSelect') {
    s.unit = el.value;
    saveSettings();
    syncForm();
    renderQueue();
    renderPreview();
    return;
  }

  if (el.id === 'presetSelect') {
    if (el.value !== 'custom') {
      applyPreset(el.value);
      saveSettings();
      syncForm();
      renderQueue();
      renderPreview();
    } else {
      s.presetId = 'custom';
      saveSettings();
    }
    return;
  }

  if (el.dataset.inchKey) {
    const key = el.dataset.inchKey;
    const inch = toInch(parseFloat(el.value), s.unit);
    if (Number.isFinite(inch) && inch >= 0) {
      s[key] = key === 'trimWIn' || key === 'trimHIn' ? Math.max(0.1, inch) : inch;
      s.presetId = 'custom';
      $('presetSelect').value = 'custom';
    }
    saveSettings();
    renderQueue();
    renderPreview();
    return;
  }

  if (el.dataset.key) {
    const key = el.dataset.key;
    let value;
    if (el.type === 'checkbox') value = el.checked;
    else if (key === 'dpi') value = parseInt(el.value, 10);
    else if (key === 'quality') value = parseFloat(el.value);
    else value = el.value;
    s[key] = value;

    if (key === 'format' || key === 'bgMode') syncForm();
    saveSettings();
    renderQueue();
    renderPreview();
  }
}

// ---------------------------------------------------------------------------
// File queue
// ---------------------------------------------------------------------------

function addFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (!files.length) {
    toast('Please choose image files (PNG, JPG or WebP).', true);
    return;
  }

  for (const file of files) {
    const url = URL.createObjectURL(file);
    const stem = file.name.replace(/\.[^.]+$/, '') || 'sticker';
    const item = {
      id: `img-${state.idSeq++}-${Date.now()}`,
      file,
      name: stem,
      url,
      img: new Image(),
      width: 0,
      height: 0,
      ready: false,
    };
    item.img.onload = () => {
      item.width = item.img.naturalWidth;
      item.height = item.img.naturalHeight;
      item.ready = true;
      renderQueue();
      if (state.selectedId === item.id) renderPreview();
    };
    item.img.onerror = () => {
      toast(`Could not read ${file.name}`, true);
    };
    item.img.src = url;

    state.items.push(item);
    if (!state.selectedId) state.selectedId = item.id;
  }

  renderQueue();
  renderPreview();
  updateExportButtons();
}

function removeItem(id) {
  const idx = state.items.findIndex((i) => i.id === id);
  if (idx < 0) return;
  URL.revokeObjectURL(state.items[idx].url);
  state.items.splice(idx, 1);

  if (state.selectedId === id) {
    state.selectedId = state.items[Math.min(idx, state.items.length - 1)]?.id ?? null;
  }
  renderQueue();
  renderPreview();
  updateExportButtons();
}

function clearAll() {
  for (const item of state.items) URL.revokeObjectURL(item.url);
  state.items = [];
  state.selectedId = null;
  renderQueue();
  renderPreview();
  updateExportButtons();
}

function selectedItem() {
  return state.items.find((i) => i.id === state.selectedId) || null;
}

function ppiBadge(item) {
  if (!item.ready) return { cls: '', text: 'loading…' };
  const ppi = effectivePpi(
    item.width,
    item.height,
    state.settings.trimWIn,
    state.settings.trimHIn
  );
  const level = ppiLevel(ppi);
  const label =
    level === 'good'
      ? `${Math.round(ppi)} PPI`
      : level === 'acceptable'
        ? `${Math.round(ppi)} PPI`
        : level === 'low'
          ? `${Math.round(ppi)} PPI`
          : '—';
  return { cls: level === 'unknown' ? '' : level, text: label };
}

function renderQueue() {
  const list = $('queueList');
  $('queueCount').textContent = `${state.items.length} file${state.items.length === 1 ? '' : 's'}`;
  $('clearBtn').hidden = state.items.length === 0;
  list.innerHTML = '';

  for (const item of state.items) {
    const badge = ppiBadge(item);
    const li = document.createElement('li');
    li.className = `queue-item${item.id === state.selectedId ? ' active' : ''}`;
    li.dataset.id = item.id;

    const thumb = document.createElement('img');
    thumb.className = 'queue-thumb';
    thumb.src = item.url;
    thumb.alt = '';

    const meta = document.createElement('div');
    meta.className = 'queue-meta';

    const name = document.createElement('div');
    name.className = 'queue-name';
    name.title = item.name;
    name.textContent = item.name;

    const sub = document.createElement('div');
    sub.className = 'queue-sub';
    const dims = document.createElement('span');
    dims.textContent = item.ready ? `${item.width}×${item.height}px` : 'loading';
    const pip = document.createElement('span');
    pip.className = `pip ${badge.cls}`;
    pip.textContent = badge.text;
    sub.append(dims, pip);

    meta.append(name, sub);

    const remove = document.createElement('button');
    remove.className = 'remove-btn';
    remove.dataset.action = 'remove';
    remove.title = 'Remove';
    remove.textContent = '×';

    li.append(thumb, meta, remove);
    list.appendChild(li);
  }
}

// ---------------------------------------------------------------------------
// Preview
// ---------------------------------------------------------------------------

function currentLayout(item) {
  const s = state.settings;
  return computeLayout({
    trimW: s.trimWIn,
    trimH: s.trimHIn,
    bleed: s.bleedIn,
    safe: s.safeIn,
    dpi: s.dpi,
    sourceWidth: item?.width || 0,
    sourceHeight: item?.height || 0,
    fit: s.fit,
  });
}

function renderPreview() {
  const canvas = $('previewCanvas');
  const empty = $('previewEmpty');
  const banner = $('dpiBanner');
  const item = selectedItem();

  if (!item) {
    canvas.hidden = true;
    empty.hidden = false;
    banner.hidden = true;
    return;
  }

  empty.hidden = true;
  canvas.hidden = false;

  const layout = currentLayout(item);
  canvas.width = layout.canvas.w;
  canvas.height = layout.canvas.h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const bg = resolveBackground();
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (item.ready && layout.imageRect) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const r = layout.imageRect;
    ctx.drawImage(item.img, r.x, r.y, r.w, r.h);
  }

  if (state.settings.guides) {
    strokeRect(ctx, layout.bleedRect, '#ef4444', 3, [14, 9]);
    strokeRect(ctx, layout.trimRect, '#2563eb', 3, []);
    strokeRect(ctx, layout.safeRect, '#10b981', 2, [11, 8]);
  }

  // DPI banner.
  const ppi = layout.effectivePpi;
  const level = layout.ppiLevel;
  banner.hidden = false;
  banner.className = `dpi-banner ${level === 'good' ? 'good' : level === 'acceptable' ? 'acceptable' : 'low'}`;
  if (level === 'good') {
    banner.textContent = `≈${Math.round(ppi)} PPI at trim size — suitable for print.`;
  } else if (level === 'acceptable') {
    banner.textContent = `≈${Math.round(ppi)} PPI — below the recommended 300 PPI; large prints may look soft.`;
  } else if (level === 'low') {
    banner.textContent = `≈${Math.round(ppi)} PPI — low resolution for this size; the exported file may look blurry when printed.`;
  } else {
    banner.hidden = true;
  }
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

function nameContext(item, index) {
  const s = state.settings;
  const w =
    s.unit === 'mm'
      ? String(Math.round(fromInch(s.trimWIn, 'mm') * 10) / 10)
      : formatInch(s.trimWIn);
  const h =
    s.unit === 'mm'
      ? String(Math.round(fromInch(s.trimHIn, 'mm') * 10) / 10)
      : formatInch(s.trimHIn);
  return {
    name: item.name,
    w,
    h,
    dpi: s.dpi,
    format: outputExtension(s.format),
    index: String(index + 1).padStart(2, '0'),
    date: dateStamp(),
  };
}

function renderOutputBlob(item) {
  const s = state.settings;
  const layout = currentLayout(item);
  const canvas = document.createElement('canvas');
  canvas.width = layout.canvas.w;
  canvas.height = layout.canvas.h;
  const ctx = canvas.getContext('2d');

  const bg = resolveBackground();
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (item.ready && layout.imageRect) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const r = layout.imageRect;
    ctx.drawImage(item.img, r.x, r.y, r.w, r.h);
  }

  const mime = outputMime(s.format);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Image encoding failed (canvas may be too large).'));
      },
      mime,
      s.format === 'png' ? undefined : s.quality
    );
  });
}

function setBusy(busy, text = '') {
  state.busy = busy;
  $('exportOneBtn').disabled = busy || state.items.length === 0;
  $('exportAllBtn').disabled = busy || state.items.length === 0;
  $('progress').hidden = !busy;
  if (text) $('progressText').textContent = text;
  if (!busy) $('progressFill').style.width = '0%';
}

function updateExportButtons() {
  const has = state.items.length > 0 && !state.busy;
  $('exportOneBtn').disabled = !has;
  $('exportAllBtn').disabled = !has;
}

async function exportSelected() {
  const item = selectedItem();
  if (!item || state.busy) return;
  setBusy(true, 'Rendering…');
  try {
    const blob = await renderOutputBlob(item);
    const ext = outputExtension(state.settings.format);
    const filename = uniqueName(
      buildFileName(state.settings.template, nameContext(item, 0), ext),
      new Set()
    );
    downloadBytes(blob, filename, outputMime(state.settings.format));
    toast(`Exported ${filename}`);
  } catch (err) {
    toast(err.message || 'Export failed.', true);
  } finally {
    setBusy(false);
    updateExportButtons();
  }
}

async function exportAllZip() {
  if (!state.items.length || state.busy) return;
  setBusy(true, `Processing 0/${state.items.length}…`);
  const usedNames = new Set();
  /** @type {Array<{name:string,data:Uint8Array}>} */
  const files = [];

  try {
    for (let i = 0; i < state.items.length; i += 1) {
      const item = state.items[i];
      $('progressFill').style.width = `${Math.round((i / state.items.length) * 100)}%`;
      $('progressText').textContent = `Processing ${i + 1}/${state.items.length} — ${item.name}`;
      await tick();

      const blob = await renderOutputBlob(item);
      const buffer = await blob.arrayBuffer();
      const ext = outputExtension(state.settings.format);
      const filename = uniqueName(
        buildFileName(state.settings.template, nameContext(item, i), ext),
        usedNames
      );
      files.push({ name: filename, data: new Uint8Array(buffer) });
    }

    $('progressText').textContent = 'Building ZIP…';
    await tick();
    const zip = createZip(files);
    downloadBytes(zip, `sticker-print-studio-${dateStamp()}.zip`, 'application/zip');
    $('progressFill').style.width = '100%';
    toast(`Exported ${files.length} file${files.length === 1 ? '' : 's'} as ZIP.`);
  } catch (err) {
    toast(err.message || 'Batch export failed.', true);
  } finally {
    setBusy(false);
    updateExportButtons();
  }
}

// ---------------------------------------------------------------------------
// Generated sample (so the tool is testable without an asset)
// ---------------------------------------------------------------------------

function makeSampleFile() {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1200;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, 1200, 1200);

  // White die-cut border.
  ctx.beginPath();
  ctx.arc(600, 600, 540, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Colored body.
  const grad = ctx.createLinearGradient(180, 120, 1020, 1080);
  grad.addColorStop(0, '#6366f1');
  grad.addColorStop(1, '#a855f7');
  ctx.beginPath();
  ctx.arc(600, 600, 470, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 150px -apple-system, Segoe UI, sans-serif';
  ctx.fillText('SAMPLE', 600, 580);
  ctx.font = '600 72px -apple-system, Segoe UI, sans-serif';
  ctx.fillText('3 × 3 in', 600, 700);

  return new Promise((resolve) => {
    c.toBlob((blob) => {
      resolve(new File([blob], 'sample-sticker.png', { type: 'image/png' }));
    }, 'image/png');
  });
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function bindEvents() {
  const dz = $('dropzone');
  dz.addEventListener('click', () => $('fileInput').click());
  dz.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      $('fileInput').click();
    }
  });
  ['dragenter', 'dragover'].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.add('dragover');
    })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
    })
  );
  dz.addEventListener('drop', (e) => {
    if (e.dataTransfer?.files) addFiles(e.dataTransfer.files);
  });

  $('fileInput').addEventListener('change', (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  });

  $('sampleBtn').addEventListener('click', async () => {
    const file = await makeSampleFile();
    addFiles([file]);
  });

  $('clearBtn').addEventListener('click', clearAll);

  $('queueList').addEventListener('click', (e) => {
    const row = e.target.closest('.queue-item');
    if (!row) return;
    const id = row.dataset.id;
    if (e.target.closest('[data-action="remove"]')) {
      removeItem(id);
    } else {
      state.selectedId = id;
      renderQueue();
      renderPreview();
    }
  });

  const settings = document.querySelector('.settings-panel');
  settings.addEventListener('input', onSettingsInput);
  settings.addEventListener('change', onSettingsInput);

  $('guidesToggle').addEventListener('change', (e) => {
    state.settings.guides = e.target.checked;
    saveSettings();
    renderPreview();
  });

  $('exportOneBtn').addEventListener('click', exportSelected);
  $('exportAllBtn').addEventListener('click', exportAllZip);

  // Re-render preview if the viewport changes size (CSS scaling only, but keep crisp).
  window.addEventListener('resize', () => renderPreview());
}

function init() {
  fillPresetOptions();
  syncForm();
  bindEvents();
  renderQueue();
  renderPreview();
  updateExportButtons();

  // Convenience for demos, docs and smoke tests: ?demo=1 loads sample artwork.
  if (new URLSearchParams(window.location.search).get('demo') === '1') {
    makeSampleFile().then((file) => addFiles([file]));
  }
}

init();
