// App wiring: settings, UI controls, import, editing, rebuild and export.
import { svgToDoc, docToGroups, docToSvg } from './svgDoc.js';
import { initGeometry, buildColourSections, buildModel, computeFit, deleteAll, deleteModel } from './geometry.js';
import { BUILTIN_PRESETS, cloneSegments } from './profile.js';
import { Viewer } from './viewer.js';
import { ShapeEditor } from './shapeEditor.js';
import { ProfileEditor, PresetStore } from './profileEditor.js';
import { manifoldToStl, manifoldTo3mf, downloadBlob } from './export.js';
import { detectBridge, sendModel, openExportFolder, setProgramPath } from './sendTo.js';
import { renderIcons, attachMenu, toast, setupGroups, makeScrubbable, isTyping, icon } from './ui.js';
import wasmUrl from 'manifold-3d/manifold.wasm?url';

// ---------- Settings ----------
const preset = (id) => cloneSegments(BUILTIN_PRESETS.find((p) => p.id === id).segments);
const DEFAULTS = {
  sizeAxis: 'width',
  size: 60,
  mode: 'raised',
  plateMode: 'raised', // style to go back to when the base plate is turned on again
  artHeight: 2,
  artProfile: preset('round'),
  plateShape: 'rounded',
  plateMargin: 5,
  plateCorner: 6,
  plateThickness: 2,
  engraveDepth: 1,
  plateProfile: preset('chamfer-small'),
  layerHeight: 0.2,
  surface: 'smooth',
  nozzle: 0.4,
  showThin: true,
  curveDetail: 12,
  view: 'split',
  splitRatio: 0.5,
  showEdges: true,
  artColour: '#e9a23b',
  plateColour: '#8d9096',
  sendApp: 'orca',
};
const STORAGE_KEY = 'svg3d.settings.v2';

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...structuredClone(DEFAULTS), ...saved };
  } catch {
    return structuredClone(DEFAULTS);
  }
}
function saveSettings() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* private mode etc. */ }
}

let settings = loadSettings();
const presets = new PresetStore(BUILTIN_PRESETS, 'svg3d.profilePresets.v1');

// ---------- State ----------
const state = {
  fileName: 'sample',
  doc: null,           // editable shapes (see svgDoc.js)
  groups: [],          // colour groups sampled from the doc
  sections: new Map(), // colour → 2D region (geometry engine object)
  enabled: new Map(),  // colour → included?
  fit: null,           // SVG units → mm (kept while editing)
  model: null,         // current built model
};

const $ = (sel) => document.querySelector(sel);
const viewer = new Viewer($('#viewport'));

const editor = new ShapeEditor($('#editor2d'), {
  getDoc: () => state.doc,
  isEnabled: (i) => state.enabled.get(state.doc.paths[i].colour) !== false,
  mmPerUnit: () => state.fit?.scale || 0,
  onChange: (paths, live) => {
    const colours = new Set(paths.map((i) => state.doc.paths[i]?.colour));
    refreshSections(colours);
    live ? scheduleLiveRebuild() : rebuild();
  },
  onReplace: () => { refreshSections(null); rebuild(); },
  onSelect: (info) => updateEditUi(info),
  onMessage: (text) => toast(text),
});

const profileEditors = [
  new ProfileEditor($('#artProfile'), {
    getSegments: () => settings.artProfile,
    setSegments: (segs, live) => { settings.artProfile = segs; profileChanged(live); },
    getHeight: () => settings.artHeight,
    presets,
  }),
  new ProfileEditor($('#plateProfile'), {
    getSegments: () => settings.plateProfile,
    setSegments: (segs, live) => { settings.plateProfile = segs; profileChanged(live); },
    getHeight: () => settings.plateThickness,
    presets,
  }),
];

function profileChanged(live) {
  saveSettings();
  updateSummaries();
  live ? scheduleLiveRebuild() : scheduleRebuild();
}

