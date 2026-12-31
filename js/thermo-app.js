/* Thermo molding: molds, clamp frames, knobs and flat mesh sheets. Controls, views and export. */
{
const $ = id => document.getElementById(id), root = $('tool-thermo'), LS = 'playforge-thermo';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = THERMO_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const PRE = {
  'Heart locket, honeycomb mesh': () => ({}),
  'Heart locket, wavy gyroid mesh': () => ({pat: 'gyroid', pitch: 3.2}),
  'Round dome with a solid sheet': () => ({shape: 'oval', W: 50, D: 50, H: 18, ramp: 22, full: 2, pat: 'solid', st: .6, vent: 1, join: 'weld', method: 'gun', moldMat: 'pla', clamp: 'pegs', posts: 4}),
  'Soft cone, triangle mesh': () => ({shape: 'oval', W: 44, D: 44, H: 36, ramp: 22, full: 1, pat: 'triangles', pitch: 4, join: 'lace', clamp: 'knobs'}),
  'Boxy lid, grid mesh with lace holes': () => ({shape: 'rect', W: 64, D: 44, cr: 8, H: 12, ramp: 9, full: 5, pat: 'grid', pitch: 3.4, join: 'lace', lace: 7, clamp: 'bolts', posts: 8}),
  'Your picture as the mold outline': () => ({shape: 'svg', W: 60, H: 14, ramp: 12, join: 'tabs'})};

/* [label, min, max, step, unit] */
const R = {W: ['Width', 15, 200, 1, 'mm'], D: ['Depth', 15, 200, 1, 'mm'], cr: ['Round the corners', 0, 30, .5, 'mm'], H: ['Height of the mold', 3, 70, .5, 'mm'], ramp: ['How far in it rises', 3, 70, .5, 'mm'], full: ['Fullness (1 cone, 2 dome, 5 box)', 1, 6, .1, ''], draft: ['Wall slope (draft)', 0, 10, .5, '°'],
  bt: ['Plate thickness', 2, 8, .5, 'mm'], win: ['Window wider than the shape', 1, 15, .5, 'mm'], flange: ['Clamp flange width', 6, 30, .5, 'mm'], ft: ['Frame thickness', 2, 8, .5, 'mm'], pr: ['Post radius', 1.5, 5, .1, 'mm'], pfit: ['Play round the posts', 0, .6, .01, 'mm'], vent: ['Vent holes', 0, 6, 1, ''], ventd: ['Vent hole width', .6, 4, .1, 'mm'],
  pitch: ['Cell size', 1.6, 12, .1, 'mm'], line: ['Line width', .4, 3, .1, 'mm'], edge: ['Solid edge round the mesh', .4, 4, .1, 'mm'], st: ['Sheet thickness', .3, 2.4, .1, 'mm'], lace: ['Hole spacing', 4, 20, .5, 'mm'], hd: ['Hole or lug hole width', 1.5, 5, .1, 'mm'], lug: ['Lug size', 6, 16, .5, 'mm'],
  nozzle: ['Nozzle', .2, 1, .05, 'mm'], layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const E = {item: ['kit', 'mold', 'frame', 'sheet'], shape: THERMO_SHAPES, clamp: ['pegs', 'knobs', 'bolts'], pat: THERMO_PATTERNS, join: THERMO_JOINS, method: ['gun', 'water', 'both'], mat: ['pla', 'petg'], moldMat: ['pla', 'petg', 'abs']};
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { if (k === 'posts') return [3, 4, 8].includes(v) ? v : d; const r = R[k]; return !Number.isFinite(v) ? d : r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.includes(v) ? d : v.slice(0, 80) }
  return v };
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const drawing = s => { if (!s || !Array.isArray(s.layers)) return null; const all = polys(s.all);
  return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: s.layers.slice(0, 24).map(l => ({color: hx(l && l.color, '#000000'), polys: polys(l && l.polys)}))} : null };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (!['cols', 'svg'].includes(k)) p[k] = val(k, o[k], d[k]);
  p.cols = {}; for (const k in d.cols) { const c = o.cols && typeof o.cols === 'object' && o.cols[k] && typeof o.cols[k] === 'object' ? o.cols[k] : d.cols[k];
    p.cols[k] = {name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, d.cols[k].hex), finish: Finish.clean(c.finish, c.name)} }
  p.svg = drawing(o.svg); return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, CG = null, SG = null, X = null, tm = 0, ht = 0, colSel = '', MD = null;
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'thp-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o) => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`;
const NAMES = {honeycomb: 'Honeycomb', triangles: 'Triangles', gyroid: 'Wavy (gyroid)', grid: 'Grid', solid: 'Solid sheet'};
const nm = k => NAMES[k] || k;
/* small pictures of the sheet patterns, drawn by hand */
const TH = (() => {
  const st = d => `<path class="st" d="${d}"/>`, hex = (cx, cy, r) => { const q = []; for (let i = 0; i < 6; i++) q.push((cx + r * Math.cos(i * Math.PI / 3 + Math.PI / 6)).toFixed(1) + ' ' + (cy + r * Math.sin(i * Math.PI / 3 + Math.PI / 6)).toFixed(1)); return 'M' + q.join('L') + 'z' };
  const I = {honeycomb: st([[12, 12], [28, 12], [20, 26], [4, 26], [36, 26]].map(([x, y]) => hex(x, y, 9.2)).join('')),
    triangles: st('M4 12h32M4 24h32M4 36h32M8 36L20 4L32 36M4 24L16 4M24 4L36 24M4 12L10 36M30 36L36 12'),
    gyroid: st('M3 10q4.500 -7 9 0t9 0t9 0t9 0M3 22q4.500 -7 9 0t9 0t9 0t9 0M3 34q4.500 -7 9 0t9 0t9 0t9 0M10 3q-7 4.500 0 9t0 9t0 9t0 9'),
    grid: st([6, 14, 22, 30].map(x => `M${x} 4v32M4 ${x}h32`).join('')),
    solid: '<path d="M6 6h28v28H6z"/>'};
  return k => `<svg viewBox="0 0 40 40" aria-hidden="true">${I[k] || ''}</svg>` })();
