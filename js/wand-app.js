/* Wand maker: boxes and stands for a wand. Controls, views and export. */
{
const $ = id => document.getElementById(id), root = $('tool-wands'), LS = 'wand-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = WAND_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const PRE = {
  'Classic wand box': () => ({}),
  'Slim box, plain': () => ({wd: 16, rm: 4, shape: 'chamfer', cs: 6, bands: 0, ends: false, panel: false, ribs: 0, label: false}),
  'Sliding lid box': () => ({lid: 'slide', shape: 'rect', wl: 250, bands: 2, ends: true}),
  'Cap tube': () => ({lid: 'cap', shape: 'chamfer', cs: 7, wd: 20, bands: 4, cd: 45}),
  'Hexagon box': () => ({shape: 'hex', wd: 24, bands: 2, ribs: 1}),
  'Flat-packed, folds up': () => ({mode: 'fold', bands: 0, ends: false}),
  'Separate plates': () => ({mode: 'sep', bands: 0, ends: false}),
  'Hinged box, short wand': () => ({lid: 'hinged', wl: 220, bands: 2})};
const SPRE = {
  'Wall cradles, simple': () => ({kind: 'stand', sm: 'wall', ss: 'cradles', look: 'simple'}),
  'Wall cradles, 3 wands, angled': () => ({kind: 'stand', sm: 'wall', ss: 'cradles', look: 'classic', n: 3, ang: 25}),
  'Wall cradles, stylish': () => ({kind: 'stand', sm: 'wall', ss: 'cradles', look: 'stylish', n: 2}),
  'Desk cradles, classic': () => ({kind: 'stand', sm: 'stand', ss: 'cradles', look: 'classic', n: 1}),
  'Desk cradles, 3 wands, stylish': () => ({kind: 'stand', sm: 'stand', ss: 'cradles', look: 'stylish', n: 3}),
  'Socket stand, simple': () => ({kind: 'stand', sm: 'stand', ss: 'socket', look: 'simple'}),
  'Socket stand, 3 wands, stylish': () => ({kind: 'stand', sm: 'stand', ss: 'socket', look: 'stylish', n: 3, ang: 12})};