// ---------- Controls ----------
function buildSliders() {
  for (const el of document.querySelectorAll('.field.slider')) {
    const key = el.dataset.key;
    const label = el.textContent.trim();
    el.innerHTML = `
      <span>${label}</span>
      <input type="range" min="${el.dataset.min}" max="${el.dataset.max}" step="${el.dataset.step}" />
      <span class="num"><input type="number" step="${el.dataset.step}" /><em>${el.dataset.unit || ''}</em></span>`;
    const range = el.querySelector('input[type=range]');
    const num = el.querySelector('input[type=number]');
    const set = (v, from) => {
      v = parseFloat(v);
      if (!Number.isFinite(v)) return;
      settings[key] = v;
      if (from !== range) range.value = v;
      if (from !== num) num.value = v;
      changed(key);
    };
    range.addEventListener('input', () => set(range.value, range));
    num.addEventListener('change', () => set(num.value, num));
    el._sync = () => { range.value = settings[key]; num.value = settings[key]; };
    makeScrubbable(el.querySelector('span'), {
      get: () => settings[key],
      set: (v) => set(v),
      step: +el.dataset.step,
      min: +el.dataset.min,
      max: +el.dataset.max * 4, // dragging may go past the slider's end
    });
  }

  for (const sel of document.querySelectorAll('select[data-key]')) {
    sel.addEventListener('change', () => { settings[sel.dataset.key] = sel.value; changed(sel.dataset.key); });
    sel._sync = () => { sel.value = settings[sel.dataset.key]; };
  }

  for (const box of document.querySelectorAll('input[type=checkbox][data-key]')) {
    box.addEventListener('change', () => { settings[box.dataset.key] = box.checked; changed(box.dataset.key); });
    box._sync = () => { box.checked = !!settings[box.dataset.key]; };
  }

  for (const seg of document.querySelectorAll('.seg[data-key]')) {
    for (const btn of seg.querySelectorAll('button')) {
      btn.addEventListener('click', () => { settings[seg.dataset.key] = btn.value; changed(seg.dataset.key); });
    }
    seg._sync = () => {
      for (const btn of seg.querySelectorAll('button')) {
        btn.classList.toggle('on', btn.value === settings[seg.dataset.key]);
      }
    };
  }
}

// Base plate on/off: off is the Flat style; on returns to Raised or Engraved
$('#plateToggle').addEventListener('change', (e) => {
  if (settings.mode !== 'flat') settings.plateMode = settings.mode;
  settings.mode = e.target.checked ? (settings.plateMode || 'raised') : 'flat';
  changed('mode');
});

function syncControls() {
  if (settings.mode !== 'flat') settings.plateMode = settings.mode;
  $('#plateToggle').checked = settings.mode !== 'flat';
  for (const el of document.querySelectorAll('[data-key]')) el._sync?.();
  // Show/hide fields that only apply to some settings, e.g. data-show="mode:raised,engraved"
  for (const el of document.querySelectorAll('[data-show]')) {
    const [key, values] = el.dataset.show.split(':');
    el.hidden = !values.split(',').includes(String(settings[key]));
  }
  $('.stage').dataset.view = settings.view;
  updateSummaries();
}

/** Short summaries in the collapsed section headers. */
function updateSummaries() {
  const name = (segs) => presets.match(segs)?.name || 'Custom edge';
  $('#artSummary').textContent = `${settings.artHeight} mm · ${name(settings.artProfile)}`;
  const shapes = { rect: 'Rectangle', rounded: 'Rounded', outline: 'Outline', circle: 'Circle' };
  $('#plateSummary').textContent = settings.mode === 'flat' ? 'Off' : `${shapes[settings.plateShape]} · ${settings.plateThickness} mm`;
}

function changed(key) {
  syncControls();
  saveSettings();
  if (key === 'view') {
    // Panes change size: let them settle, then re-fit both views
    requestAnimationFrame(() => { editor.fit(); viewer.frame(); });
    return;
  }
  if (key === 'curveDetail') { refreshSections(null); scheduleRebuild(); return; }
  if (key === 'size' || key === 'sizeAxis') refit();
  if (key === 'artHeight' || key === 'plateThickness') profileEditors.forEach((p) => p.draw());
  scheduleRebuild();
}

