/* Illusions: depth layers, moire pairs and op-art, as 3D prints or on paper. Controls, views and export. */
{
const $ = id => document.getElementById(id), root = $('tool-illusions'), LS = 'playforge-illusions';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = ILLU_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const PRE = {
  'Tunnel of squares': () => ({mode: 'op', okind: 'tunnel', rings: 12, gamma: .7, twist: 0, palname: 'Tunnel dark'}),
  'Spiral tunnel': () => ({mode: 'op', okind: 'tunnel', rings: 14, gamma: .8, twist: 70, palname: 'Neon on black'}),
  'Rainbow cube': () => ({mode: 'op', okind: 'cube', rings: 7, ink: .8, palname: 'Rainbow cube'}),
  'Checker hole': () => ({mode: 'op', okind: 'hole', rings: 9, gamma: .6, palname: 'Mono ink'}),
  'Heart in wave lines': () => ({mode: 'op', okind: 'waves', src: 'heart', pitch: 5, palname: 'Mono ink'}),
  'Heart in depth layers': () => ({mode: 'layers', src: 'heart', levels: 4, rel: 5, palname: 'Warm to cool depth'}),
  'Moire circles': () => ({mode: 'moire', mtype: 'circles', pitch: 3.5, shift: 2, reveal: 0, W: 160, H: 160, palname: 'Mono ink'}),
  'Hidden heart (moire)': () => ({mode: 'moire', mtype: 'lines', src: 'heart', pitch: 4, angle: 0, reveal: .5, W: 160, H: 160, palname: 'Blue and orange pop'})};
const palOf = n => ILLU_PALETTES[n].map(c => ({...c}));

/* [label, min, max, step, unit] */
const R = {W: ['Width', 40, 1000, 1, 'mm'], H: ['Height', 40, 1000, 1, 'mm'], cell: ['Detail: cell size', .25, 3, .05, 'mm'],
  levels: ['Steps in depth', 2, 8, 1, ''], contrast: ['Contrast', .4, 3, .05, ''],
  pitch: ['Spacing', 2, 12, .1, 'mm'], duty: ['Bar share', .25, .75, .01, ''], angle: ['Turn of plate B', 0, 20, .1, '°'], shift: ['Move the centre of plate B', 0, 12, .1, 'mm'],
  reveal: ['Hidden picture', 0, 1, .05, ''], frame: ['Frame width', 2, 12, .5, 'mm'], gap: ['Gap between plates', 1, 12, .5, 'mm'], plate: ['Plate thickness', .6, 3, .1, 'mm'],
  rings: ['Bands', 3, 30, 1, ''], twist: ['Twist', -120, 120, 1, '°'], gamma: ['Depth pull', .3, 1.5, .05, ''], ink: ['Outline width', 0, 3, .1, 'mm'],
  base: ['Plate under the art', .8, 6, .1, 'mm'], rel: ['Relief height', 0, 12, .1, 'mm'], soft: ['Softness', 0, 100, 1, '%'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const E = {mode: ['layers', 'moire', 'op'], target: ['3d', 'paper'], mtype: ['lines', 'circles', 'radial'], okind: ['tunnel', 'hole', 'cube', 'waves'], sheet: ['a4', 'a3'], src: [...Object.keys(ILLU_SAMPLES), 'image'], ncol: [0, 1, 2, 3, 4]};
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; if (!Number.isFinite(v)) return d; if (E[k]) return E[k].includes(v) ? v : d; return r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { if (k === 'img') return /^[A-Za-z0-9+/=]*$/.test(v) && v.length < 60000 ? v : ''; if (k === 'palname') return v.slice(0, 40); const o = E[k]; return o && !o.includes(v) ? d : v.slice(0, 80) }
  return v };
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (k !== 'pal') p[k] = val(k, o[k], d[k]);
  const L = Array.isArray(o.pal) ? o.pal : d.pal; p.pal = d.pal.map((c, i) => { const q = L[i] && typeof L[i] === 'object' ? L[i] : c; return {name: String(q.name || c.name).slice(0, 24), hex: hx(q.hex, c.hex)} });
  if (!p.img || p.imgw < 2 || p.imgh < 2) { p.img = ''; p.imgw = p.imgh = 0; if (p.src === 'image') p.src = 'tunnel' }
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), SG = null, X = null, tm = 0, ht = 0, swSel = -1;
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'ilp-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o) => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="il-p-${k}">${o.map(([v, l]) => `<option value="${v}" ${String(get(k)) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk">${l}<input type="checkbox" data-c="${k}" ${get(k) ? 'checked' : ''}></label>`;
const is3 = () => P.target === '3d', usesPic = () => P.mode !== 'op' || P.okind === 'waves';
const startBody = () => seg('mode', 'Kind of illusion', [['layers', 'Depth layers'], ['moire', 'Moire'], ['op', 'Op-art']]) + seg('target', 'Make it as', [['3d', '3D print'], ['paper', 'Paper print']])
  + `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>`
  + help({layers: 'A picture becomes stepped relief: the brighter a spot, the higher it stands. Each step can have its own colour, so the flat picture turns into a little landscape.',
    moire: 'Two plates of bars or rings. Stack them a few mm apart and look through: wide shimmering bands appear, and move when you move. With a hidden picture, plate B is shifted where the picture is bright, and the picture shows up when the plates are lined up.',
    op: 'Patterns that trick the eye: a tunnel, a cube, a checker hole and wave lines. Colour and spacing do the work, so the colour helper matters most here.'}[P.mode]);
const picBody = () => pick('src', 'Picture', [...Object.entries(ILLU_SAMPLES), ['image', P.img ? 'Your picture' : 'Your picture (open one)']])
  + `<div class="add"><button data-act="pic">Open a picture</button><input type="file" id="il-pic" accept="image/*,.svg" hidden></div>`
  + chk('invert', 'Swap light and dark') + sl('contrast') + (P.mode === 'layers' ? sl('levels') : '')
  + help('A photo works best when it is simple and has strong light and dark areas. It is shrunk to a small grey copy. Faces and logos read well.');
const patBody = () => P.mode === 'moire'
  ? seg('mtype', 'Pattern', [['lines', 'Lines'], ['circles', 'Rings'], ['radial', 'Spokes']]) + sl('pitch') + sl('duty') + (P.mtype === 'circles' ? sl('shift') : sl('angle')) + sl('reveal') + sl('frame') + sl('plate') + sl('gap')
    + help('Plate A is the front, plate B the back, and the spacer frame goes between them. Rings get four thin spokes so no ring floats loose. Small turns (1 to 5°) make the widest bands.')
  : seg('okind', 'Pattern', [['tunnel', 'Tunnel'], ['cube', 'Cube'], ['hole', 'Checker hole'], ['waves', 'Wave lines']])
    + (P.okind === 'waves' ? sl('pitch', 'Line spacing') : sl('rings')) + (P.okind === 'tunnel' || P.okind === 'hole' ? sl('gamma') : '') + (P.okind === 'tunnel' ? sl('twist') : '') + (P.okind !== 'waves' ? sl('ink') : '')
    + help({tunnel: 'Squares that shrink toward the middle. A twist turns it into a spiral.', cube: 'A cube seen from a corner, with bands that sink toward the middle of each face.', hole: 'A checkerboard that bends into a hole. A lower depth pull makes the hole look deeper.', waves: 'Stripes that get thicker where the picture is bright, so the picture appears from the stripes.'}[P.okind]);
const sizeBody = () => sl('W') + sl('H') + sl('cell')
  + (is3() ? chk('split', 'Split into pieces that fit the bed') + help(X && !X.empty && X.tiles ? `The art is ${P.W} × ${P.H} mm. ${X.tiles[0] * X.tiles[1] > 1 ? `It is split into ${X.tiles[0]} × ${X.tiles[1]} pieces.` : 'It fits in one piece.'}` : 'Big art is cut into equal pieces that fit your printer bed.', 1)
    : seg('sheet', 'Paper', [['a4', 'A4'], ['a3', 'A3']]) + help(X && X.pages ? `The art is ${P.W} × ${P.H} mm: ${X.pages[0]} × ${X.pages[1]} pages to tape together.` : '', 1));
const reliefBody = () => chk('flat', 'Flat: colour only, no relief') + sl('base') + sl('rel') + help('With one colour there is nothing but the relief to show the picture, so turn Flat off. With Swap by hand, relief is always used.');
const colBody = () => seg('ncol', 'Colours your printer can use', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [0, 'Swap by hand']])
  + pick('palname', 'Palette', [...Object.keys(ILLU_PALETTES).map(k => [k, k]), ['custom', 'My own']])
  + `<ul class="fils">${P.pal.map((c, i) => `<li class="${swSel === i ? 'sel' : ''}"><button data-sw="${i}" aria-expanded="${swSel === i}"><i style="background:${c.hex}"></i><b>${esc(c.name)}</b></button>${swSel === i ? `<div class="slot"><input type="color" data-swc="${i}" value="${c.hex}" aria-label="Colour"><input class="txt" data-swn="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of the colour"><button data-swf="${i}">From my filaments</button></div>` : ''}</li>`).join('')}</ul>`
  + (swSel >= 0 ? `<div class="add"><button data-sug="pop">Add a pop partner for ${esc(P.pal[swSel].name)}</button><button data-sug="depth">Make a depth ramp from ${esc(P.pal[swSel].name)}</button></div>` : help('Tap a colour to change it, pick it from your filaments, or get a matching suggestion.'))
  + sl('soft') + help('Softness blends the colours a little toward grey, which is easier on the eyes in a break room. 0 is full punch. With fewer colours than the palette, the ones that stay furthest apart are used.')
  + (X && !X.empty ? `<div class="swatchrow">${X.cols.map(c => `<span title="${esc(c.name)}"><i style="background:${c.hex}"></i>${esc(c.name)}</span>`).join('')}</div>` : '');