/* [label, min, max, step, unit] */
const R = {wl: ['Wand length', 80, 600, 1, 'mm'], wd: ['Thickest part of the wand', 6, 80, .5, 'mm'], rm: ['Room round the wand', 2, 20, .5, 'mm'],
  cs: ['Chamfer size', 2, 20, .5, 'mm'], t: ['Wall thickness', 1.2, 5, .1, 'mm'], clr: ['Play for the lid', .1, .8, .05, 'mm'],
  split: ['Body share of the height', .2, .8, .05, ''], sk: ['Lid skirt reaches down', 6, 40, 1, 'mm'], cd: ['Cap depth', 15, 120, 1, 'mm'], hinge: ['Strap thickness', .3, 1, .05, 'mm'], grip: ['Thumb notch', 0, 14, 1, 'mm'],
  sections: ['Sections along the length', 0, 8, 1, ''],
  bands: ['Bands', 0, 10, 1, ''], bw: ['Band width', 2, 20, .5, 'mm'], bh: ['Band height', .4, 4, .1, 'mm'], ew: ['End ring width', 4, 30, 1, 'mm'],
  pm: ['Margin round the panel', 3, 30, .5, 'mm'], ph: ['Panel height', .4, 3, .1, 'mm'], ribs: ['Ribs each side of the label', 0, 4, 1, ''],
  lw: ['Label length', 20, 200, 1, 'mm'], lh: ['Label width', 8, 40, .5, 'mm'], ld: ['Label depth', .3, 2, .1, 'mm'],
  n: ['How many wands', 1, 6, 1, ''], sp: ['Distance between the two cradles (0 = automatic)', 0, 500, 1, 'mm'], ang: ['Angle', 0, 45, 1, '°'], play: ['Play round the wand', .2, 2, .05, 'mm'], aw: ['Wall round the wand', 2, 8, .5, 'mm'],
  pt: ['Plate thickness', 3, 10, .5, 'mm'], we: ['Width of the wand where it stands in the socket', 6, 60, .5, 'mm'], wt: ['Width of the wand tip', 3, 30, .5, 'mm'], screw: ['Screw size', 2.5, 8, .1, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const MATS = Object.entries(WAND_MATERIALS).map(([k, m]) => [k, m[0]]);
const LIDS = [['lift', 'Lift-off'], ['hinged', 'Hinged'], ['slide', 'Sliding'], ['cap', 'End cap']];
const E = {material: MATS, shape: [['rect', ''], ['chamfer', ''], ['hex', '']], lid: LIDS, mode: [['one', ''], ['sep', ''], ['fold', '']], kind: [['box', ''], ['stand', '']], sm: [['wall', ''], ['stand', '']], ss: [['cradles', ''], ['socket', '']], look: [['simple', ''], ['classic', ''], ['stylish', '']]};
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; return !Number.isFinite(v) ? d : r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.some(q => q[0] === v) ? d : v.slice(0, 80) }
  return v };
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (k !== 'colors') p[k] = val(k, o[k], d[k]);
  const c = Array.isArray(o.colors) && o.colors[0] ? o.colors[0] : d.colors[0];
  p.colors = [{name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, '#6b4a32'), finish: Finish.clean(c.finish, c.name)}];
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, SG = null, X = null, tm = 0, ht = 0, colSel = false, showing = 'closed', showWand = true;
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'w-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="w-p-${k}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o) => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const FILS = () => `<ul class="fils"><li class="${colSel ? 'sel' : ''}"><button data-cs="1" aria-expanded="${colSel}"><i style="background:${P.colors[0].hex}"></i><b>${esc(P.colors[0].name)}</b><small>${P.colors[0].finish === 'basic' ? '' : Finish.label(P.colors[0].finish)}</small></button>${colSel ? `<div class="slot"><input type="color" data-col="0" value="${P.colors[0].hex}" aria-label="Colour"><input class="txt" data-cname="0" maxlength="24" value="${esc(P.colors[0].name)}" aria-label="Name of the colour"><select class="txt fin" data-cfin="0" aria-label="Finish">${Finish.options(P.colors[0].finish)}</select><button data-fil="0">From my filaments</button></div>` : ''}</li></ul>`;
const wandBody = () => sl('wl') + sl('wd') + (P.kind === 'box' ? sl('rm') : '') + (P.kind === 'stand' ? sl('wt') : '')
  + help(P.kind === 'box' ? 'The box is made to fit the wand: its inside is the wand plus the room on every side. Measure the thickest part of the handle.' : 'Measure the length and the thickest part of the handle. The tip width is only used for the picture.')
  + (X && !X.empty && P.kind === 'box' ? help(`Inside the box: ${X.iw.toFixed(0)} × ${X.ih.toFixed(0)} mm, ${X.L.toFixed(0)} mm long. Outside: ${X.dims}.`, 1) : '');
const mountBody = () => seg('sm', 'Where it goes', [['wall', 'On the wall'], ['stand', 'Standing']]) + (P.sm === 'stand' ? seg('ss', 'Holds the wand', [['cradles', 'Lying in cradles'], ['socket', 'Upright in sockets']]) : '')
  + sl('n') + help(P.sm === 'wall' ? 'Two brackets on the wall hold the wand lying in a cradle. Several wands step along the bracket so each lifts straight out.' : P.ss === 'cradles' ? 'Two feet on a desk or shelf. The wands lie across them, side by side.' : 'A base with a hole for the end of the wand. A wand needs a wide, heavy base to stand upright.');