const thumbs = () => `<div class="shp pat" role="group" aria-label="Sheet pattern">${THERMO_PATTERNS.map(k => `<button data-pat="${k}" aria-pressed="${P.pat === k}" aria-label="${esc(nm(k))}" title="${esc(nm(k))}">${TH(k)}</button>`).join('')}</div><p class="h live" id="th-patname">${esc(nm(P.pat))}</p>`;
const NUM = ['posts'];
const shapeBody = () => seg('shape', 'Outline from above', [['heart', 'Heart'], ['oval', 'Oval'], ['rect', 'Rectangle'], ['svg', 'My picture'], ['model', 'My model']])
  + (P.shape === 'svg' ? `<button class="wide full" data-act="svg">${P.svg ? 'Replace the picture (SVG)' : 'Choose a picture (SVG)'}</button>` + help('The mold takes the outer edge of your picture.') : '')
  + (P.shape === 'model' ? `<button class="wide full" data-act="model">${MD ? 'Replace the model (STL, OBJ, 3MF)' : 'Choose a model (STL, OBJ, 3MF)'}</button>` + help(MD ? `${esc(MD.name)}: used as the mold, standing on its flat side, scaled to the width below.` : 'The model is used as the mold itself, standing on its flat side. Choose a solid shape.') : '')
  + sl('W') + (P.shape === 'svg' || P.shape === 'model' ? '' : sl('D')) + (P.shape === 'rect' ? sl('cr') : '')
  + (P.shape === 'model' ? '' : sl('H') + sl('ramp') + sl('full') + sl('draft') + help('The mold is a smooth rise from the edge. Fullness 1 is a cone, 2 a round dome, 5 or more a box with round edges. The slope keeps the sheet from catching on the walls.'));
const plateBody = () => seg('clamp', 'Clamp', [['pegs', 'Posts only'], ['knobs', 'Posts and knobs'], ['bolts', 'M3 bolts']])
  + seg('posts', 'Number of posts', [['3', '3'], ['4', '4'], ['8', '8']])
  + sl('win') + sl('flange') + sl('bt') + sl('ft') + (P.clamp === 'bolts' ? help('Bolts: M3 with nuts in the hex pockets under the plate. The plate is made 5 mm or thicker. Bolt length about ' + (Math.max(P.bt, 5) + P.st + P.ft + 2).toFixed(0) + ' mm.') : sl('pr') + sl('pfit'))
  + (P.shape === 'model' ? '' : sl('vent') + (P.vent ? sl('ventd') : '') + help('Vent holes let air out from under a solid sheet. A mesh does not need them.'))
  + help('The sheet lies on the plate with the frame on top. The frame window is a little wider than the shape, so the middle of the sheet is free to be pushed over the mold while the flange stays flat.');