const secs = [
  ['start', 'Start', startBody, () => ({layers: 'Depth layers', moire: 'Moire', op: 'Op-art'}[P.mode] + (is3() ? '' : ', paper'))],
  ['picture', 'Picture', picBody, () => P.src === 'image' ? 'Your picture' : ILLU_SAMPLES[P.src], usesPic],
  ['pattern', 'Pattern', patBody, () => P.mode === 'moire' ? P.mtype : P.okind, () => P.mode !== 'layers'],
  ['size', 'Size', sizeBody, () => `${P.W} × ${P.H} mm`],
  ['relief', 'Relief', reliefBody, () => P.flat ? 'Flat' : `${P.rel} mm`, () => is3() && P.mode !== 'moire'],
  ['colours', 'Colours', colBody, () => P.ncol === 0 ? 'Swap by hand' : P.ncol + (P.ncol === 1 ? ' colour' : ' colours')],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`, () => is3()]];
const ICON = {pattern: 'shape', relief: 'layers'};
const live = () => secs.filter(s => !s[4] || s[4]());
const colsOf = () => { const L = live().map(s => s[0]), n = Panels.n, per = Math.ceil(L.length / n), o = []; for (let i = 0; i < n; i++) o.push(L.slice(i * per, (i + 1) * per)); return o.filter(c => c.length) };
const opens = Panels.open('illusions-open', ['start', 'picture', 'pattern', 'colours']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = esc(t) } } });
function whichList() { const o = []; if (X && !X.empty) { if (X.paper) X.items.forEach((it, i) => o.push(['i' + i, it.name])); else X.pieces.forEach((p, i) => o.push(['p' + i, p.name])) } return o.length ? o : [['p0', 'Art']] }
function fillWhich() { const s = $('il-which'), cur = s.value, o = whichList(); if (s._k === JSON.stringify(o)) return; s._k = JSON.stringify(o); s.innerHTML = o.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); if (o.some(q => q[0] === cur)) s.value = cur }
function panel() {
  const c = $('il-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = colsOf().map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(ICON[id] || id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); fillWhich(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps(); $('il-stl').hidden = !is3(); $('il-mf3').hidden = !is3() || inClaude; $('il-pages').hidden = is3() }
const steps = () => { $('il-undo').disabled = !hist.length; $('il-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 40) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(250, X && X.ms > 300 ? X.ms * .6 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.swc) { P.pal[+t.dataset.swc].hex = t.value; P.palname = 'custom'; kick(); later(); return }
  if (t.dataset.swn) { P.pal[+t.dataset.swn].name = t.value.slice(0, 24) || 'Colour'; P.palname = 'custom'; later(); return }
  if (!k || t.tagName === 'SELECT') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.id === 'il-pic') { const f = t.files[0]; t.value = ''; if (f) openPicture(f); return }
  if (t.dataset.swc) return panel();
  if (t.dataset.c) { set(t.dataset.c, t.checked); return hard() }
  if (t.id === 'il-which') return drawPic();
  if (!k) return;
  if (t.tagName === 'SELECT') { if (k === 'palname') { if (t.value !== 'custom') P.pal = palOf(t.value); P.palname = t.value } else if (k === 'src' && t.value === 'image' && !P.img) { $('il-pic').click(); return panel() } else set(k, k === 'ncol' ? +t.value : t.value); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number') { setTimeout(panel, 0); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.act === 'pic') return $('il-pic').click();
  if (d.sw) { swSel = swSel === +d.sw ? -1 : +d.sw; return panel() }
  if (d.swf) return Filaments.pick(f => { P.pal[+d.swf] = {name: f.name.slice(0, 24), hex: f.hex}; P.palname = 'custom'; hard() });
  if (d.sug && swSel >= 0) { const c = P.pal[swSel].hex;
    if (d.sug === 'pop') { const j = (swSel + 1) % P.pal.length; P.pal[j] = {name: 'Pop partner', hex: ILLU_SUGGEST.pop(c)} } else ILLU_SUGGEST.depth(c, P.pal.length).forEach((h, i) => P.pal[i] = {name: `Depth ${i + 1}`, hex: h});
    P.palname = 'custom'; return hard() }
  if (d.seg === 'ncol') { set('ncol', +d.val); return hard() }
  if (d.seg === 'target') { const paper = d.val === 'paper'; set('target', d.val); set('cell', paper ? .3 : 1); if (paper && P.W > 297) { P.W = Math.min(P.W, 420) } return hard() }
  if (d.seg) { set(d.seg, d.val); return hard() }
  if (d.pre) { const keep = {target: P.target, ncol: P.ncol, bedX: P.bedX, bedY: P.bedY, layer: P.layer, cell: P.cell, img: P.img, imgw: P.imgw, imgh: P.imgh}, o = PRE[d.pre](), pal = o.palname ? {pal: palOf(o.palname)} : {};
    return load({...DEF(), ...keep, ...o, ...pal, src: o.src || 'tunnel'}) } });
$('il-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.mode !== 'string') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not an illusion design.') } };
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); ask(); requestAnimationFrame(drawPic) }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- your own picture: shrunk to a small grey copy ---------- */
function openPicture(f) {
  if (f.size > 12e6) return say('That picture is too big.');
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => { try {
      const w0 = im.naturalWidth || 300, h0 = im.naturalHeight || 300, s = Math.min(1, 160 / Math.max(w0, h0)), w = Math.max(2, Math.round(w0 * s)), h = Math.max(2, Math.round(h0 * s)), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h);
      for (let i = 0; i < a.length; i++) a[i] = Math.round(.299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]);
      let lo = 255, hi = 0; a.forEach(v => { if (v < lo) lo = v; if (v > hi) hi = v }); if (hi - lo > 20) for (let i = 0; i < a.length; i++) a[i] = Math.round((a[i] - lo) / (hi - lo) * 255);
      let bin = ''; for (let i = 0; i < a.length; i += 8192) bin += String.fromCharCode.apply(null, a.subarray(i, i + 8192));
      P.img = btoa(bin); P.imgw = w; P.imgh = h; P.src = 'image'; P.H = Math.min(R.H[2], Math.max(R.H[1], Math.round(P.W * h / w))); hard(); say(`Using ${f.name}`)
    } catch (e) { say('That picture could not be read.') } URL.revokeObjectURL(url) };
  im.onerror = () => { URL.revokeObjectURL(url); say('That is not a picture this browser can open.') }; im.src = url }
ArtLib.target('illusions', 'Illusions', 'Uses it as the picture for depth layers, wave lines or a hidden moire picture', (s, n) => { if (P.mode === 'op' && P.okind !== 'waves') { P.mode = 'layers'; panel() } ArtLib.feed($('il-pic'), s, n) });

/* ---------- 3D ---------- */
const host = $('il-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => ask());
const all = new THREE.Group(); scene.add(all);
let yaw = -.4, pit = 1.0, zoom = 1, raf = 0, junk = [], span = [0, 0, 0];
/* the pieces lie side by side in a row or grid, a small gap apart */
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = [];
  const ps = X.pieces, gap = 8, byItem = new Map(); ps.forEach(p => { if (!byItem.has(p.item)) byItem.set(p.item, []); byItem.get(p.item).push(p) });
  let y = 0, wmax = 0, hmax = 0;
  const rows = [...byItem.values()].map(L => { const w = L.reduce((a, p) => a + p.w, 0) + gap * (L.length - 1), d = Math.max(...L.map(p => p.d)); return {L, w, d} }), D = rows.reduce((a, r) => a + r.d, 0) + gap * (rows.length - 1); y = -D / 2;
  rows.forEach(r => { let x = -r.w / 2; r.L.forEach(p => { p.parts.forEach(q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.tris, 3)); g.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .05, side: THREE.DoubleSide, color: q.hex}); Finish.apply(m, 'matte', [.6, .04, 0]); junk.push(g, m); const me = new THREE.Mesh(g, m); me.position.set(x + p.w / 2, y + r.d / 2, 0); all.add(me) });
      x += p.w + gap; hmax = Math.max(hmax, p.h) }); y += r.d + gap; wmax = Math.max(wmax, r.w) });
  span = [wmax, D, hmax]; all.position.set(0, 0, -hmax / 2) }
function render() { raf = 0; if (!ren || !X || X.empty || X.paper) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(span[0], span[1], 12) / 2 * .95, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }
new ResizeObserver(() => { render(); drawPic() }).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { ask(); drawPic() } });

/* ---------- the picture view: what it looks like from the front ---------- */
const cv = $('il-pic-cv');
function drawPic() {
  if (!X || X.empty) return; const box = cv.parentNode, w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  const sel = $('il-which').value || 'p0', ii = X.paper ? +sel.slice(1) || 0 : Math.max(0, X.items.findIndex(q => X.pieces[+sel.slice(1)] && q.name === X.pieces[+sel.slice(1)].item)), it = X.items[ii >= 0 ? ii : 0];
  const s = Math.min((w - 24) / it.nx, (h - 60) / it.ny), dpr = Math.min(2, devicePixelRatio || 1); cv.style.width = it.nx * s + 'px'; cv.style.height = it.ny * s + 'px'; cv.width = Math.max(1, Math.round(it.nx * s * dpr)); cv.height = Math.max(1, Math.round(it.ny * s * dpr));
  // the grid is painted at its own size and then scaled up without smoothing, so the cells stay crisp and no seams show
  const off = document.createElement('canvas'); off.width = it.nx; off.height = it.ny; const og = off.getContext('2d'), im = og.createImageData(it.nx, it.ny), rgbs = X.cols.map(c => [1, 3, 5].map(i => parseInt(c.hex.slice(i, i + 2), 16)));
  for (let q = 0; q < it.slot.length; q++) { const sl = it.slot[q], o = q * 4; if (sl === 255) { im.data[o] = im.data[o + 1] = im.data[o + 2] = 255 } else { const c = rgbs[Math.min(sl, rgbs.length - 1)]; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2] } im.data[o + 3] = 255 }
  og.putImageData(im, 0, 0); const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(off, 0, 0, cv.width, cv.height) }

/* ---------- build ---------- */
const notesOf = n => { const e = $('il-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { const t0 = performance.now();
  try { X = IlluGeom.build(P) } catch (e) { console.error(e); X = null; $('il-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0; X.ok = true;
  if (X.empty) { all.clear(); render(); $('il-st').textContent = 'Nothing to show'; Shell.tell('illusions'); panel(); notesOf(X.notes); return }
  if (!X.paper) { scene3(); ask() }
  const tab = root.querySelector(`.tabs [data-v="${X.paper ? 'il-vpic' : 'il-v3d'}"]`); if (tab && root._lastTarget !== P.target) { root._lastTarget = P.target; tab.click() }
  drawPic(); $('il-st').textContent = X.paper ? X.dims : `${X.dims}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('illusions'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('il-mf3').hidden = false;
const say = t => $('il-msg').textContent = t;
async function save(name, data, type) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], type ? {type} : {})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const base = () => `illusion-${P.mode === 'op' ? P.okind : P.mode}`;
const ascii = s => s.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const pieceOf = w => X && !X.empty && !X.paper ? X.pieces[+(w || $('il-which').value).slice(1)] || X.pieces[0] : null;
const listOf = p => p.parts.map((q, i) => ({slot: i, name: ascii(q.name) || 'colour', rgb: rgb(q.hex), tris: q.tris, list: [q.tris], file: ascii(q.name)}));
async function outStl() { clearTimeout(tm); rebuild(); const p = pieceOf(); if (!p) return; const L = listOf(p);
  for (let i = 0; i < L.length; i++) { await save(`${base()}-${ascii(p.name)}${L.length > 1 ? '-' + L[i].file : ''}.stl`, SG.stl([L[i]])); if (i < L.length - 1) await new Promise(r => setTimeout(r, 350)) }
  if (L.length > 1) say(`Saved ${L.length} STL files, one per colour. Load them together in the slicer and give each its filament.`) }