const fitBody = () => (P.sm === 'stand' && P.ss === 'socket' ? sl('we') + sl('ang') : sl('sp') + (P.sm === 'wall' ? sl('ang') : '')) + sl('play') + sl('aw') + (P.sm === 'wall' ? sl('pt') + sl('screw') : sl('pt'))
  + help(P.sm === 'wall' ? 'The angle is how steeply the wand leans on the wall. The page gives the screw positions for the second bracket.' : P.ss === 'socket' ? 'The hole is the width of the wand where it enters plus the play. Lean the wands back a little to make a stable fan.' : 'Spacing 0 picks 60% of the wand length.');
const lookBody = () => seg('look', 'Look', [['simple', 'Simple'], ['classic', 'Classic'], ['stylish', 'Stylish']]) + help({simple: 'Plain blocks with square corners. Quickest to print.', classic: 'Rounded corners and a flared mouth so the wand drops in easily.', stylish: 'Pill shaped plates with a raised border, a flared mouth, and a stepped base with rings on the sockets.'}[P.look]);
const shapeBody = () => seg('shape', 'Shape', [['rect', 'Rectangle'], ['chamfer', 'Chamfered'], ['hex', 'Hexagon']]) + (P.shape === 'chamfer' ? sl('cs') : '') + sl('t') + sl('clr')
  + help('Rectangle is the classic box. The hexagon lies on a flat side. 2.4 mm walls are stiff enough for a 30 cm box; 1.6 mm is the least.');
const lidBody = () => seg('lid', 'Lid', LIDS) + (P.lid === 'cap' ? sl('cd') : P.lid === 'slide' ? sl('grip') : P.lid === 'hinged' ? sl('hinge') : sl('split') + sl('sk'))
  + help({lift: 'The lid lifts straight off, like a shoebox lid. It overlaps the body by the skirt.', hinged: 'The lid prints open beside the box, joined by thin straps that bend round the back. Only in one-piece mode, and only if the box fits the plate.',
    slide: 'The lid slides in grooves along the long sides. Rectangle shape and one-piece mode only. The box must fit the plate whole.', cap: 'A tube with a cap that slips over one end. The cap prints standing on its end.'}[P.lid]);
const decoBody = () => sl('bands') + (P.bands || P.ends ? sl('bw') + sl('bh') : '') + chk('ends', 'Rings at both ends') + (P.ends ? sl('ew') : '')
  + chk('panel', 'Raised panel on the lid') + (P.panel ? sl('pm') + sl('ph') : '') + sl('ribs') + chk('label', 'Label recess in the lid') + (P.label ? sl('lw') + sl('lh') + sl('ld') : '')
  + help('Bands and rings are only made in one-piece mode. In the other modes the panel, ribs and label become a separate top plate to glue on. Type your own name on the label with a marker or a sticker.');
const printBody = () => seg('mode', 'Print as', [['one', 'One piece'], ['sep', 'Separate plates'], ['fold', 'Flat-packed']]) + sl('sections') + chk('diag', 'Allow parts on the diagonal of the plate')
  + help({one: 'Each part is printed whole. A part longer than the plate lies on the diagonal, or is cut into sections that slide together and are glued.', sep: 'Every wall is a flat plate with mitred edges, to glue into a box. Easy to print, easy to ship.',
    fold: 'Each lid and body is a flat strip with thin hinges, like the stars. Fold it up into a box and glue the end plates in. Printed with the outside face down.'}[P.mode]);
