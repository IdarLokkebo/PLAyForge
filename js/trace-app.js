/* Trace: turns a picture into an SVG. The tracer is the one from Idar's SVGVectoria (apps/vectoria, built into
   vendor/vectoria.worker.js and vendor/vectoria.settings.js): its settings, presets and slider ranges are used as they are.
   Here: controls, preview, own presets, and on to the art library or another tool. */
{
const $ = id => document.getElementById(id), root = $('tool-trace'), LS = 'playforge-trace', LP = 'playforge-trace-presets';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const V = globalThis.Vectoria, GROUPS = V.GROUPS, DEFAULT_ID = V.DEFAULT_PRESET_ID;

/* ---------- settings ---------- */
const BUILT = V.BUILTIN_PRESETS;
const DEF = () => ({...BUILT.find(p => p.id === DEFAULT_ID).settings});
const clean = o => V.sanitizeSettings(o);
const strip = p => JSON.stringify(p);
let P = DEF(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let mine = []; try { mine = (JSON.parse(localStorage.getItem(LP)) || []).filter(q => q && typeof q.name === 'string' && q.s).map(q => ({name: q.name.slice(0, 30), s: clean(q.s)})).slice(0, 40) } catch (e) {}
const saveMine = () => { try { localStorage.setItem(LP, JSON.stringify(mine)) } catch (e) {} };
let hist = [], fut = [], last = strip(P), ht = 0, tm = 0, preset = DEFAULT_ID;
const same = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
// which preset the settings are exactly, if any
const which = () => { const b = BUILT.find(p => same(p.settings, P)); if (b) return b.id; const i = mine.findIndex(q => same(q.s, P)); return i >= 0 ? 'm' + i : '' };

/* ---------- the picture and the result ---------- */
let IMG = null;      // {name, w, h (original), tw, th (traced), rgba, url, bytes}
let OUT = null;      // {svg, paths, colours, bytes, engine, ms}
const MAXSIDE = 4096;
let worker = null, runId = 0, busy = false;

/* ---------- panel ---------- */
const val = (c, v) => c.format ? c.format(v) : String(+(+v).toFixed(3));
const control = c => {
  if (c.show && !c.show(P)) return '';
  const id = 'tr-p-' + c.key, v = P[c.key], help = c.help ? `<p class="h">${esc(c.help)}</p>` : '';
  if (c.kind === 'range') return `<div class="r"><label for="${id}">${esc(c.label)}</label><span class="num"><input type="number" id="${id}" data-p="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${+(+v).toFixed(3)}"></span><input type="range" data-p="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}" aria-label="${esc(c.label)}"><small class="rv" data-rv="${c.key}">${esc(val(c, v))}</small></div>${help}`;
  if (c.kind === 'toggle') return `<label class="chk">${esc(c.label)}<input type="checkbox" data-c="${c.key}" ${v ? 'checked' : ''}></label>${help}`;
  if (c.kind === 'select') return `<label class="pick"><span>${esc(c.label)}</span><select data-s="${c.key}" id="${id}">${c.options.map(o => `<option value="${esc(o.value)}" ${o.value === v ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>${help}`;
  if (c.kind === 'color') return `<div class="r"><label for="${id}">${esc(c.label)}</label><input type="color" id="${id}" data-col="${c.key}" value="${v}"></div>${help}` };
const group = g => () => g.controls.map(control).join('');
const secs = [
  ['start', 'Picture', () => `<div class="add"><button class="wide go" data-act="open">Open a picture</button></div>${IMG ? `<p class="h live">${esc(IMG.name)}, ${IMG.w} × ${IMG.h} px</p>` : '<p class="h">Open a picture, or drop or paste one onto the preview.</p>'}`
      + `<p class="sub">Presets</p><div class="add">${BUILT.map(p => `<button data-pre="${p.id}" title="${esc(p.description || '')}" aria-pressed="${preset === p.id}">${esc(p.name)}</button>`).join('')}</div>`
      + `<p class="sub line">My presets</p>${mine.length ? `<div class="add">${mine.map((q, i) => `<span class="mp"><button data-mine="${i}" aria-pressed="${preset === 'm' + i}">${esc(q.name)}</button><button class="ib" data-mdel="${i}" aria-label="Delete ${esc(q.name)}" title="Delete">${Icon('bin')}</button></span>`).join('')}</div>` : '<p class="h">Nothing saved yet. Set the sliders and save them under a name.</p>'}`
      + `<form class="two" data-psave><input class="txt" id="tr-pn" maxlength="30" placeholder="Name this preset" aria-label="Preset name"><button class="wide">Save preset</button></form>`, () => { const b = BUILT.find(p => p.id === preset); return b ? b.name : preset ? mine[+preset.slice(1)]?.name || '' : 'Own settings' }],
  ...GROUPS.map(g => [g.id, g.title, group(g), () => g.id === 'color' ? ({color: 'Full colour', palette: `${P.colors} colours`, grayscale: 'Grey', bw: 'Black and white'}[P.colorMode]) : g.id === 'shape' ? `Smoothness ${P.smoothness}` : g.id === 'bg' ? (P.removeBg ? 'On' : 'Off') : '']),
  ['print', 'Result', () => `<ul class="fils">${OUT ? `<li><b>${OUT.paths} shapes</b><small>${OUT.colours} colour${OUT.colours === 1 ? '' : 's'}, ${esc(OUT.engine)}</small></li><li><b>${(OUT.bytes / 1024).toFixed(OUT.bytes < 1e4 ? 1 : 0)} KB</b><small>${IMG ? `picture ${(IMG.bytes / 1024).toFixed(0)} KB` : ''}</small></li>` : '<li><small>Nothing traced yet.</small></li>'}</ul>`
      + `<div class="add"><button data-act="save">Save SVG</button><button data-act="lib">Add to library</button><button data-act="sendto">Send to…</button></div><p class="h">Send to opens the SVG in another tool: Coins, Plaques, Frames, Art, Knives, Vessels, Bases or SVG 3D. It prints best when each shape is one solid colour, which is what this makes.</p>`, () => OUT ? `${OUT.paths} shapes` : '']];
const opens = Panels.open('trace-open', ['start', 'color']); opens.watch(root);
const colsOf = () => { const L = secs.map(s => s[0]), n = Panels.n, per = Math.ceil(L.length / n), o = []; for (let i = 0; i < n; i++) o.push(L.slice(i * per, (i + 1) * per)); return o.filter(c => c.length) };
const ICON = {start: 'picture', color: 'colours', shape: 'size', pre: 'layers', bg: 'picture'};
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = esc(t) } } });
function panel() {
  preset = which();
  const c = $('tr-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = colsOf().map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(ICON[id] || id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('tr-undo').disabled = !hist.length; $('tr-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) };
const kick = now => { clearTimeout(tm); tm = setTimeout(trace, now ? 0 : 350) };
const hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };
const ctl = k => GROUPS.flatMap(g => g.controls).find(c => c.key === k);

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (!k || t.tagName === 'SELECT') return; const c = ctl(k), v = parseFloat(t.value); if (!c || !Number.isFinite(v) || v < c.min || v > c.max) return;
  P[k] = v; root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); const rv = root.querySelector(`[data-rv="${k}"]`); if (rv) rv.textContent = val(c, v); preset = which(); sums(); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.c) { P[t.dataset.c] = t.checked; return hard() }
  if (t.dataset.s) { P[t.dataset.s] = t.value; return hard() }
  if (t.dataset.col) { P[t.dataset.col] = t.value; return hard() }
  if (!k) return; const c = ctl(k), v = parseFloat(t.value); if (c && Number.isFinite(v)) P[k] = Math.min(c.max, Math.max(c.min, v)); if (t.type === 'number') { setTimeout(panel, 0); kick() } later() });
root.addEventListener('submit', e => { if (!('psave' in e.target.dataset)) return; e.preventDefault(); const n = $('tr-pn').value.trim(); if (!n) return say('Give the preset a name first.');
  const i = mine.findIndex(q => q.name === n), q = {name: n, s: {...P}}; if (i >= 0) mine[i] = q; else mine.push(q); saveMine(); panel(); say(`Saved the preset ${n}`) });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.pre) { P = {...BUILT.find(p => p.id === d.pre).settings}; return hard() }
  if (d.mine) { P = clean(mine[+d.mine].s); return hard() }
  if (d.mdel) { const i = +d.mdel, n = mine[i].name; mine.splice(i, 1); saveMine(); panel(); return say(`Deleted the preset ${n}`) }
  if (d.act === 'open') return $('tr-file').click(); if (d.act === 'save') return saveSvg(); if (d.act === 'lib') return toLib(); if (d.act === 'sendto') return sendOut() });
$('tr-open').onclick = () => $('tr-file').click(); $('tr-save').onclick = () => saveSvg(); $('tr-lib').onclick = () => toLib(); $('tr-send').onclick = () => sendOut();
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };

/* ---------- opening a picture ---------- */
const OK = /^image\/(png|jpeg|webp|bmp|gif)$/;
async function openPicture(f) {
  if (!f) return; if (/\.json$/i.test(f.name)) { try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.colorMode !== 'string') throw 0; load(o); return say(`Opened ${f.name}`) } catch (x) { return say('That file is not a Trace settings file.') } }
  if (!OK.test(f.type)) return say('Use a PNG, JPG, WEBP, BMP or GIF picture.'); if (f.size > 30e6) return say('That picture is too big (over 30 MB).');
  try {
    const bmp = await createImageBitmap(f), k = Math.min(1, MAXSIDE / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(bmp, 0, 0, w, h);
    const ow = bmp.width, oh = bmp.height; bmp.close && bmp.close();
    if (IMG && IMG.url) URL.revokeObjectURL(IMG.url);
    IMG = {name: ArtLib.clean(String(f.name).replace(/\.(png|jpe?g|webp|bmp|gif)$/i, '')), w: ow, h: oh, rgba: x.getImageData(0, 0, w, h).data, tw: w, th: h, url: URL.createObjectURL(f), bytes: f.size};
    $('tr-in').src = IMG.url; $('tr-empty').hidden = true; panel(); say(`Opened ${IMG.name}`); kick(1)
  } catch (x) { console.error(x); say('That picture could not be read.') } }
$('tr-file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; openPicture(f) };
root.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault() });
root.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); openPicture(f) });
addEventListener('paste', e => { if (root.hidden || e.target.closest?.('input,textarea')) return; const f = [...(e.clipboardData?.files || [])].find(x => OK.test(x.type)); if (f) { e.preventDefault(); openPicture(new File([f], f.name && f.name !== 'image.png' ? f.name : 'pasted.png', {type: f.type})) } });

/* ---------- tracing ---------- */
const note = t => { const e = $('tr-notes'); e.textContent = ''; t.forEach(s => { const l = document.createElement('li'); l.textContent = s; e.append(l) }) };
// a trace cannot be stopped from inside, so a new one starts a fresh worker
function spawn() { if (worker) worker.terminate(); worker = new Worker('vendor/vectoria.worker.js'); worker.onmessage = onMsg; worker.onerror = ev => { busy = false; $('tr-st').textContent = 'The tracer could not start in this browser.'; console.error(ev) } }
function trace() {
  if (!IMG) { $('tr-empty').hidden = false; return }
  try { spawn() } catch (e) { $('tr-st').textContent = 'The tracer could not start in this browser.'; return }
  const id = ++runId; busy = true; $('tr-st').textContent = 'Tracing…';
  worker.postMessage({type: 'trace', id, image: {data: IMG.rgba.slice(), width: IMG.tw, height: IMG.th}, settings: {...P}, palette: {mode: 'auto'}, outWidth: IMG.w, outHeight: IMG.h}) }
function onMsg(ev) {
  const m = ev.data; if (m.id !== runId) return;
  if (m.type === 'progress') { $('tr-st').textContent = m.label + '…'; return }
  busy = false;
  if (m.type === 'error') { $('tr-st').textContent = 'This could not be traced.'; return note([m.message]) }
  const st = m.stats;
  OUT = {svg: m.svg, paths: st.paths, colours: st.colors, bytes: st.bytes, engine: st.engine, ms: st.ms};
  $('tr-out').src = ArtLib.thumb(m.svg); $('tr-wire').src = ArtLib.thumb(wire(m.svg));
  const n = []; if (m.notice) n.push(m.notice); if (!st.paths) n.push('Nothing was left to trace. Try a lower threshold, or turn off Make background transparent.'); if (st.paths > 4000) n.push('That is a lot of shapes. More smoothness, fewer colours or a bigger speckle filter make a lighter drawing.');
  note(n); $('tr-st').textContent = st.paths ? `${st.paths} shapes, ${st.colors} colour${st.colors === 1 ? '' : 's'}, ${(st.bytes / 1024).toFixed(st.bytes < 1e4 ? 1 : 0)} KB, ${st.engine}` : 'Nothing left to show'; panel() }
const wire = svg => svg.replace(/ fill="#[0-9a-f]{6}"/gi, ' fill="none" stroke="#7a8088" stroke-width="1" vector-effect="non-scaling-stroke"');

/* ---------- zoom and pan (the big preview) ---------- */
{ const imgs = [...root.querySelectorAll('.stage img')]; let z = 1, x = 0, y = 0, drag = null;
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
async function picture() { if (!ready()) return; const img = new Image(); img.src = ArtLib.thumb(OUT.svg); await img.decode(); const c = document.createElement('canvas'); c.width = IMG.tw; c.height = IMG.th; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b.arrayBuffer().then(a => save(base() + '.png', new Uint8Array(a)))) }

panel(); $('tr-empty').hidden = false;
Shell.add('trace', {base, json: () => strip(P), load, undo, redo, reset: () => { load(DEF()) }, openFile: () => $('tr-file').click(), say, save, vol: () => 0, bed: () => {}, shoot: picture,
  home() { globalThis.__traceHome() }, canvas: () => null, draw() {}});
globalThis.__trace = {open: openPicture, set: o => { P = clean({...P, ...o}); hard() }, pre: id => { P = {...BUILT.find(p => p.id === id).settings}; hard() }, BUILT: BUILT.map(p => p.id), get P() { return P }, get OUT() { return OUT }, get IMG() { return IMG }, get busy() { return busy }};
}