function out3mf() { clearTimeout(tm); rebuild(); const p = pieceOf(); if (!p) return; save(`${base()}-${ascii(p.name)}.3mf`, SG.mf3(listOf(p), [P.bedX, P.bedY])) }
$('il-stl').onclick = outStl; $('il-mf3').onclick = out3mf;

/* paper: true size pages, taped together, with corner marks */
function paperDoc(which) {
  if (!X || !X.paper) return null; const A3 = P.sheet === 'a3', PW = A3 ? 297 : 210, PH = A3 ? 420 : 297, M = 10, uw = PW - 2 * M, uh = PH - 2 * M - 4, cols = Math.ceil(P.W / uw - 1e-6), rows = Math.ceil(P.H / uh - 1e-6);
  const pages = [], its = which == null ? X.items : [X.items[which]], c = X.cell;
  for (const it of its) { const R = IlluGeom.runs(it);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const x0 = q * uw, y0 = r * uh, rects = [];
      for (const [j, i0, i1, s] of R) { const ya = j * c, xa = i0 * c, xb = i1 * c; if (ya + c < y0 || ya > y0 + uh || xb < x0 || xa > x0 + uw) continue; rects.push(`<rect x="${xa.toFixed(2)}" y="${ya.toFixed(2)}" width="${(xb - xa + .02).toFixed(2)}" height="${(c + .02).toFixed(2)}" fill="${X.cols[Math.min(s, X.cols.length - 1)].hex}"/>`) }
      const mk = (x, y, dx, dy) => `<path d="M${x} ${y + dy * 5}V${y}H${x + dx * 5}" fill="none" stroke="#000" stroke-width=".25"/>`, label = `${esc(it.name)}${cols * rows > 1 ? `, page ${q + 1}/${cols} across, ${r + 1}/${rows} down` : ''}. Print at 100%.`;
      pages.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}mm" height="${PH}mm" viewBox="0 0 ${PW} ${PH}" font-family="sans-serif"><rect width="${PW}" height="${PH}" fill="#fff"/><defs><clipPath id="c"><rect x="${M}" y="${M}" width="${Math.min(uw, P.W - x0)}" height="${Math.min(uh, P.H - y0)}"/></clipPath></defs><g clip-path="url(#c)"><g transform="translate(${M - x0} ${M - y0})">${rects.join('')}</g></g>`
        + mk(M - 3, M - 3, 1, 1) + mk(PW - M + 3, M - 3, -1, 1) + mk(M - 3, PH - M - 1, 1, -1).replace(`V${PH - M - 1}`, `V${PH - M - 1}`) + mk(PW - M + 3, PH - M - 1, -1, -1) + `<text x="${M}" y="${PH - 5}" font-size="3">${label}</text></svg>`) } }
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(base())}, to print</title><style>@page{size:${A3 ? 'A3' : 'A4'};margin:0}body{margin:0;background:#888}.pg{width:${PW}mm;height:${PH}mm;overflow:hidden;page-break-after:always;margin:0 auto 8px;background:#fff}svg{display:block}@media print{body{background:#fff}.pg{margin:0}}</style></head><body>${pages.map(s => `<div class="pg">${s}</div>`).join('')}</body></html>` }
$('il-pages').onclick = () => { clearTimeout(tm); rebuild(); const sel = $('il-which').value || 'i0', h = paperDoc(X && X.items.length > 1 ? +sel.slice(1) : null); if (!h) return say('There is nothing to print yet.'); save(`${base()}-print-at-true-size.html`, h, 'text/html') };
$('il-png').onclick = () => { drawPic(); if (!cv.width) return say('There is no picture yet.'); if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.'); cv.toBlob(b => b && save(`${base()}.png`, b)) };

panel();
Shell.add('illusions', {base, json: () => strip(P), load, undo, redo, reset: () => load({...DEF(), img: P.img, imgw: P.imgw, imgh: P.imgh}), openFile: () => $('il-file').click(), say, save, vol: () => X && !X.empty ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { yaw = -.4; pit = 1.0; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); panel(); rebuild() })
  .catch(e => { console.error(e); $('il-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__illu = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), DEF, paper: w => paperDoc(w),
  stl: w => { const p = pieceOf(w); return p ? listOf(p).map(l => [...SG.stl([l])].length) : [] }, get P() { return P }, get X() { return X }};
}
