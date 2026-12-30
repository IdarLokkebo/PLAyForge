/* Bead maker: pegboards and stencils for ironing beads, and a colour map of the pattern. Controls, views and export. */
{
const $ = id => document.getElementById(id), root = $('tool-beads'), LS = 'bead-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = BEAD_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const PRE = {
  'Rose from above, mini beads': () => ({pattern: 'front', n: 30}),
  'Rose full bloom from above': () => ({pattern: 'front2', n: 40}),
  'Rose bud from the side': () => ({pattern: 'bud', n: 28}),
  'Rose from the side, mini beads': () => ({pattern: 'side', n: 24}),
  'Rose from above, midi beads': () => ({pattern: 'front', n: 21, bead: 'midi', ...BEAD_SIZES.midi, edge: 2, cr: 4}),
  'Round board, rose from above': () => ({pattern: 'front', n: 28, grid: 'circular', outline: 'round'}),
  'Six pointed star, offset rows': () => ({pattern: 'front', n: 24, grid: 'offset', outline: 'star', points: 6}),
  'Offset pegs, cut to the rose': () => ({pattern: 'side', n: 24, grid: 'offset', outline: 'shape'})};

/* [label, min, max, step, unit] */
const R = {n: ['Beads across the pattern', 8, 90, 1, ''], pitch: ['Distance between pegs', 1.5, 8, .05, 'mm'], bd: ['Bead width', 1.5, 8, .05, 'mm'], bh: ['Bead height', 1.5, 8, .1, 'mm'],
  pd: ['Peg width', .6, 5, .05, 'mm'], ph: ['Peg height', .8, 8, .1, 'mm'], points: ['Points on the star', 5, 6, 1, ''], taper: ['Peg taper', 0, .5, .01, ''], plate: ['Board thickness', .8, 4, .1, 'mm'], edge: ['Border outside the beads', .4, 6, .1, 'mm'],
  cr: ['Round the corners', 0, 10, .5, 'mm'], margin: ['Empty pegs round the pattern', 0, 8, 1, ''], bx: ['Pegs across', 3, 80, 1, ''], by: ['Pegs down', 3, 80, 1, ''], rings: ['Rings of pegs', 2, 40, 1, ''],
  st: ['Stencil thickness', .4, 2, .05, 'mm'], play: ['Play round a bead', 0, 1, .05, 'mm'], pclr: ['Play round a peg', 0, 1, .05, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const MATS = Object.entries(BEAD_MATERIALS).map(([k, m]) => [k, m[0]]);
const E = {material: MATS, pattern: Object.entries(BEAD_PATTERNS).map(([k, v]) => [k, v.name]), grid: ['square', 'offset', 'circular'].map(k => [k]), outline: ['box', 'round', 'hex', 'star', 'shape'].map(k => [k]),
  size: ['fit', 'set'].map(k => [k]), paper: [['a4', 'A4'], ['letter', 'Letter']], bead: ['mini', 'midi', 'own'].map(k => [k])};
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; return !Number.isFinite(v) ? d : r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.some(q => q[0] === v) ? d : v.slice(0, 80) }
  return v };
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (k !== 'colors' && k !== 'plate_c' && k !== 'image') p[k] = val(k, o[k], d[k]);
  const c = o.plate_c && typeof o.plate_c === 'object' ? o.plate_c : d.plate_c;
  p.plate_c = {name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, '#e6e0d2'), finish: Finish.clean(c.finish, c.name)};
  p.colors = d.colors.map((q, i) => { const s = Array.isArray(o.colors) && o.colors[i] || q; return {name: String(s.name || q.name).slice(0, 24), hex: hx(s.hex, q.hex)} });
  const im = Array.isArray(o.image) ? o.image.slice(0, 96).map(r => String(r).slice(0, 96).replace(/[^.1-8]/g, '.')) : [], w = im[0] ? im[0].length : 0;
  p.image = w && im.every(r => r.length === w) ? im : [];
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, SG = null, X = null, tm = 0, ht = 0, colSel = false, showing = 'beads', stCache = null;
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'bdp-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="bd-p-${k}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o) => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const mat = () => BEAD_MATERIALS[P.material] || BEAD_MATERIALS.abs;
const heat = () => mat()[2] === 'no' ? `<p class="h live" role="alert"><b>${mat()[0]} will not work.</b> It softens at about ${mat()[1]} °C, and ironing beads melt at roughly 130 to 160 °C. Print the board and stencils in ABS, ASA or something hotter.</p>`
  : help(`Ironing beads melt at roughly 130 to 160 °C, so <b>never print the board or stencils in PLA</b>, and PETG is too soft as well. ${mat()[0]} softens at about ${mat()[1]} °C.`, 1);