const secs = [
  ['start', 'Start', () => seg('kind', 'Make a', [['box', 'Wand box'], ['stand', 'Wand stand']]) + `<p class="sub">Examples</p><div class="add">${Object.keys(P.kind === 'stand' ? SPRE : PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>` + help(P.kind === 'stand' ? 'A stand for one or more wands, on the wall or on a desk. Set the wand first.' : 'A box for one wand. Set the wand first, then pick a lid and how it is printed.', 1), () => ''],
  ['wand', 'The wand', wandBody, () => `${P.wl} × ${P.wd} mm`],
  ['shape', 'Box shape', shapeBody, () => ({rect: 'Rectangle', chamfer: 'Chamfered', hex: 'Hexagon'})[P.shape], ['box']],
  ['mount', 'Mounting', mountBody, () => P.sm === 'wall' ? 'Wall' : P.ss === 'socket' ? 'Sockets' : 'Desk cradles', ['stand']],
  ['fit', 'Fit and size', fitBody, () => P.sm === 'stand' && P.ss === 'socket' ? `${P.we} mm hole` : `${P.play} mm play`, ['stand']],
  ['look', 'Look', lookBody, () => ({simple: 'Simple', classic: 'Classic', stylish: 'Stylish'})[P.look], ['stand']],
  ['lid', 'Lid', lidBody, () => (LIDS.find(l => l[0] === P.lid) || [])[1], ['box']],
  ['deco', 'Decoration', decoBody, () => [P.bands && `${P.bands} bands`, P.panel && 'panel', P.label && 'label'].filter(Boolean).join(', ') || 'None', ['box']],
  ['print', 'How it is printed', printBody, () => ({one: 'One piece', sep: 'Separate plates', fold: 'Flat-packed'})[P.mode], ['box']],
  ['material', 'Material', () => pick('material', 'Material', MATS) + help('PLA is fine for a box on a shelf. A hinged lid works better in PETG.'), () => (WAND_MATERIALS[P.material] || [''])[0]],
  ['colours', 'Colour', FILS, () => `<i style="background:${P.colors[0].hex}"></i>`],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY'), () => `${P.bedX} × ${P.bedY} mm`]];
const COLS = {1: [['start', 'wand', 'shape', 'mount', 'fit', 'look', 'lid', 'deco', 'print', 'material', 'colours', 'printer']], 2: [['start', 'wand', 'shape', 'mount', 'fit', 'look', 'lid'], ['deco', 'print', 'material', 'colours', 'printer']], 3: [['start', 'wand', 'shape', 'mount'], ['fit', 'look', 'lid', 'deco', 'print'], ['material', 'colours', 'printer']]};
const opens = Panels.open('wand-maker-open', ['start', 'wand']); opens.watch(root);
const sums = () => secs.filter(s => !s[4] || s[4].includes(P.kind)).forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('w-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).filter(q => !q[4] || q[4].includes(P.kind)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps(); plateList() }
const steps = () => { $('w-undo').disabled = !hist.length; $('w-redo').disabled = !fut.length };
function plateList() { const w = $('w-which'), v = w.value; if (!X || X.empty) return;
  const o = ['all|All plates, one file each', ...X.plates.map((p, i) => `${i}|${p.name}: ${p.parts.length > 3 ? p.parts.length + ' parts' : p.parts.join(', ')}`)].map(s => s.split('|')), h = o.map(q => `<option value="${q[0]}">${esc(q[1])}</option>`).join('');
  if (w._h !== h) { w._h = h; w.innerHTML = h; w.value = o.some(q => q[0] === v) ? v : 'all' } }
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(160, X && X.ms > 300 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[0].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[0].name = t.value || 'Colour'; later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel();
  if (t.dataset.cfin) { P.colors[0].finish = t.value; paint(); commit(); return }
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else if (t.type === 'checkbox') { set(k, t.checked); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number') { panel(); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.cs) { colSel = !colSel; return panel() }
  if (d.seg) { set(d.seg, isNaN(+d.val) ? d.val : +d.val); return hard() }
  if (d.fil) return Filaments.pick(f => { P.colors[0] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.show) { showing = d.show; $('w-v3d').querySelectorAll('[data-show]').forEach(x => x.setAttribute('aria-pressed', x.dataset.show === showing)); if (X && !X.empty) { scene3(); render() } return }
  if (d.pre) return load({...DEF(), ...(PRE[d.pre] ? PRE[d.pre]() : {...SPRE[d.pre](), wl: P.wl, wd: P.wd}), colors: P.colors, bedX: P.bedX, bedY: P.bedY, layer: P.layer, material: P.material}) });
$('w-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await f.text()); if (!o || typeof o.wl !== 'number') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a wand design.') } };
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('w-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 12000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = -.6, pit = .5, zoom = 1, raf = 0, an = 0, junk = [], mats = [], ext = null;
const trisOf = () => showing === 'open' ? X.trisOpen : showing === 'plates' ? X.trisPlates : X.tris;
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  const t = trisOf(); if (!t || !t.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(t, 3)); g.computeVertexNormals(); const l = new THREE.EdgesGeometry(g, 28);
  const m = new THREE.MeshStandardMaterial({roughness: .45, metalness: .1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide}), k = new THREE.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .2});
  mats.push([m, k]); junk.push(g, l, m, k); all.add(new THREE.Mesh(g, m), new THREE.LineSegments(l, k));
  g.computeBoundingBox(); const bb = g.boundingBox; ext = {min: bb.min.clone(), max: bb.max.clone()};
  if (showing === 'plates') { // the beds, so the size is easy to judge
    X.plates.forEach((p, i) => { const sh = new THREE.Shape([[0, 0], [P.bedX, 0], [P.bedX, P.bedY], [0, P.bedY]].map(q => new THREE.Vector2(q[0], q[1]))), pts = sh.getPoints(), geo = new THREE.BufferGeometry().setFromPoints([...pts, pts[0]].map(q => new THREE.Vector3(q.x - P.bedX / 2 + i * (P.bedX + 20), q.y - P.bedY / 2, 0))), ln = new THREE.Line(geo, new THREE.LineBasicMaterial({color: 0x8a9099})); junk.push(geo, ln.material); all.add(ln) });
    ext.min.set(-P.bedX / 2 - 4, -P.bedY / 2 - 4, 0); ext.max.set(-P.bedX / 2 + X.plates.length * (P.bedX + 20) - 16, P.bedY / 2 + 4, ext.max.z) }
  if (showWand && showing !== 'plates') for (const w of X.wands || []) { if (w.show === 'open' && showing !== 'open') continue;
    const r1 = Math.min(P.wd, P.kind === 'stand' && P.ss === 'socket' && P.sm === 'stand' ? P.we : P.wd) / 2, r0 = Math.max(1.5, Math.min(r1, P.wt / 2));
    const cg = new THREE.CylinderGeometry(r0, r1, w.len, 24), cm = new THREE.MeshStandardMaterial({color: 0xcdb48a, roughness: .6, metalness: 0}); junk.push(cg, cm);
    const m = new THREE.Mesh(cg, cm); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...w.d).normalize()); m.position.set(...w.p); all.add(m) }
  const c = new THREE.Vector3().addVectors(ext.min, ext.max).multiplyScalar(-.5); all.position.copy(c); tint() }
