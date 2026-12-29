/* Trace: turns a picture into an SVG. Presets, settings, preview, and on to the art library or another tool. */
{
const $ = id => document.getElementById(id), root = $('tool-trace'), LS = 'playforge-trace', LP = 'playforge-trace-presets';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- settings ---------- */
const DEF = () => ({mode: 'colour', colours: 12, smooth: 40, speckle: 8, blur: 0, edge: 50, contrast: 0, threshold: 128, invert: false, removeBg: true, stacked: true, decimals: 1});
// [label, min, max, step, unit]
const R = {colours: ['Colours', 2, 64, 1, ''], threshold: ['Black and white threshold', 10, 245, 1, ''], contrast: ['Contrast', -50, 50, 1, ''],
  smooth: ['Smoothness', 0, 100, 1, ''], speckle: ['Remove specks smaller than', 0, 200, 1, 'px'], blur: ['Blur before tracing', 0, 5, 1, ''], edge: ['Edge sensitivity', 0, 100, 1, ''], decimals: ['Decimals in the paths', 0, 3, 1, '']};
const E = {mode: ['colour', 'grey', 'bw']};
const BUILT = {
  'Logo or flat graphic': {mode: 'colour', colours: 8, smooth: 40, speckle: 12, blur: 0, removeBg: true},
  'Line art or sketch': {mode: 'bw', threshold: 150, smooth: 45, speckle: 6, blur: 0},
  'Icon': {mode: 'colour', colours: 6, smooth: 55, speckle: 20, blur: 0, removeBg: true},
  'Photo, detailed': {mode: 'colour', colours: 32, smooth: 25, speckle: 4, blur: 1, edge: 60, removeBg: false},
  'Photo, poster look': {mode: 'colour', colours: 8, smooth: 60, speckle: 40, blur: 2, removeBg: false},
  'Pixel art': {mode: 'colour', colours: 16, smooth: 0, speckle: 0, blur: 0, decimals: 0, removeBg: true},
  'Signature or scan': {mode: 'bw', threshold: 165, smooth: 50, speckle: 10, contrast: 20},
  'Silhouette': {mode: 'bw', threshold: 128, smooth: 55, speckle: 30}};
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; return !Number.isFinite(v) ? d : r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.includes(v) ? d : v }
  return v };
function clean(o) { const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {}; for (const k in d) p[k] = val(k, o[k], d[k]); return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let mine = []; try { mine = (JSON.parse(localStorage.getItem(LP)) || []).filter(q => q && typeof q.name === 'string' && q.p).map(q => ({name: q.name.slice(0, 30), p: clean(q.p)})).slice(0, 40) } catch (e) {}
const saveMine = () => { try { localStorage.setItem(LP, JSON.stringify(mine)) } catch (e) {} };
let hist = [], fut = [], last = strip(P), ht = 0, tm = 0, preset = '';
const get = k => P[k], set = (k, v) => { P[k] = v; preset = '' };

/* ---------- the picture and the result ---------- */
let IMG = null;      // {name, w, h, rgba (Uint8ClampedArray), url, bytes}
let OUT = null;      // {svg, paths, colours, bytes}
const MAXSIDE = 1400;
let worker = null, runId = 0, busy = false;

/* ---------- panel ---------- */
const sl = k => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'tr-p-' + k;
  return `<div class="r"><label for="${id}">${l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${l}"></div>` };