const sheetBody = () => thumbs() + (P.pat === 'solid' ? '' : sl('pitch') + sl('line') + sl('edge')) + sl('st')
  + seg('join', 'Joining the two sides', [['none', 'None'], ['weld', 'Weld flange'], ['lace', 'Lace holes'], ['tabs', 'Zip-tie slots'], ['hinge', 'Hinge and clasp']])
  + (P.join === 'lace' || P.join === 'tabs' ? sl('lace') : '') + (P.join === 'lace' ? sl('hd') : '') + (P.join === 'hinge' ? sl('lug') + sl('hd', 'Lug hole width') : '')
  + help({none: 'No joining feature. The flange is a plain flat rim.', weld: 'Lay two formed sheets rim to rim and weld the edge with a soldering iron or a 3D pen, or glue them.', lace: 'Holes round the flange for sewing or lacing with thread or thin cord. They fit the sewing tool later.', tabs: 'Slots for zip ties, reusable and quick.', hinge: 'Two lugs with holes, top and bottom, like a locket. Print two sheets and tie them with cord or a ring.'}[P.join])
  + chk('preview', 'Show the sheet formed over the mold');
const heatBody = () => { const A = THERMO_ADVICE(P);
  return seg('method', 'How you heat it', [['gun', 'Heat gun'], ['water', 'Hot water'], ['both', 'Both']]) + seg('mat', 'Sheet material', [['pla', 'PLA'], ['petg', 'PETG']]) + seg('moldMat', 'Mold material', [['pla', 'PLA'], ['petg', 'PETG'], ['abs', 'ABS or ASA']])
    + `<p class="h live" id="th-risk" data-risk="${A.risk}"><b>${A.risk === 'ok' ? 'Mold material is fine.' : A.risk === 'check' ? 'Check the mold material.' : 'The mold would soften. Change the mold material.'}</b></p>`
    + A.lines.map(l => help(esc(l))).join('') + help('These temperatures are estimates from other makers, not measurements. Test on a small piece first.') };