const tint = () => { hemi.intensity = 1.3; mats.forEach(([m]) => { const c = P.colors[0]; m.color.set(c.hex); Finish.apply(m, c.finish, [.45, .1, 0]) }) };
function render() { raf = 0; if (!ren || !X || X.empty || !ext) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = ext.max.distanceTo(ext.min) / 2 * (showing === 'plates' ? .8 : .95), f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  const yw = yaw + (X.kind === 'stand' && P.sm === 'wall' && showing !== 'plates' ? Math.PI : 0); // a wall stand is seen from the room, not from the wall
  cam.position.set(Math.sin(yw) * Math.cos(pit) * d, -Math.cos(yw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine,label') || !host.classList.contains('on')) return; cancelAnimationFrame(an); pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }
$('w-wand').onchange = e => { showWand = e.target.checked; if (X && !X.empty) { scene3(); render() } };

/* ---------- 2D ---------- */
const fill = () => P.colors[0].hex;
const pathOf = (a, s, ox, oy) => a.filter(p => p.length > 2).map(p => 'M' + p.map(q => ((q[0] - ox) * s).toFixed(2) + ' ' + (-(q[1] - oy) * s).toFixed(2)).join('L') + 'z').join('');
function standSectionSvg(el) {
  const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const big = el.parentNode.classList.contains('on'), S = X.standSection; if (!S) { el.innerHTML = ''; return }
  const pad = big ? 46 : 12, polys = S.polys.filter(p => p.length > 2); if (S.plate) { const zs = polys.flat().map(q => q[1]); polys.push([[S.plate[0], Math.min(...zs) - 12], [S.plate[1], Math.min(...zs) - 12], [S.plate[1], Math.max(...zs) + 12], [S.plate[0], Math.max(...zs) + 12]]) }
  const pts = polys.flat(), x0 = Math.min(...pts.map(q => q[0])), x1 = Math.max(...pts.map(q => q[0])), y0 = Math.min(...pts.map(q => q[1])), y1 = Math.max(...pts.map(q => q[1]));
  const s = Math.min((w - 2 * pad) / Math.max(1, x1 - x0), (h - 2 * pad) / Math.max(1, y1 - y0)), ox = (x0 + x1) / 2, oy = (y0 + y1) / 2;
  let o = `<path fill="${fill()}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".8" d="${pathOf(polys, s, ox, oy)}"/>`;
  const circles = S.circles || (S.circle ? [S.circle] : []); for (const c of circles) o += `<circle cx="${((c[0] - ox) * s).toFixed(1)}" cy="${(-(c[1] - oy) * s).toFixed(1)}" r="${(c[2] * s).toFixed(1)}" fill="#cdb48a" stroke="var(--edge)" stroke-width=".8"/>`;
  if (big) o += `<text y="${((y1 - oy) * s + 30).toFixed(1)}" text-anchor="middle">${esc(S.title)}</text>`;
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
function sectionSvg(el) {
  if (!X || X.empty) return; if (X.kind === 'stand') return standSectionSvg(el); const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const big = el.parentNode.classList.contains('on'), S = X.section, pad = big ? 46 : 12;
  const polys = [S.body.out, ...(S.lid ? [S.lid.out] : [])], ys = polys.flat().map(q => q[1]), xs = polys.flat().map(q => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((w - 2 * pad) / Math.max(1, x1 - x0), (h - 2 * pad) / Math.max(1, y1 - y0)), ox = (x0 + x1) / 2, oy = (y0 + y1) / 2;
  const one = p => `<path fill="${fill()}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".8" d="${pathOf([p.out, p.hole], s, ox, oy)}"/>`;
  let o = one(S.body) + (S.lid ? one(S.lid) : '');
  const r = P.wd / 2, cy = S.t + P.rm + r; o += `<circle cx="${(-ox * s).toFixed(1)}" cy="${(-(cy - oy) * s).toFixed(1)}" r="${(r * s).toFixed(1)}" fill="#cdb48a" stroke="var(--edge)" stroke-width=".8"/>`;
  if (big) { const y = (y1 - oy) * s + 20, x = (x1 - x0) * s / 2; o += `<path stroke="var(--dim)" d="M${-x} ${y}H${x}M${-x} ${y - 4}v8M${x} ${y - 4}v8"/><text y="${y + 14}" text-anchor="middle">${(x1 - x0).toFixed(0)} mm wide, ${(y1 - y0).toFixed(0)} mm high, wand ${P.wd} mm</text>` }
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
function platesSvg(el) {
  if (!X || X.empty) return; const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const big = el.parentNode.classList.contains('on'), n = X.plates.length || 1, pad = big ? 40 : 8, gap = 14;
  const bw = P.bedX, bd = P.bedY, s = Math.min((w - 2 * pad - gap * (n - 1)) / (n * bw), (h - 2 * pad - (big ? 18 : 0)) / bd), tw = (n * bw + (n - 1) * gap / s) * s; let o = '';
  X.plates.forEach((pl, i) => { const x0 = -tw / 2 + i * (bw * s + gap), y0 = -bd * s / 2 - (big ? 8 : 0);
    o += `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(bw * s).toFixed(1)}" height="${(bd * s).toFixed(1)}" fill="none" stroke="var(--dim)" stroke-dasharray="4 3"/>`;
    o += `<path fill="${fill()}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".8" d="${pl.top.filter(p => p.length > 2).map(p => 'M' + p.map(q => (x0 + (q[0] + bw / 2) * s).toFixed(2) + ' ' + (y0 + (bd / 2 - q[1]) * s).toFixed(2)).join('L') + 'z').join('')}"/>`;
    if (big) o += `<text x="${(x0 + bw * s / 2).toFixed(1)}" y="${(y0 + bd * s + 16).toFixed(1)}" text-anchor="middle">${esc(pl.name)}: ${esc(pl.parts.length > 4 ? pl.parts.length + ' parts' : pl.parts.join(', '))}</text>` });
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (!X || X.empty || root.hidden) return; platesSvg($('w-gplates')); sectionSvg($('w-gsec')) }
const paint = () => { tint(); draw2d(); ask() };
new ResizeObserver(() => { draw2d(); render() }).observe($('w-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });

/* ---------- build ---------- */
const notesOf = n => { const e = $('w-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now(); const ob = $('w-v3d').querySelector('[data-show=open]'); if (ob) ob.hidden = P.kind === 'stand'; if (P.kind === 'stand' && showing === 'open') showing = 'closed';
  try { X = G.build(P) } catch (e) { console.error(e); X = null; $('w-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); ext = null; $('w-st').textContent = 'Nothing to show'; Shell.tell('wands'); panel(); notesOf(X.notes); return }
  if (showing === 'open' && false) showing = 'closed';
  scene3(); draw2d(); render();
  $('w-st').textContent = `${X.dims}, about ${(X.vol * .00124).toFixed(0)} g, ${X.plates.length} plate${X.plates.length === 1 ? '' : 's'}`; Shell.tell('wands'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('w-mf3').hidden = false;
const say = t => $('w-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => P.kind === 'stand' ? `wand-stand-${P.sm === 'wall' ? 'wall' : P.ss}-${P.wl}mm` : `wand-box-${P.wl}mm-${P.lid}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const onPlate = pl => [{slot: 0, name: ascii(P.colors[0].name), rgb: rgb(P.colors[0].hex), tris: pl.tris, list: [pl.tris]}];
const chosen = () => { const v = $('w-which').value; return v === 'all' || !X.plates[+v] ? X.plates : [X.plates[+v]] };
async function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty || !X.plates.length) return say('There is nothing to save.'); const L = chosen(), b = base();
  for (const pl of L) { const nm = `${b}-${pl.name.toLowerCase().replace(' ', '-')}`, c = onPlate(pl);
    if (ext === 'stl') await save(nm + '.stl', SG.stl(c)); else if (ext === 'step') await save(nm + '.step', SG.step(c.map(q => ({name: q.name, rgb: q.rgb, tris: q.tris})), 'Wand box', .06, .9999999, 2e-4)); else await save(nm + '.3mf', SG.mf3(c, [P.bedX, P.bedY])) } }
$('w-stl').onclick = () => out('stl'); $('w-step').onclick = () => out('step'); $('w-mf3').onclick = () => out('3mf');

panel();
Shell.add('wands', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('w-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { cancelAnimationFrame(an); yaw = -.6; pit = .5; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); G = WandGeom(THREE, w, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('w-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__wand = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...(PRE[k] || SPRE[k])()}), PRE: Object.keys(PRE), SPRE: Object.keys(SPRE), DEF, show: k => { showing = k; scene3(); render() },
  out: ext => { const c = onPlate(X.plates[0]); return ext === 'stl' ? [...SG.stl(c)] : SG.step(c.map(q => ({name: q.name, rgb: q.rgb, tris: q.tris})), 'w', .06, .9999999, 2e-4) }, get P() { return P }, get X() { return X }};
}