const colList = () => { const n = X && !X.empty ? X.counts : null;
  return `<ul class="fils">${P.colors.map((c, i) => n && !n[i + 1] ? '' : `<li><div class="slot" style="display:flex;gap:8px;align-items:center;padding:3px 0"><input type="color" data-col="${i}" value="${c.hex}" aria-label="Colour ${i + 1}"><input class="txt" data-cname="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of colour ${i + 1}" style="flex:1;min-width:0"><b>${n ? n[i + 1] : ''}</b></div></li>`).join('')}</ul>` + (n ? help(`${X.beads} beads in all. Buy a few more of each colour.`, 1) : '') };
const patternBody = () => pick('pattern', 'Pattern', E.pattern) + (P.pattern === 'image' ? `<div class="add"><button data-act="pic">Open a picture</button><input type="file" id="bd-pic" accept="image/*" hidden></div>` + help(P.image.length ? `Using a picture ${P.image[0].length} × ${P.image.length} beads.` : 'Open pixel art, one pixel becomes one bead and see-through pixels stay empty. Colours are matched to your bead colours. Small pictures up to 64 pixels are used as they are. Bigger ones, such as photos, are shrunk to the number of beads across below, and need a high count (60 or more) to be recognisable.') + sl('n') : sl('n') + (P.n < 30 && /^(front|front2|side|bud)$/.test(P.pattern) ? help('The roses look best from about 30 beads across. Below that they get hard to read, so the smallest sizes use hand drawn pixel art.') : '')) + chk('mirror', 'Mirror the pattern')
  + help('Beads across is the width of the pattern. More beads give more detail but a bigger board. Mirror it when the side that faces up while you iron ends up facing down.') + (X && !X.empty ? help(`The pattern is ${(X.patW).toFixed(0)} × ${(X.patH).toFixed(0)} mm when it is done.`, 1) : '');
const beadBody = () => seg('bead', 'Bead size', [['mini', 'Mini 2.6'], ['midi', 'Midi 5'], ['own', 'Own']]) + sl('pitch') + sl('bd') + sl('bh') + sl('pd') + sl('ph') + sl('taper')
  + help('Measure your own boards and beads: brands differ a little. Mini beads sit 2.6 mm apart, midi 5 mm. The peg should be a little thinner than the hole in the bead.');
const boardBody = () => seg('grid', 'Pegs', [['square', 'Square'], ['offset', 'Offset rows'], ['circular', 'Round rings']])
  + help(P.grid === 'square' ? 'Pegs in straight rows and columns, like most square boards.' : P.grid === 'offset' ? 'Every other row sits half a peg to the side, so the beads pack like honeycomb. The pattern is squashed a little in height, because the rows are closer.' : 'Pegs in rings round a middle peg, like the round boards. Rings step one peg out each time.')
  + seg('outline', 'Board shape', [['box', 'Rectangle'], ['round', 'Circle'], ['hex', 'Hexagon'], ['star', 'Star'], ['shape', 'Cut to pattern']])
  + (P.outline === 'star' ? sl('points') + help('Choosing the star switches square pegs to offset rows, like the star boards. You can switch back.') : '') + (P.outline === 'shape' ? help('The board follows the pattern and has pegs only where there are beads. The stencils then cover only those pegs.') : '')
  + seg('size', 'Board size', [['fit', 'Fit the pattern'], ['set', 'Set by hand']])
  + (P.size === 'fit' ? (P.outline === 'shape' ? '' : sl('margin')) : P.outline === 'box' ? sl('bx') + sl('by') : sl('rings') + help(P.outline === 'star' ? 'Pegs from the middle to the tips of the star.' : 'Pegs from the middle peg to the edge.'))
  + sl('plate') + sl('edge') + (P.outline === 'box' ? sl('cr') : '');