const colKeys = () => P.item === 'kit' ? ['mold', 'frame', ...(P.clamp === 'knobs' ? ['knob'] : []), 'sheet'] : P.item === 'mold' ? ['mold'] : P.item === 'frame' ? ['frame', ...(P.clamp === 'knobs' ? ['knob'] : [])] : ['sheet'];
const LAB = {mold: 'Mold', frame: 'Frame', knob: 'Knobs', sheet: 'Sheet'};
const colBody = () => `<ul class="fils">${colKeys().map(k => { const c = P.cols[k]; return `<li class="${colSel === k ? 'sel' : ''}"><button data-cs="${k}" aria-expanded="${colSel === k}"><i style="background:${c.hex}"></i><b>${esc(LAB[k])}: ${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${colSel === k ? `<div class="slot"><input type="color" data-pc="${k}" value="${c.hex}" aria-label="Colour"><input class="txt" data-pname="${k}" maxlength="24" value="${esc(c.name)}" aria-label="Name of the colour"><select class="txt fin" data-pfin="${k}" aria-label="Finish">${Finish.options(c.finish)}</select><button data-fil="${k}">From my filaments</button></div>` : ''}</li>` }).join('')}</ul>`
  + help('The sheet is the part that gets formed. Pick a colour that shows the mesh against the mold.');
const moldOn = () => ['kit', 'mold'].includes(P.item), clampOn = () => ['kit', 'mold', 'frame'].includes(P.item), sheetOn = () => ['kit', 'sheet'].includes(P.item);
const secs = [
  ['start', 'Start', () => seg('item', 'Make', [['kit', 'Whole kit'], ['mold', 'Mold'], ['frame', 'Frame'], ['sheet', 'Sheet']]) + `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>`
    + help('Thermo forming: print a flat mesh or thin sheet, heat it until it is soft, and press it over a printed mold. The kit is a mold with posts, a clamp frame, knobs, and the flat sheet. Print two sheets for a locket.'), () => ({kit: 'Whole kit', mold: 'Mold', frame: 'Frame', sheet: 'Sheet'}[P.item])],
  ['shape', 'Shape', shapeBody, () => `${P.shape === 'heart' ? 'Heart' : P.shape === 'oval' ? 'Oval' : P.shape === 'rect' ? 'Rectangle' : P.shape === 'svg' ? 'Picture' : 'Model'} ${P.W} mm`, moldOn],
  ['plate', 'Clamp and plate', plateBody, () => `${P.clamp === 'bolts' ? 'Bolts' : P.clamp === 'knobs' ? 'Knobs' : 'Posts'}, ${P.posts}`, clampOn],
  ['sheet', 'Sheet', sheetBody, () => `${nm(P.pat)}, ${P.st} mm`, sheetOn],
  ['heat', 'Heat', heatBody, () => `${{gun: 'Heat gun', water: 'Hot water', both: 'Gun and water'}[P.method]}, ${THERMO_ADVICE(P).risk === 'ok' ? 'mold ok' : THERMO_ADVICE(P).risk === 'check' ? 'check mold' : 'mold too soft'}`],
  ['colours', 'Colour', colBody, () => colKeys().map(k => P.cols[k].name).join(', ')],
  ['printer', 'Printer', () => sl('nozzle') + sl('layer') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`]];
const ICON = {shape: 'coins', plate: 'cases', sheet: 'plaques', heat: 'orient'};
const live = () => secs.filter(s => !s[4] || s[4]());
const colsOf = () => { const L = live().map(s => s[0]), n = Panels.n, per = Math.ceil(L.length / n), o = []; for (let i = 0; i < n; i++) o.push(L.slice(i * per, (i + 1) * per)); return o.filter(c => c.length) };
const opens = Panels.open('thermo-open', ['start', 'shape', 'plate', 'sheet', 'heat']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = esc(t) } } });
const real = () => X && !X.empty ? X.parts.filter(p => !p.preview) : [];
function whichList() { const o = []; real().forEach((p, i) => o.push(['p' + i, p.name])); if (real().length > 1) o.push(['all', 'All parts together']); return o.length ? o : [['p0', 'Part']] }
function fillWhich() { const s = $('th-which'), cur = s.value, o = whichList(); if (s._k === JSON.stringify(o)) return; s._k = JSON.stringify(o); s.innerHTML = o.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); if (o.some(q => q[0] === cur)) s.value = cur }
function panel() {
  const c = $('th-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = colsOf().map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(ICON[id] || id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); fillWhich(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('th-undo').disabled = !hist.length; $('th-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(250, X && X.ms > 300 ? X.ms * .6 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.pc) { P.cols[t.dataset.pc].hex = t.value; paint(); later(); return }
  if (t.dataset.pname) { P.cols[t.dataset.pname].name = t.value || 'Colour'; later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); if (k === 'dk') P.dock = 'own';
  root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.pc) return panel();
  if (t.dataset.pfin) { P.cols[t.dataset.pfin].finish = t.value; paint(); commit(); return }
  if (t.id === 'th-which') return;
  if (!k) return;
  if (t.type === 'checkbox') { set(k, t.checked); return hard() }
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number') { setTimeout(panel, 0); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return;
  if (d.cs) { colSel = colSel === d.cs ? '' : d.cs; return panel() }
  if (d.pat) { set('pat', d.pat); return hard() }
  if (d.act === 'svg') return $('th-svg').click();
  if (d.act === 'model') return $('th-model').click();
  if (d.seg) { set(d.seg, NUM.includes(d.seg) ? +d.val : d.val); return hard() }
  if (d.fil) return Filaments.pick(f => { P.cols[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), svg: P.svg, cols: P.cols, bedX: P.bedX, bedY: P.bedY, layer: P.layer, nozzle: P.nozzle}) });
$('th-model').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { say('Reading the model…'); MD = {tris: await BaseModel.read(f), name: f.name}; P.shape = 'model'; say(`Loaded ${f.name}`); hard() } catch (x) { say(x && x.message ? x.message : 'That model could not be read.') } };
$('th-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.item !== 'string') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a thermo design.') } };
$('th-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!CG) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? CG.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text and lines into outlines and try again.');
  P.svg = drawing(s); P.shape = 'svg'; say(`Loaded ${f.name}`); hard() };
ArtLib.target('thermo', 'Thermo', 'Uses it as the outline of a thermo mold', (s, n) => { if (P.item === 'frame' || P.item === 'sheet') { P.item = 'kit'; panel() } ArtLib.feed($('th-svg'), s, n) });
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => ask()));

/* ---------- 3D ---------- */
const host = $('th-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = -.4, pit = .85, zoom = 1, raf = 0, junk = [], mats = [], span = [0, 0, 0];
const tint = () => { hemi.intensity = 1.3; mats.forEach(([m, key]) => { const c = P.cols[key] || P.cols.base; m.color.set(c.hex); Finish.apply(m, c.finish, [.5, .05, 0]) }) };
/* the parts lie side by side, a small gap apart. The formed preview sits on the mold. */
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  const groups = []; X.parts.forEach(p => { const g = p.preview ? groups.find(q => q.mold) : null; if (g) g.parts.push(p); else groups.push({mold: p.name === 'Mold', parts: [p]}) });
  groups.forEach(g => { const x0 = Math.min(...g.parts.map(p => p.bb.min[0])), x1 = Math.max(...g.parts.map(p => p.bb.max[0])), y0 = Math.min(...g.parts.map(p => p.bb.min[1])), y1 = Math.max(...g.parts.map(p => p.bb.max[1])); Object.assign(g, {x0, y0, W: x1 - x0, D: y1 - y0}) });
  const gap = 10, tot = groups.reduce((a, g) => a + g.W, 0) + gap * (groups.length - 1); let x = -tot / 2, dmax = 0;
  groups.forEach(g => { g.parts.forEach(p => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p.tris, 3)); geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .05, side: THREE.DoubleSide}); mats.push([m, p.key]); junk.push(geo, m); const me = new THREE.Mesh(geo, m);
    me.position.set(x - g.x0, -(g.y0 + g.D / 2), p.preview ? Math.max(P.bt, P.clamp === 'bolts' ? 5 : 0) : 0); all.add(me) }); x += g.W + gap; dmax = Math.max(dmax, g.D) });
  span = [tot, dmax, Math.max(...X.parts.map(p => p.H + (p.preview ? P.bt : 0)))]; all.position.set(0, 0, -span[2] / 2); tint() }
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(span[0], span[1], span[2]) / 2 * .95, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }
function refresh() { if (X && !X.empty) { scene3(); ask() } }
const paint = () => { tint(); ask() };
new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) ask() });

/* ---------- build ---------- */
const notesOf = n => { const e = $('th-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P, MD && MD.tris) } catch (e) { console.error(e); X = null; $('th-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); render(); $('th-st').textContent = 'Nothing to show'; Shell.tell('thermo'); panel(); notesOf(X.notes); return }
  refresh(); render();
  $('th-st').textContent = `${X.dims}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('thermo'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('th-mf3').hidden = false;
const say = t => $('th-msg').textContent = t;
async function save(name, data, type) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], type ? {type} : {})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const base = () => `thermo-${P.item}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ascii = s => s.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
/* the colour slot of each part: parts with the same colour share a slot, so the slicer sees one filament */
function onPlate(w) { const rl = real(), ps = w === 'all' || (!w && $('th-which').value === 'all') ? rl : [rl[+(w || $('th-which').value).slice(1)] || rl[0]], keys = [...new Set(rl.map(p => p.key))];
  return ps.map(p => { const c = P.cols[p.key] || P.cols.base; return {slot: keys.indexOf(p.key), name: ascii(c.name) || 'colour', rgb: rgb(c.hex), tris: p.tris, list: [p.tris], file: ps.length > 1 ? 'all-parts' : ascii(p.name)} }) }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const L = onPlate(), b = `${base()}-${L[0].file}`;
  if (ext === 'stl') save(b + '.stl', SG.stl(L)); else if (ext === 'step') save(b + '.step', SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'Thermo', .06, .9999999, 2e-4)); else save(b + '.3mf', SG.mf3(L, [P.bedX, P.bedY])) }
$('th-stl').onclick = () => out('stl'); $('th-step').onclick = () => out('step'); $('th-mf3').onclick = () => out('3mf');

panel();
Shell.add('thermo', {base, json: () => strip(P), load, undo, redo, reset: () => load({...DEF(), svg: P.svg}), openFile: () => $('th-file').click(), say, save, vol: () => X && !X.empty ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { yaw = -.4; pit = .85; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); CG = CoinGeom(THREE, w, SG.getTris); G = ThermoGeom(THREE, w, CG, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('th-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__thermo = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k](), svg: P.svg}), PRE: Object.keys(PRE), DEF,
  svg: async t => { P.svg = drawing(CG.parseSvg(t)); P.shape = 'svg'; hard() }, model: (tris, name) => { MD = {tris, name: name || 'test'}; P.shape = 'model'; hard() },
  out: (ext, w) => { const L = onPlate(w); return ext === 'stl' ? [...SG.stl(L)] : SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'c', .06, .9999999, 2e-4) }, get P() { return P }, get X() { return X }};
}