// ---------- Shapes → 2D regions ----------
/** Re-sample the doc and rebuild regions for the given colours (null = all). */
function refreshSections(colours) {
  state.groups = docToGroups(state.doc, settings.curveDetail);
  const next = new Map();
  for (const g of state.groups) {
    const old = state.sections.get(g.colour);
    if (old && colours && !colours.has(g.colour)) {
      next.set(g.colour, old);
      state.sections.delete(g.colour);
    } else {
      next.set(g.colour, buildColourSections([g])[0]);
    }
  }
  deleteAll([...state.sections.values()]); // anything not reused
  state.sections = next;
}

function sectionList() {
  return {
    sections: state.groups.map((g) => state.sections.get(g.colour)),
    enabled: state.groups.map((g) => state.enabled.get(g.colour) !== false),
  };
}

function refit() {
  const { sections, enabled } = sectionList();
  state.fit = computeFit(sections, enabled, settings) || state.fit;
  editor.redraw();
}

// ---------- Import ----------
async function loadSvgText(text, name) {
  let parsed;
  try {
    parsed = svgToDoc(text);
  } catch (err) {
    toast(`Could not read this SVG: ${err.message}`, 'error');
    return;
  }
  if (!parsed.doc.paths.length) {
    toast('No filled shapes found in this SVG. Line-only (stroke) drawings are not supported yet.', 'error');
    return;
  }
  state.doc = parsed.doc;
  state.fileName = name;
  state.enabled = new Map();
  refreshSections(null);
  refit();

  $('#fileName').textContent = `${name}.svg`;
  $('#fileName').title = `${name}.svg`;
  const note = $('#strokeNote');
  note.hidden = !parsed.skippedStrokes;
  note.textContent = `${parsed.skippedStrokes} line-only path(s) ignored — fill them in your SVG editor to include them.`;
  renderColourList();
  editor.reset();
  rebuild();
  viewer.frame();
}

function renderColourList() {
  const list = $('#colourList');
  list.innerHTML = '';
  state.groups.forEach((g) => {
    const li = document.createElement('li');
    const on = state.enabled.get(g.colour) !== false;
    li.innerHTML = `
      <label title="Include this colour in the model">
        <input type="checkbox" ${on ? 'checked' : ''} />
        <i style="background:${g.colour}"></i>
        <code>${g.colour}</code>
        <small>${g.shapes.length} shape${g.shapes.length === 1 ? '' : 's'}</small>
      </label>`;
    li.querySelector('input').addEventListener('change', (e) => {
      state.enabled.set(g.colour, e.target.checked);
      updateColourCount();
      refit();
      scheduleRebuild();
    });
    // Point out this colour's shapes in the 2D editor
    li.addEventListener('mouseenter', () => editor.setHighlight(g.colour));
    li.addEventListener('mouseleave', () => editor.setHighlight(null));
    list.appendChild(li);
  });
  updateColourCount();
}

function updateColourCount() {
  const on = state.groups.filter((g) => state.enabled.get(g.colour) !== false).length;
  $('#colourCount').textContent = `${on} of ${state.groups.length}`;
}

async function importFile(file) {
  if (!file) return;
  if (/\.json$/i.test(file.name)) return importPresets(file);
  if (!/\.svg$/i.test(file.name) && file.type !== 'image/svg+xml') {
    toast('Please choose an .svg file.', 'error');
    return;
  }
  await loadSvgText(await file.text(), file.name.replace(/\.svg$/i, ''));
}

$('#importBtn').addEventListener('click', () => $('#fileInput').click());
// Inside PLAyForge: the art library
if (window.parent !== window) {
  $('#libBtn').hidden = false;
  $('#libBtn').addEventListener('click', () => window.parent.postMessage({ type: 'playforge:pick' }, location.origin));
}
$('#fileInput').addEventListener('change', (e) => { importFile(e.target.files[0]); e.target.value = ''; });
function saveSvg() {
  if (!state.doc) return;
  downloadBlob(new Blob([docToSvg(state.doc)], { type: 'image/svg+xml' }), `${state.fileName}-edited.svg`);
}