const stencilBody = () => sl('st') + sl('play') + sl('pclr') + help('A stencil lies on the board with the pegs through snug holes. Where a colour goes, the stencil is open, so you drop the beads in and then lift the stencil straight up over them. Pick the stencil under Export to see it in 3D.');
const matBody = () => pick('material', 'Material', MATS) + heat() + help('Print the board flat, pegs up. A brim helps against warping. Let it cool flat after ironing.')
  + `<ul class="fils"><li class="${colSel ? 'sel' : ''}"><button data-cs="1" aria-expanded="${colSel}"><i style="background:${P.plate_c.hex}"></i><b>${esc(P.plate_c.name)}</b><small>${P.plate_c.finish === 'basic' ? '' : Finish.label(P.plate_c.finish)}</small></button>${colSel ? `<div class="slot"><input type="color" data-pc="1" value="${P.plate_c.hex}" aria-label="Colour"><input class="txt" data-pname="1" maxlength="24" value="${esc(P.plate_c.name)}" aria-label="Name of the colour"><select class="txt fin" data-pfin="1" aria-label="Finish">${Finish.options(P.plate_c.finish)}</select><button data-fil="1">From my filaments</button></div>` : ''}</li></ul>`;
const paperBody = () => pick('paper', 'Paper', E.paper) + chk('dots', 'Show the empty pegs as small dots')
  + help('Prints the pattern at true size, so every bead is exactly as far from the next as the pegs are. Tape the pages to the back of a see-through board and place the beads by looking down through it. Large patterns are cut into pages with corner marks. The first page has a test square: it must measure 50 mm, or the printer scaled the page.')
  + `<div class="add"><button data-act="paper">Save the pages to print</button></div>` + help('Open the saved file and print it from the browser at 100% (no "fit to page"). The pattern is not mirrored: you look at the printed side through the board.');