const help = t => `<p class="h">${t}</p>`;
const seg = (k, label, o) => `<div class="seg"><span>${label}</span><div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const chk = (k, l) => `<label class="chk">${l}<input type="checkbox" data-c="${k}" ${get(k) ? 'checked' : ''}></label>`;
const secs = [
  ['start', 'Picture', () => `<div class="add"><button class="wide go" data-act="open">Open a picture</button></div>${IMG ? `<p class="h live">${esc(IMG.name)}, ${IMG.w} × ${IMG.h} px</p>` : help('Open a picture, or drop or paste one onto the preview.')}`
      + `<p class="sub">Presets</p><div class="add">${Object.keys(BUILT).map(k => `<button data-pre="${esc(k)}" aria-pressed="${preset === k}">${esc(k)}</button>`).join('')}</div>`
      + `<p class="sub line">My presets</p>${mine.length ? `<div class="add">${mine.map((q, i) => `<span class="mp"><button data-mine="${i}" aria-pressed="${preset === 'm' + i}">${esc(q.name)}</button><button class="ib" data-mdel="${i}" aria-label="Delete ${esc(q.name)}" title="Delete">${Icon('bin')}</button></span>`).join('')}</div>` : help('Nothing saved yet. Set the sliders and save them under a name.')}`
      + `<form class="two" data-psave><input class="txt" id="tr-pn" maxlength="30" placeholder="Name this preset" aria-label="Preset name"><button class="wide">Save preset</button></form>`, () => preset && !/^m/.test(preset) ? preset : preset ? mine[+preset.slice(1)]?.name || '' : 'Own settings'],
  ['colours', 'Colours', () => seg('mode', 'Colours', [['colour', 'Colour'], ['grey', 'Grey'], ['bw', 'Black and white']])
      + (P.mode === 'bw' ? sl('threshold') + help('Everything darker than this becomes a shape. The light part is left out, so the result is only the ink.') : sl('colours') + help('How many colours the picture is cut down to. Fewer colours make fewer, bigger shapes, which print better.'))
      + sl('contrast') + chk('invert', 'Swap light and dark') + chk('removeBg', 'Remove the background') + help('The background is the colour in the corners. It is left out, so it stays see-through.'), () => P.mode === 'bw' ? 'Black and white' : `${P.colours} colours`],
  ['detail', 'Detail', () => sl('smooth') + sl('speckle') + sl('blur') + sl('edge') + help('Edge sensitivity matters when Blur is above 0: higher keeps sharper edges while noise is smoothed.')
      + seg('stacked', 'Shapes', [['true', 'Stacked, no gaps'], ['false', 'Cut out, no overlap']]) + sl('decimals'), () => `Smoothness ${P.smooth}`],
  ['print', 'Result', () => `<ul class="fils">${OUT ? `<li><b>${OUT.paths} shapes</b><small>${OUT.colours} colour${OUT.colours === 1 ? '' : 's'}</small></li><li><b>${(OUT.bytes / 1024).toFixed(OUT.bytes < 1e4 ? 1 : 0)} KB</b><small>${IMG ? `picture ${(IMG.bytes / 1024).toFixed(0)} KB` : ''}</small></li>` : '<li><small>Nothing traced yet.</small></li>'}</ul>`
      + `<div class="add"><button data-act="save">Save SVG</button><button data-act="lib">Add to library</button><button data-act="sendto">Send to…</button></div>` + help('Send to opens the SVG in another tool: Coins, Plaques, Frames, Art, Knives, Vessels, Bases or SVG 3D. It prints best when each shape is one solid colour, which is what this makes.'), () => OUT ? `${OUT.paths} shapes` : '']];
const opens = Panels.open('trace-open', ['start', 'colours', 'detail']); opens.watch(root);
const colsOf = () => { const L = secs.map(s => s[0]), n = Panels.n, per = Math.ceil(L.length / n), o = []; for (let i = 0; i < n; i++) o.push(L.slice(i * per, (i + 1) * per)); return o.filter(c => c.length) };
const ICON = {start: 'picture', detail: 'size'};
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = esc(t) } } });
function panel() {
  const c = $('tr-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = colsOf().map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(ICON[id] || id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('tr-undo').disabled = !hist.length; $('tr-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) };
const kick = now => { clearTimeout(tm); tm = setTimeout(trace, now ? 0 : 280) };
const hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); preset = ''; hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (!k || t.tagName === 'SELECT') return; const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); sums(); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.c) { set(t.dataset.c, t.checked); return hard() }
  if (!k) return; const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number') { setTimeout(panel, 0); kick() } later() });
root.addEventListener('submit', e => { if (!('psave' in e.target.dataset)) return; e.preventDefault(); const n = $('tr-pn').value.trim(); if (!n) return say('Give the preset a name first.');
  const i = mine.findIndex(q => q.name === n), q = {name: n, p: {...P}}; if (i >= 0) mine[i] = q; else mine.push(q); saveMine(); preset = 'm' + (i >= 0 ? i : mine.length - 1); panel(); say(`Saved the preset ${n}`) });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return;
  if (d.seg) { set(d.seg, d.seg === 'stacked' ? d.val === 'true' : d.val); return hard() }
  if (d.pre) { P = clean({...DEF(), ...BUILT[d.pre]}); preset = d.pre; return hard() }
  if (d.mine) { P = clean(mine[+d.mine].p); preset = 'm' + d.mine; return hard() }
  if (d.mdel) { const i = +d.mdel, n = mine[i].name; mine.splice(i, 1); saveMine(); preset = ''; panel(); return say(`Deleted the preset ${n}`) }
  if (d.act === 'open') return $('tr-file').click(); if (d.act === 'save') return saveSvg(); if (d.act === 'lib') return toLib(); if (d.act === 'sendto') return sendOut() });
$('tr-open').onclick = () => $('tr-file').click(); $('tr-save').onclick = () => saveSvg(); $('tr-lib').onclick = () => toLib(); $('tr-send').onclick = () => sendOut();
const goto = s => { last = s; P = clean(JSON.parse(s)); preset = ''; try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };

/* ---------- opening a picture ---------- */
const OK = /^image\/(png|jpeg|webp|bmp|gif)$/;
async function openPicture(f) {
  if (!f) return; if (/\.json$/i.test(f.name)) { try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.mode !== 'string') throw 0; load(o); return say(`Opened ${f.name}`) } catch (x) { return say('That file is not a Trace settings file.') } }
  if (!OK.test(f.type)) return say('Use a PNG, JPG, WEBP, BMP or GIF picture.'); if (f.size > 30e6) return say('That picture is too big (over 30 MB).');
  try {
    const bmp = await createImageBitmap(f), k = Math.min(1, MAXSIDE / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
    if (IMG && IMG.url) URL.revokeObjectURL(IMG.url);
    IMG = {name: Library_clean(f.name), w, h, rgba: x.getImageData(0, 0, w, h).data, url: URL.createObjectURL(f), bytes: f.size};
    $('tr-in').src = IMG.url; $('tr-empty').hidden = true; panel(); say(`Opened ${IMG.name}${k < 1 ? `, scaled down to ${w} × ${h} px` : ''}`); kick(1)
  } catch (x) { console.error(x); say('That picture could not be read.') } }
const Library_clean = n => ArtLib.clean(String(n).replace(/\.(png|jpe?g|webp|bmp|gif)$/i, ''));
$('tr-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; openPicture(f) };
root.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault() });
root.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); openPicture(f) });
addEventListener('paste', e => { if (root.hidden || e.target.closest?.('input,textarea')) return; const f = [...(e.clipboardData?.files || [])].find(x => OK.test(x.type)); if (f) { e.preventDefault(); openPicture(new File([f], f.name && f.name !== 'image.png' ? f.name : 'pasted.png', {type: f.type})) } });

/* ---------- tracing ---------- */
const note = t => { const e = $('tr-notes'); e.textContent = ''; t.forEach(s => { const l = document.createElement('li'); l.textContent = s; e.append(l) }) };
function trace() {
  if (!IMG) { $('tr-empty').hidden = false; return }
  if (!worker) { try { worker = new Worker('js/trace-worker.js'); worker.onmessage = onDone; worker.onerror = ev => { busy = false; $('tr-st').textContent = 'The tracer could not start in this browser.'; console.error(ev) } } catch (e) { $('tr-st').textContent = 'The tracer could not start in this browser.'; return } }
  const id = ++runId; busy = true; $('tr-st').textContent = 'Tracing…';
  const buf = IMG.rgba.slice().buffer;
  worker.postMessage({id, w: IMG.w, h: IMG.h, buf, o: {...P}}, [buf]) }
function onDone(ev) {
  const m = ev.data; if (m.id !== runId) return; busy = false;
  if (m.error) { $('tr-st').textContent = 'This could not be traced.'; return note([m.error]) }
  OUT = {svg: m.svg, paths: m.paths, colours: m.colours, bytes: new Blob([m.svg]).size, dropped: m.dropped};
  const url = ArtLib.thumb(m.svg); $('tr-out').src = url; $('tr-wire').src = ArtLib.thumb(wire(m.svg));
  const n = []; if (!m.paths) n.push('Nothing was left to trace. Try a lower threshold, or turn off Remove the background.'); if (m.paths > 4000) n.push('That is a lot of shapes. More smoothness, fewer colours or a bigger speck size make a lighter drawing.');
  note(n); $('tr-st').textContent = m.paths ? `${m.paths} shapes, ${m.colours} colour${m.colours === 1 ? '' : 's'}, ${(OUT.bytes / 1024).toFixed(OUT.bytes < 1e4 ? 1 : 0)} KB` : 'Nothing left to show'; panel() }
const wire = svg => svg.replace(/ fill="#[0-9a-f]{6}"( fill-opacity="[\d.]+")?/gi, ' fill="none" stroke="#7a8088" stroke-width="1" vector-effect="non-scaling-stroke"');

/* ---------- zoom and pan (the big preview) ---------- */
{ const st = root.querySelector('#tr-vsvg .stage'), imgs = [...root.querySelectorAll('.stage img')]; let z = 1, x = 0, y = 0, drag = null;
  const put = () => imgs.forEach(i => i.style.transform = `translate(${x}px,${y}px) scale(${z})`);
  const view = id => { root.querySelectorAll('.v').forEach(q => q.classList.toggle('on', q.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)) };
  root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) view(v.id) }));
  root.querySelectorAll('.tabs [data-v]').forEach(b => b.addEventListener('click', () => view(b.dataset.v)));
  root.addEventListener('wheel', e => { const s = e.target.closest('.v.on .stage'); if (!s) return; e.preventDefault(); const r = s.getBoundingClientRect(), k = Math.exp(-e.deltaY * .0015), nz = Math.min(40, Math.max(.2, z * k)), px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2;
    x = px - (px - x) * nz / z; y = py - (py - y) * nz / z; z = nz; put() }, {passive: false});
  root.addEventListener('pointerdown', e => { const s = e.target.closest('.v.on .stage'); if (!s) return; drag = {id: e.pointerId, x: e.clientX - x, y: e.clientY - y}; s.setPointerCapture(e.pointerId) });
  root.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; x = e.clientX - drag.x; y = e.clientY - drag.y; put() });
  const end = e => { if (drag && e.pointerId === drag.id) drag = null }; root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  root.addEventListener('dblclick', e => { if (e.target.closest('.v.on .stage')) { z = 1; x = y = 0; put() } });
  globalThis.__traceHome = () => { z = 1; x = y = 0; put() } }

/* ---------- files and sending ---------- */
const say = t => $('tr-msg').textContent = t;
function save(name, data, type) { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], type ? {type} : {})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); say(`Saved ${name}`) } catch (e) { say('The file could not be saved here.') } }
const base = () => 'trace-' + (IMG ? IMG.name.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'picture' : 'picture');
const ready = () => { if (OUT && OUT.paths) return true; say(IMG ? 'There is nothing traced to use yet.' : 'Open a picture first.'); return false };
function saveSvg() { if (ready()) save(base() + '.svg', OUT.svg, 'image/svg+xml') }
function toLib() { if (!ready()) return; try { ArtLib.add({name: IMG.name, svg: OUT.svg, from: 'Trace'}); say(`Added ${IMG.name} to the art library`) } catch (e) { say(e.message) } }
function sendOut() { if (ready()) ArtLib.sendTo(OUT.svg, IMG.name, {from: 'trace', save: true, fromName: 'Trace'}) }
async function picture() { if (!ready()) return; const img = new Image(); img.src = ArtLib.thumb(OUT.svg); await img.decode(); const c = document.createElement('canvas'); c.width = IMG.w; c.height = IMG.h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b.arrayBuffer().then(a => save(base() + '.png', new Uint8Array(a)))) }

panel(); $('tr-empty').hidden = false;
Shell.add('trace', {base, json: () => strip(P), load, undo, redo, reset: () => { load(DEF()) }, openFile: () => $('tr-file').click(), say, save, vol: () => 0, bed: () => {}, shoot: picture,
  home() { globalThis.__traceHome() }, canvas: () => null, draw() {}});
globalThis.__trace = {open: openPicture, set: o => { P = clean({...P, ...o}); hard() }, pre: k => { P = clean({...DEF(), ...BUILT[k]}); preset = k; hard() }, BUILT: Object.keys(BUILT), get P() { return P }, get OUT() { return OUT }, get IMG() { return IMG }, get busy() { return busy }};
}