// Drag and drop anywhere in the window
const overlay = $('#dropOverlay');
let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; overlay.hidden = false; });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; overlay.hidden = true; } });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  overlay.hidden = true;
  importFile(e.dataTransfer.files[0]);
});

// ---------- Presets file ----------
function exportPresets() {
  const list = presets.exportList();
  if (!list.length) { toast('You have no saved presets yet. Use "Save" next to an edge profile first.'); return; }
  const data = JSON.stringify({ type: 'svg3d-edge-presets', version: 1, presets: list }, null, 2);
  downloadBlob(new Blob([data], { type: 'application/json' }), 'edge-presets.json');
}
$('#presetInput').addEventListener('change', (e) => { importPresets(e.target.files[0]); e.target.value = ''; });
attachMenu($('#presetsBtn'), $('#presetsMenu'), (menu) => {
  const n = presets.exportList().length;
  menu.innerHTML = `
    <div class="menu-note">${n} saved preset${n === 1 ? '' : 's'} in this browser</div>
    <button data-act="import">Import from file…</button>
    <button data-act="export" ${n ? '' : 'disabled'}>Export to file</button>`;
  menu.querySelector('[data-act=import]').onclick = () => $('#presetInput').click();
  menu.querySelector('[data-act=export]').onclick = exportPresets;
});
async function importPresets(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    presets.importList(Array.isArray(data) ? data : data.presets || []);
    presets.notify();
    toast(`Imported presets from ${file.name}.`, 'ok');
  } catch (err) {
    toast(`Could not read presets: ${err.message}`, 'error');
  }
}

// ---------- Build ----------
let rebuildTimer = 0;
function scheduleRebuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(rebuild, 60);
}
// While dragging: at most one rebuild per frame
let liveQueued = false;
function scheduleLiveRebuild() {
  if (liveQueued) return;
  liveQueued = true;
  requestAnimationFrame(() => { liveQueued = false; rebuild(); });
}

function rebuild() {
  if (!state.doc) return;
  const t0 = performance.now();
  const { sections, enabled } = sectionList();
  let model;
  try {
    model = buildModel(sections, enabled, settings, state.fit);
  } catch (err) {
    console.error(err);
    toast(`Build failed: ${err.message ?? err}`, 'error');
    return;
  }
  deleteModel(state.model);
  state.model = model;

  if (!model) {
    viewer.setParts([]);
    $('#stats').textContent = 'Nothing to show — turn on at least one colour.';
    setWarnings([]);
    return;
  }

  const parts = [];
  if (settings.mode !== 'flat') parts.push({ manifold: model.plate, kind: 'plate' });
  if (settings.mode !== 'engraved') parts.push({ manifold: model.art, kind: 'art' });
  if (model.thin) parts.push({ manifold: model.thin, kind: 'thin' });
  viewer.setParts(parts);

  const i = model.info;
  const grams = (i.volume / 1000) * 1.24; // PLA ≈ 1.24 g/cm³ (solid, 100 % infill)
  const ms = Math.round(performance.now() - t0);
  $('#stats').innerHTML = `
    <span title="Width × depth × height"><b>${i.x.toFixed(1)} × ${i.y.toFixed(1)} × ${i.z.toFixed(1)}</b> mm</span>
    <span title="Volume"><b>${(i.volume / 1000).toFixed(2)}</b> cm³</span>
    <span title="Weight if printed solid in PLA (1.24 g/cm³). Real prints with infill weigh less.">≤ <b>${grams.toFixed(1)}</b> g PLA</span>
    <span class="dim" title="Triangles · build time">${i.triangles.toLocaleString()} tris · ${ms} ms</span>`;

  const warnings = [...model.warnings];
  if (model.thin) warnings.push('Red areas are thinner than the nozzle');
  setWarnings(warnings);
}

/** Persistent warnings in the status bar (they stay until fixed). */
function setWarnings(list) {
  $('#warnings').innerHTML = list.map((w) => `<span class="chip warn">${w}</span>`).join('');
}