const secs = [
  ['start', 'Start', () => `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>` + heat(), () => ''],
  ['pattern', 'Pattern', patternBody, () => `${BEAD_PATTERNS[P.pattern].name.split(',')[0]}, ${P.n} across`],
  ['colours', 'Bead colours', colList, () => X && !X.empty ? `${X.beads} beads` : ''],
  ['beads', 'Beads and pegs', beadBody, () => P.bead === 'own' ? `${P.pitch} mm pitch` : P.bead === 'mini' ? 'Mini 2.6 mm' : 'Midi 5 mm'],
  ['board', 'Board', boardBody, () => `${{square: 'Square', offset: 'Offset', circular: 'Round'}[P.grid]} pegs`],
  ['paper', 'Print on paper', paperBody, () => P.paper === 'letter' ? 'Letter' : 'A4'],
  ['stencil', 'Stencils', stencilBody, () => `${P.st} mm`],
  ['material', 'Material', matBody, () => mat()[0]],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`]];
const COLS = {1: [['start', 'pattern', 'colours', 'beads', 'board', 'stencil', 'paper', 'material', 'printer']], 2: [['start', 'pattern', 'colours', 'beads'], ['board', 'stencil', 'paper', 'material', 'printer']], 3: [['start', 'pattern', 'colours'], ['beads', 'board', 'stencil'], ['material', 'printer']]};
const opens = Panels.open('bead-maker-open', ['start', 'pattern']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function whichList() { const o = [['board', 'Board']]; if (X && !X.empty) { o.push(['s0', 'Stencil, all colours']); X.counts.forEach((k, c) => { if (c && k) o.push(['s' + c, `Stencil, ${P.colors[c - 1].name}`]) }) } return o }
function fillWhich() { const s = $('bd-which'), cur = s.value, o = whichList(); if (s._k === JSON.stringify(o)) return; s._k = JSON.stringify(o); s.innerHTML = o.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); if (o.some(q => q[0] === cur)) s.value = cur }
function panel() {
  const c = $('bd-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); fillWhich(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('bd-undo').disabled = !hist.length; $('bd-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(200, X && X.ms > 300 ? X.ms * .6 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[+t.dataset.col].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[+t.dataset.cname].name = t.value || 'Colour'; later(); return }
  if (t.dataset.pc) { P.plate_c.hex = t.value; paint(); later(); return }
  if (t.dataset.pname) { P.plate_c.name = t.value || 'Colour'; later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); if (['pitch', 'bd', 'bh', 'pd', 'ph'].includes(k) && P.bead !== 'own') { P.bead = 'own'; panel() }
  root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col || t.dataset.pc) return panel();
  if (t.dataset.pfin) { P.plate_c.finish = t.value; paint(); commit(); return }
  if (t.id === 'bd-which') return showWhich();
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else if (t.type === 'checkbox') { set(k, t.checked); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number') { panel(); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.show) { showing = d.show; if (showing === 'stencil' && $('bd-which').value === 'board') $('bd-which').value = 's0'; return refresh() }
  if (d.act === 'paper') return savePaper();
  if (d.act === 'pic') return $('bd-pic').click();
  if (d.cs) { colSel = !colSel; return panel() }
  if (d.seg === 'bead') { if (d.val !== 'own') Object.assign(P, BEAD_SIZES[d.val]); P.bead = d.val; return hard() }
  if (d.seg) { set(d.seg, d.val); if (d.seg === 'outline' && d.val === 'star' && P.grid === 'square') P.grid = 'offset'; return hard() }
  if (d.fil) return Filaments.pick(f => { P.plate_c = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), plate_c: P.plate_c, colors: P.colors, bedX: P.bedX, bedY: P.bedY, layer: P.layer, material: P.material}) });
/* A picture becomes a bead map: one pixel is one bead up to 64 pixels, bigger pictures are shrunk to P.n beads across. */
const rgbOf = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
async function openPicture(f) {
  const url = URL.createObjectURL(f); try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url });
    let w = im.naturalWidth, h = im.naturalHeight; if (!w || !h) throw 0;
    const small = Math.max(w, h) <= 64, s = small ? 1 : P.n / w; w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
    if (w > 96 || h > 96) throw 1;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d', {willReadFrequently: true}); cx.imageSmoothingEnabled = !small; cx.drawImage(im, 0, 0, w, h);
    const px = cx.getImageData(0, 0, w, h).data, pal = P.colors.map(c => rgbOf(c.hex)), rows = [];
    for (let j = 0; j < h; j++) { let r = ''; for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; if (px[k + 3] < 128) { r += '.'; continue }
      let b = 0, bd = 1e12; pal.forEach((c, q) => { const d = 2 * (c[0] - px[k]) ** 2 + 4 * (c[1] - px[k + 1]) ** 2 + 3 * (c[2] - px[k + 2]) ** 2; if (d < bd) { bd = d; b = q } }); r += b + 1 } rows.push(r) }
    if (!rows.some(r => /[1-8]/.test(r))) throw 2;
    P.pattern = 'image'; P.image = rows; hard(); say(small ? `Picture used as it is: ${w} × ${h} beads.` : `Picture shrunk to ${w} × ${h} beads. Photos need a high bead count.`)
  } catch (x) { say(x === 1 ? 'That picture would need more than 96 beads across. Lower the beads across.' : x === 2 ? 'The picture has no visible pixels.' : 'That picture could not be opened.') } finally { URL.revokeObjectURL(url) } }
root.addEventListener('change', e => { const t = e.target; if (t.id === 'bd-pic') { const f = t.files[0]; t.value = ''; if (f) openPicture(f) } });
$('bd-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.pattern !== 'string') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a bead design.') } };
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('bd-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = -.4, pit = .85, zoom = 1, raf = 0, an = 0, junk = [], mats = [], part = null;
const tint = () => { hemi.intensity = 1.3; mats.forEach(m => { const c = P.plate_c; m.color.set(c.hex); Finish.apply(m, c.finish, [.5, .05, 0]) }) };
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  const tr = showing === 'stencil' && part ? part : X.board, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tr, 3)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .05, side: THREE.DoubleSide}); mats.push(m); junk.push(g, m); all.add(new THREE.Mesh(g, m));
  if (showing === 'beads') { const bg = new THREE.CylinderGeometry(P.bd / 2 * .97, P.bd / 2 * .97, P.bh, 16, 1); bg.rotateX(Math.PI / 2); const bm = new THREE.MeshStandardMaterial({roughness: .35, metalness: 0}), q = X.pegs.filter(p => p.c > 0), im = new THREE.InstancedMesh(bg, bm, q.length), mx = new THREE.Matrix4(), col = new THREE.Color();
    q.forEach((p, i) => { mx.makeTranslation(p.x, p.y, P.plate + P.bh / 2); im.setMatrixAt(i, mx); im.setColorAt(i, col.set(P.colors[p.c - 1].hex)) }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; junk.push(bg, bm); all.add(im) }
  all.position.set(-(X.bb.min[0] + X.bb.max[0]) / 2, -(X.bb.min[1] + X.bb.max[1]) / 2, -(P.plate + P.ph) / 2); tint() }
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(X.bb.max[0] - X.bb.min[0], X.bb.max[1] - X.bb.min[1], 12) / 2 * .95, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }
// what the 3D view shows: the board with beads, the bare board, or the stencil picked under Export
function refresh() { root.querySelectorAll('[data-show]').forEach(b => b.setAttribute('aria-pressed', b.dataset.show === showing));
  if (X && !X.empty) { part = showing === 'stencil' ? stencilTris($('bd-which').value) : null; scene3(); ask() } }
function showWhich() { showing = $('bd-which').value === 'board' ? (showing === 'stencil' ? 'beads' : showing) : 'stencil'; refresh() }
function stencilTris(w) { const c = +w.slice(1), key = strip(P) + '|' + c; if (stCache && stCache.key === key) return stCache.t; const t = G.stencil(P, c); stCache = {key, t}; return t }

/* ---------- the colour map ---------- */
const dark = h => { const n = parseInt(h.slice(1), 16); return `rgb(${(n >> 16 & 255) * .55 | 0},${(n >> 8 & 255) * .55 | 0},${(n & 255) * .55 | 0})` };
function mapSvg(legend) {
  if (!X || X.empty) return null; const p = P.pitch, q = X.pegs; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const a of q) { x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y) }
  const pad = p * 1.2, w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad, fs = Math.max(p * 1.5, w / 34), used = X.counts.map((k, c) => k && c ? c : 0).filter(Boolean), lh = legend ? (used.length + 3) * fs * 1.7 : 0;
  let o = q.map(a => a.c ? `<circle cx="${(a.x - x0 + pad).toFixed(2)}" cy="${(y1 - a.y + pad).toFixed(2)}" r="${(P.bd / 2 * .94).toFixed(2)}" fill="${P.colors[a.c - 1].hex}" stroke="${dark(P.colors[a.c - 1].hex)}" stroke-width="${(p * .05).toFixed(2)}"/>`
    : `<circle cx="${(a.x - x0 + pad).toFixed(2)}" cy="${(y1 - a.y + pad).toFixed(2)}" r="${(p * .09).toFixed(2)}" fill="#8a8f98" fill-opacity=".6"/>`).join('');
  if (legend) { let y = h + fs * 1.6; o += `<text x="${pad}" y="${y}" font-size="${fs * 1.2}" font-family="sans-serif" font-weight="700">${esc(BEAD_PATTERNS[P.pattern].name)}, ${X.mapN || P.n} beads across</text>`;
    for (const c of used) { y += fs * 1.7; o += `<circle cx="${pad + fs * .5}" cy="${y - fs * .35}" r="${fs * .45}" fill="${P.colors[c - 1].hex}" stroke="${dark(P.colors[c - 1].hex)}" stroke-width="${fs * .06}"/><text x="${pad + fs * 1.4}" y="${y}" font-size="${fs}" font-family="sans-serif">${esc(P.colors[c - 1].name)}: ${X.counts[c]}</text>` }
    y += fs * 1.7; o += `<text x="${pad}" y="${y}" font-size="${fs}" font-family="sans-serif" font-weight="700">Total: ${X.beads} beads${P.mirror ? ' (mirrored)' : ''}</text>` }
  return {vb: `0 0 ${w.toFixed(2)} ${(h + lh).toFixed(2)}`, w, h: h + lh, body: o} }
function draw2d() { const el = $('bd-gpat'), m = mapSvg(false); if (!m || root.hidden) return; el.setAttribute('viewBox', m.vb); el.innerHTML = m.body }
const paint = () => { tint(); draw2d(); ask() };
new ResizeObserver(() => { draw2d(); render() }).observe(host.parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });

/* ---------- build ---------- */
const notesOf = n => { const e = $('bd-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now(); stCache = null;
  try { X = G.build(P) } catch (e) { console.error(e); X = null; $('bd-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); $('bd-gpat').innerHTML = ''; render(); $('bd-st').textContent = 'Nothing to show'; Shell.tell('beads'); panel(); notesOf(X.notes); return }
  refresh();
  draw2d(); render();
  $('bd-st').textContent = `${X.dims}, ${X.beads} beads, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('beads'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('bd-mf3').hidden = false;
const say = t => $('bd-msg').textContent = t;
async function save(name, data, type) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], type ? {type} : {})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `beads-${P.pattern}-${P.n}-${P.grid}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function onPlate() { const w = $('bd-which').value, c = w === 'board' ? -1 : +w.slice(1), t = c < 0 ? X.board : stencilTris(w);
  return [{slot: 0, name: ascii(P.plate_c.name), rgb: rgb(P.plate_c.hex), tris: t, list: [t], file: c < 0 ? '' : c ? '-' + ascii(P.colors[c - 1].name).toLowerCase().replace(/ /g, '-') : '-all-colours'}] }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const L = onPlate(), b = base() + (L[0].file ? '-stencil' + L[0].file : '-board');
  if (ext === 'stl') save(b + '.stl', SG.stl(L)); else if (ext === 'step') save(b + '.step', SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'Beads', .06, .9999999, 2e-4)); else save(b + '.3mf', SG.mf3(L, [P.bedX, P.bedY])) }
$('bd-stl').onclick = () => out('stl'); $('bd-step').onclick = () => out('step'); $('bd-mf3').onclick = () => out('3mf');
$('bd-svg').onclick = () => { const m = mapSvg(true); if (!m) return say('There is no pattern yet.');
  save(base() + '-colour-map.svg', `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="${m.vb}" width="${(m.w * 4).toFixed(0)}" height="${(m.h * 4).toFixed(0)}"><rect width="100%" height="100%" fill="#fff"/>${m.body}</svg>`, 'image/svg+xml') };

/* ---------- printing on paper, at true size ---------- */
function paperDoc() {
  if (!X || X.empty) return null; const p = P.pitch, [PW, PH] = P.paper === 'letter' ? [215.9, 279.4] : [210, 297], M = 10, HD = 9, uw = PW - 2 * M, uh = PH - 2 * M - HD;
  const q = X.pegs.filter(a => a.c || P.dots); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const a of q) { x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y) }
  x0 -= p / 2; x1 += p / 2; y0 -= p / 2; y1 += p / 2; const rw = x1 - x0, rh = y1 - y0, cols = Math.ceil(rw / uw - 1e-6), rows = Math.ceil(rh / uh - 1e-6), name = esc(BEAD_PATTERNS[P.pattern].name);
  const bead = a => a.c ? `<circle cx="${(a.x - x0).toFixed(2)}" cy="${(y1 - a.y).toFixed(2)}" r="${(P.bd / 2 * .94).toFixed(2)}" fill="${P.colors[a.c - 1].hex}" stroke="${dark(P.colors[a.c - 1].hex)}" stroke-width=".15"/>` : `<circle cx="${(a.x - x0).toFixed(2)}" cy="${(y1 - a.y).toFixed(2)}" r="${(p * .09).toFixed(2)}" fill="#999"/>`;
  const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}mm" height="${PH}mm" viewBox="0 0 ${PW} ${PH}" font-family="sans-serif"><rect width="${PW}" height="${PH}" fill="#fff"/>${body}</svg>`;
  const used = X.counts.map((k, c) => k && c ? c : 0).filter(Boolean), pages = [];
  // one page: the artwork sits in the lower right corner, the test square, instructions and colours fill the rest
  const wrap = (t, n) => { const l = []; let c = ''; for (const w of t.split(' ')) { if ((c + ' ' + w).trim().length > n) { l.push(c); c = w } else c = (c + ' ' + w).trim() } l.push(c); return l };
  const T = (x, y, s, t, ex = '') => `<text x="${x}" y="${y.toFixed(1)}" font-size="${s}" ${ex}>${t}</text>`, nBeads = X.mapN || P.n;
  const how = 'Print at 100%, not fit to page. The square must measure 50 × 50 mm, or the beads will not line up with the pegs. Tape the page to the back of the see-through board, printed side to the board, and place the beads looking down through it.';
  const legend = (x, y, col) => used.map((c, i) => { const xx = x + (col ? 70 * Math.floor(i / 4) : 0), yy = y + 7 * (col ? i % 4 : i); return `<circle cx="${xx + 2.5}" cy="${yy - 1.2}" r="2.5" fill="${P.colors[c - 1].hex}" stroke="${dark(P.colors[c - 1].hex)}" stroke-width=".2"/>` + T(xx + 8, yy, 3.8, `${esc(P.colors[c - 1].name)}: ${X.counts[c]}`) }).join('');
  const tot = `Total: ${X.beads} beads${P.mirror ? ' (mirrored)' : ''}`, sq = (x, y) => `<rect x="${x}" y="${y}" width="50" height="50" fill="none" stroke="#000" stroke-width=".4"/>` + T(x + 25, y + 26, 3.4, '50 × 50 mm', 'text-anchor="middle"');
  const sub = `${nBeads} beads across, ${X.beads} beads, ${p} mm between pegs.`;
  const infoTop = () => T(M, M + 6, 6, name, 'font-weight="700"') + T(M, M + 13, 3.6, sub) + sq(M, M + 18) + wrap(how, Math.floor((PW - 2 * M - 58) / 1.5)).map((l, i) => T(M + 58, M + 22 + 4.2 * i, 3, esc(l))).join('') + legend(M + 58, M + 50, 1) + T(M + 58, M + 80, 4, tot, 'font-weight="700"');
  const infoLeft = () => { let y = M + 5, o = ''; for (const l of wrap(BEAD_PATTERNS[P.pattern].name, 22)) { o += T(M, y, 4.6, esc(l), 'font-weight="700"'); y += 5.5 } for (const l of wrap(sub, 36)) { o += T(M, y, 3, esc(l)); y += 4.2 }
    y += 3; o += sq(M, y); y += 56; for (const l of wrap(how, 38)) { o += T(M, y, 2.8, esc(l)); y += 4 } y += 5; o += legend(M, y, 0); y += 7 * used.length + 3; return o + T(M, y, 3.8, tot, 'font-weight="700"') };
  const art = (tx, ty) => `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)})">${q.map(bead).join('')}</g>`;
  const paperHtml = pages => `<!doctype html><html><head><meta charset="utf-8"><title>${name}, to print</title><style>@page{size:${P.paper === 'letter' ? 'letter' : 'A4'};margin:0}body{margin:0;background:#888}.pg{width:${PW}mm;height:${PH}mm;overflow:hidden;page-break-after:always;margin:0 auto 8px;background:#fff}svg{display:block}@media print{body{background:#fff}.pg{margin:0}}</style></head><body>${pages.map(s => `<div class="pg">${s}</div>`).join('')}</body></html>`;
  if (rw <= PW - 2 * M + 1e-6 && rh <= PH - 2 * M + 1e-6) {
    const ax = PW - M - rw, ay = PH - M - rh;
    if (ay >= M + 84) pages.push(svg(infoTop() + art(ax, ay)));
    else if (ax >= M + 62 && PH - 2 * M >= 7 * used.length + 130) pages.push(svg(infoLeft() + art(ax, ay)));
    else { pages.push(svg(infoTop())); pages.push(svg(T(M, M + 3, 3.4, `${name}, page 2 of 2. Print at 100%.`) + art(ax, ay))) }
    return paperHtml(pages) }
  // page 1: how to use it, a test square and the colours
  let o = `<text x="${M}" y="${M + 6}" font-size="6" font-weight="700">${name}</text><text x="${M}" y="${M + 13}" font-size="3.6">${X.mapN || P.n} beads across, ${X.beads} beads, ${p} mm between pegs. ${cols} × ${rows} page${cols * rows > 1 ? 's' : ''} at true size.</text>`
    + `<rect x="${M}" y="${M + 20}" width="50" height="50" fill="none" stroke="#000" stroke-width=".4"/><text x="${M + 25}" y="${M + 47}" font-size="3.4" text-anchor="middle">This square must measure</text><text x="${M + 25}" y="${M + 52}" font-size="3.4" text-anchor="middle">50 × 50 mm.</text>`
    + `<text x="${M + 60}" y="${M + 25}" font-size="3">Print at 100%, not "fit to page". If the square is not 50 mm, the printer</text><text x="${M + 60}" y="${M + 30}" font-size="3">has scaled the page and the beads will not line up with the pegs.</text>`
    + `<text x="${M + 60}" y="${M + 40}" font-size="3">Tape the pages to the back of the see-through board, printed side to the board,</text><text x="${M + 60}" y="${M + 45}" font-size="3">and place the beads looking down through it. The corner marks show where pages meet.</text>`;
  used.forEach((c, i) => { const y = M + 82 + i * 8; o += `<circle cx="${M + 3}" cy="${y - 1.2}" r="2.8" fill="${P.colors[c - 1].hex}" stroke="${dark(P.colors[c - 1].hex)}" stroke-width=".2"/><text x="${M + 9}" y="${y}" font-size="4">${esc(P.colors[c - 1].name)}: ${X.counts[c]}</text>` });
  o += `<text x="${M}" y="${M + 82 + used.length * 8 + 4}" font-size="4" font-weight="700">Total: ${X.beads} beads${P.mirror ? ' (mirrored)' : ''}</text>`;
  if (cols * rows > 1) { const s = Math.min(8, 60 / Math.max(cols, rows)); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) o += `<rect x="${M + 110 + c * s}" y="${M + 82 + r * s}" width="${s}" height="${s}" fill="none" stroke="#000" stroke-width=".3"/><text x="${M + 110 + c * s + s / 2}" y="${M + 82 + r * s + s / 2 + 1.2}" font-size="3" text-anchor="middle">${r * cols + c + 2}</text>` }
  pages.push(svg(o));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ox = M - c * uw, oy = M + HD - r * uh, cx0 = c * uw - p, cx1 = (c + 1) * uw + p, cy0 = r * uh - p, cy1 = (r + 1) * uh + p;
    const body = q.filter(a => { const x = a.x - x0, y = y1 - a.y; return x > cx0 && x < cx1 && y > cy0 && y < cy1 }).map(bead).join('');
    const tick = (x, y, dx, dy) => `<path d="M${x} ${y}h${dx * 4}M${x} ${y}v${dy * 4}" stroke="#000" stroke-width=".25"/>`, ux = M, uy = M + HD;
    pages.push(svg(`<text x="${M}" y="${M + 3}" font-size="3.4">${name}, page ${r * cols + c + 2} of ${rows * cols + 1} (row ${r + 1}, column ${c + 1}). Print at 100%.</text><clipPath id="cp"><rect x="${ux}" y="${uy}" width="${uw}" height="${uh}"/></clipPath><g clip-path="url(#cp)"><g transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)})">${body}</g></g>`
      + tick(ux - 1, uy - 1, -1, -1) + tick(ux + uw + 1, uy - 1, 1, -1) + tick(ux - 1, uy + uh + 1, -1, 1) + tick(ux + uw + 1, uy + uh + 1, 1, 1))) }
  return paperHtml(pages);
}
function savePaper() { const h = paperDoc(); if (!h) return say('There is no pattern yet.'); save(base() + '-print-at-true-size.html', h, 'text/html') }

panel();
Shell.add('beads', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('bd-file').click(), say, save, vol: () => X && !X.empty ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { yaw = -.4; pit = .85; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); G = BeadGeom(THREE, w, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('bd-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__bead = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), DEF, show: s => { showing = s; refresh() },
  out: (ext, w) => { if (w) { $('bd-which').value = w; } return ext === 'stl' ? [...SG.stl(onPlate())] : SG.step(onPlate().map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'b', .06, .9999999, 2e-4) }, map: () => mapSvg(true), paper: () => paperDoc(), get P() { return P }, get X() { return X }};
}