// ---------- Export ----------
const exportName = () => `${state.fileName}-${settings.mode}`;
const makeFile = (format) => (format === 'stl'
  ? manifoldToStl(state.model.combined, exportName())
  : manifoldTo3mf(state.model.combined, exportName()));

function download(format) {
  if (!state.model) return;
  downloadBlob(makeFile(format), `${exportName()}.${format}`);
}

attachMenu($('#downloadBtn'), $('#downloadMenu'), (menu) => {
  menu.innerHTML = `
    <button data-f="3mf">${icon('download')}<span><b>3MF</b><small>Best for slicers · keeps mm units</small></span><kbd>Ctrl S</kbd></button>
    <button data-f="stl">${icon('download')}<span><b>STL</b><small>Works everywhere</small></span></button>
    <div class="menu-sep"></div>
    <button data-f="svg">${icon('path')}<span><b>Edited SVG</b><small>Your shapes, including edits</small></span><kbd>Ctrl ⇧ S</kbd></button>`;
  for (const b of menu.querySelectorAll('button')) {
    b.onclick = () => (b.dataset.f === 'svg' ? saveSvg() : download(b.dataset.f));
  }
});

// ---------- Send to program ----------
let bridge = null;
const currentApp = () => bridge?.apps.find((a) => a.id === settings.sendApp);

function renderSendTo() {
  if (bridge && !currentApp()) settings.sendApp = (bridge.apps.find((a) => a.found) || bridge.apps[0]).id;
  const app = currentApp();
  $('#sendLabel').textContent = app ? `Send to ${app.name}` : 'Send to program';
  $('#sendBtn').disabled = !bridge;
  $('#sendBtn').title = bridge
    ? `Open the model in ${app.name} (Ctrl+Enter)`
    : 'Sending to a program is not available here. Use Download and open the file.';
}

attachMenu($('#sendMenuBtn'), $('#sendMenu'), (menu) => {
  if (!bridge) {
    menu.innerHTML = `
      <div class="menu-note"><b>Not available here</b>
      A web page can't open programs by itself. Use Download, then open the file in your slicer.</div>`;
    return;
  }
  const app = currentApp();
  menu.innerHTML = `
    <div class="menu-title">Open in</div>
    ${bridge.apps.map((a) => `
      <button data-app="${a.id}" class="${a.id === app.id ? 'on' : ''}" role="menuitemradio" aria-checked="${a.id === app.id}">
        <span class="radio">${a.id === app.id ? icon('check', 14) : ''}</span>
        <span><b>${a.name}</b><small>${a.format.toUpperCase()}${a.protocol ? ' · via browser link' : a.found ? '' : ' · not found'}</small></span>
      </button>`).join('')}
    <div class="menu-sep"></div>
    <button data-act="path" ${app.protocol ? 'disabled' : ''}>${icon('path')}<span>Set path for ${app.name}…</span></button>
    <button data-act="folder">${icon('folder')}<span>Open exports folder</span></button>
    <div class="menu-note small">${app.protocol
      ? `${app.name} opens the file as a mesh body. Your browser asks once before opening it.`
      : app.found ? `Files are saved in ${bridge.exportDir}`
        : `${app.name} wasn't found in its usual folder. Set its path above.`}</div>`;
  for (const b of menu.querySelectorAll('button[data-app]')) {
    b.onclick = () => { settings.sendApp = b.dataset.app; saveSettings(); renderSendTo(); };
  }
  menu.querySelector('[data-act=folder]').onclick = () => openExportFolder();
  menu.querySelector('[data-act=path]').onclick = () => askProgramPath(app);
});

async function askProgramPath(app) {
  const example = navigator.platform.startsWith('Win') ? 'e.g. C:\\Program Files\\OrcaSlicer\\orca-slicer.exe' : 'full path to the program';
  const value = prompt(`Path to ${app.name} (${example}).\nLeave empty to find it automatically.`, app.custom ? app.path : '');
  if (value === null) return;
  try {
    bridge.apps = await setProgramPath(app.id, value);
    renderSendTo();
    toast(`Saved program path for ${app.name}.`, 'ok');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function sendToProgram() {
  if (!bridge || !state.model) return;
  const app = currentApp();
  if (!app) return;
  const btn = $('#sendBtn');
  btn.classList.add('busy');
  try {
    const result = await sendModel(app.id, app.format, makeFile(app.format), exportName());
    toast(`Sent to ${app.name} · saved as ${result.file.split(/[\\/]/).pop()}`, 'ok');
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.classList.remove('busy');
  }
}
$('#sendBtn').addEventListener('click', sendToProgram);

// ---------- Preview colours ----------
for (const input of document.querySelectorAll('input[data-colour]')) {
  const key = input.dataset.colour;
  input.value = settings[key];
  input.addEventListener('input', () => {
    settings[key] = input.value;
    applyColours();
    saveSettings();
  });
}
function applyColours() {
  viewer.setColours({ art: settings.artColour, plate: settings.plateColour });
  for (const input of document.querySelectorAll('input[data-colour]')) input.value = settings[input.dataset.colour];
}

$('#resetBtn').addEventListener('click', () => {
  if (!confirm('Reset all settings to their defaults? Your shapes and saved presets are kept.')) return;
  const { view, sendApp, splitRatio } = settings;
  settings = { ...structuredClone(DEFAULTS), view, sendApp, splitRatio };
  syncControls();
  saveSettings();
  profileEditors.forEach((p) => p.refresh());
  applyColours();
  renderSendTo();
  refreshSections(null);
  refit();
  rebuild();
  toast('Settings reset.', 'ok');
});

// ---------- Views ----------
$('#frameBtn').addEventListener('click', () => viewer.frame());
function applyEdges() {
  viewer.setEdges(settings.showEdges);
  $('#edgesBtn').classList.toggle('on', settings.showEdges);
}
function toggleEdges() { settings.showEdges = !settings.showEdges; saveSettings(); applyEdges(); }
$('#edgesBtn').addEventListener('click', toggleEdges);
$('#fit2dBtn').addEventListener('click', () => editor.fit());
for (const b of document.querySelectorAll('[data-view3d]')) {
  b.addEventListener('click', () => viewer.setView(b.dataset.view3d));
}
// ---------- Resizable split view ----------
const viewsEl = document.querySelector('.views');
const splitter = $('#splitter');
const isStacked = () => window.matchMedia('(max-width: 1100px)').matches;
function applySplit() {
  // Keep each view at least ~240 px (side by side) or ~160 px (stacked), so its toolbar fits
  const box = viewsEl.getBoundingClientRect();
  const size = isStacked() ? box.height : box.width;
  const minPx = isStacked() ? 160 : 240;
  const lo = size > 0 ? Math.min(0.5, minPx / size) : 0.15;
  const r = Math.min(1 - lo, Math.max(lo, Number(settings.splitRatio) || 0.5));
  settings.splitRatio = r;
  viewsEl.style.setProperty('--split', r);
}
applySplit();
window.addEventListener('resize', applySplit);
splitter.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  splitter.setPointerCapture(e.pointerId);
  splitter.classList.add('dragging');
  document.body.classList.add('resizing-views');
  document.body.classList.toggle('stacked', isStacked());
  const move = (ev) => {
    const box = viewsEl.getBoundingClientRect();
    settings.splitRatio = isStacked()
      ? (ev.clientY - box.top) / box.height
      : (ev.clientX - box.left) / box.width;
    applySplit();
  };
  const up = () => {
    splitter.removeEventListener('pointermove', move);
    splitter.removeEventListener('pointerup', up);
    splitter.removeEventListener('pointercancel', up);
    splitter.classList.remove('dragging');
    document.body.classList.remove('resizing-views', 'stacked');
    saveSettings();
  };
  splitter.addEventListener('pointermove', move);
  splitter.addEventListener('pointerup', up);
  splitter.addEventListener('pointercancel', up);
});
splitter.addEventListener('dblclick', () => {
  settings.splitRatio = 0.5;
  applySplit();
  saveSettings();
});

function setView(view) {
  settings.view = view;
  changed('view');
}

// ---------- 2D editing toolbar ----------
$('#delPointBtn').addEventListener('click', () => editor.deleteSelectedNode());
$('#curveBtn').addEventListener('click', () => editor.toggleSelectedSegment());
$('#undoBtn').addEventListener('click', () => editor.undo());
$('#redoBtn').addEventListener('click', () => editor.redo());

function updateEditUi(info) {
  $('#undoBtn').disabled = !info.canUndo;
  $('#redoBtn').disabled = !info.canRedo;
  $('#delPointBtn').disabled = !info.node;
  $('#curveBtn').disabled = !info.node;
  const hint = $('#editHint');
  if (!info.path) hint.textContent = 'Click a shape to edit it';
  else if (!info.node) hint.textContent = `${info.points} points · drag a point, handle or the shape · double-click the outline to add a point`;
  else hint.textContent = `Point selected · Del removes it · C switches line/curve after it`;
}

// ---------- Keyboard shortcuts ----------
const dialog = $('#shortcuts');
$('#helpBtn').addEventListener('click', () => dialog.showModal());
$('#closeShortcuts').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

window.addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  if (mod && k === 'o') { e.preventDefault(); $('#fileInput').click(); return; }
  if (mod && k === 's') { e.preventDefault(); e.shiftKey ? saveSvg() : download('3mf'); return; }
  if (mod && e.key === 'Enter') { e.preventDefault(); sendToProgram(); return; }
  if (isTyping(e) || dialog.open) return;
  if (e.target === editor.canvas) return; // the 2D editor handles its own keys
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? editor.redo() : editor.undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); editor.redo(); return; }
  if (mod || e.altKey) return;
  if (e.key === '1') setView('2d');
  else if (e.key === '2') setView('split');
  else if (e.key === '3') setView('3d');
  else if (k === 'f') { editor.fit(); viewer.frame(); }
  else if (k === 'e') toggleEdges();
  else if (e.key === '?') dialog.showModal();
});

// ---------- Start ----------
async function start() {
  renderIcons();
  setupGroups();
  buildSliders();
  syncControls();
  profileEditors.forEach((p) => p.refresh());
  applyColours();
  applyEdges();
  renderSendTo();
  // Inside PLAyForge there is no helper to send models to programs
  if (window.parent === window) detectBridge().then((b) => { bridge = b; renderSendTo(); });
  await initGeometry(wasmUrl);
  document.body.classList.remove('loading');
  ready = true;
  if (pending) { const p = pending; pending = null; await loadSvgText(p.svg, p.name); }
  else {
    const res = await fetch('./samples/sample.svg');
    await loadSvgText(await res.text(), 'sample');
  }
}

// ---------- Inside PLAyForge ----------
// PLAyForge shows this page in a frame. It sends an SVG to open, and its colours, over postMessage;
// only messages from the same address are used.
let ready = false;
let pending = null;
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== window.parent || window.parent === window) return;
  const m = e.data;
  if (!m || typeof m !== 'object') return;
  if (m.type === 'playforge:svg' && typeof m.svg === 'string' && m.svg.length < 6e6) {
    const name = String(m.name || 'art').replace(/\.svg$/i, '').slice(0, 60);
    if (ready) loadSvgText(m.svg, name); else pending = { svg: m.svg, name };
  } else if (m.type === 'playforge:look' && m.vars && typeof m.vars === 'object') {
    for (const [k, v] of Object.entries(m.vars)) {
      if (/^--[a-z0-9-]{1,20}$/.test(k) && typeof v === 'string' && /^[#a-z0-9(),.%\s-]{1,60}$/i.test(v)) document.documentElement.style.setProperty(k, v);
    }
  }
});
if (window.parent !== window) window.parent.postMessage({ type: 'playforge:svg3d-ready' }, location.origin);

start().catch((err) => {
  console.error(err);
  toast(`Startup failed: ${err.message ?? err}`, 'error', 60000);
});

// Handy for poking around in the browser console (F12): svg3d.state, svg3d.settings
Object.defineProperty(window, 'svg3d', {
  value: { state, editor, profileEditors, rebuild, get settings() { return settings; } },
});
