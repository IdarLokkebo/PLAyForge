/* Align: controls, views and export. Opens a model, shows how it prints at an angle (layer lines, heat maps), suggests angles, and exports it turned. */
{
const $ = id => document.getElementById(id), root = $('tool-align'), LS = 'align-maker-1', AG = AlignGeom;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design: angle and print settings (the model itself is not saved) ---------- */
const DEF = () => ({up: 'z', tilt: 0, azim: 0, spin: 0, h: .2, nozzle: .4, ovh: 45, mode: 'shaded', lines: false, edges: false, wd: 70, ws: 50, wt: 20, wg: 30, bedX: Prefs.v.bedX, bedY: Prefs.v.bedY, bedZ: Prefs.v.bedZ});
/* [label, min, max, step, unit] */
const R = {tilt: ['Tilt', 0, 180, 1, '°'], azim: ['Tilt towards', -180, 180, 1, '°'], spin: ['Turn', -180, 180, 1, '°'], h: ['Layer height', .04, .6, .01, 'mm'], ovh: ['Overhang limit', 20, 70, 1, '°'],
  wd: ['Smooth surfaces', 0, 100, 1, ''], ws: ['Fewer supports', 0, 100, 1, ''], wt: ['Low and quick', 0, 100, 1, ''], wg: ['Grip on the plate', 0, 100, 1, ''], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm'], bedZ: ['Print height', 100, 500, 1, 'mm']};
const E = {up: ['z', 'y', 'x', '-z'], nozzle: [.2, .4, .6, .8], mode: ['shaded', 'steps', 'over']};
function clean(o) {
  const d = DEF(), p = {}; o = o && typeof o === 'object' ? o : {};
  for (const k in d) { const v = o[k], t = d[k];
    if (typeof v !== typeof t || (typeof v === 'number' && !Number.isFinite(v)) || (E[k] && !E[k].includes(v))) { p[k] = t; continue }
    p[k] = typeof v === 'number' && R[k] ? Math.min(R[k][2], Math.max(R[k][1], v)) : v }
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), ht = 0, MD = null, SUG = null, SG = null, clipN = 0, clipAll = true, busy = false, buf = null;
const set = () => ({h: P.h, lw: P.nozzle * 1.05, ovh: P.ovh, bedZ: P.bedZ}), pct = v => v < .0005 ? '0%' : v < .01 ? '<1%' : Math.round(v * 100) + '%', mm = v => (v >= 100 ? v.toFixed(0) : v.toFixed(1));

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +P[k].toFixed(3), id = 'al-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(P[k]) === String(v)}">${l}</button>`).join('')}</div></div>`;
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const same = (o, q) => { const a = AG.matrix(o), b = AG.matrix(q); return a.every((v, i) => Math.abs(v - b[i]) < .01) };
const modelBody = () => `<button class="wide full" data-act="open">${MD ? 'Choose another model' : 'Open a model (STL, OBJ or 3MF)'}</button>` + (MD
  ? help(`${esc(MD.name)}: ${MD.M.n.toLocaleString()} triangles, ${(MD.M.bb.max.map((v, i) => v - MD.M.bb.min[i])).map(mm).join(' × ')} mm`, 1) + seg('up', 'Which way is up in the file', [['z', 'Z'], ['y', 'Y'], ['x', 'X'], ['-z', 'Upside down']])
    + `<div class="r"><label for="al-size">Size of the model</label><span class="num"><input type="number" id="al-size" data-sc min="0.01" max="100000" step="any" value="${+(MD.scale * 100).toFixed(2)}">%</span></div>` + (MD.rep && !fits(MD.rep) ? help('This model does not fit the bed at this angle.', 1) : '')
    + `<div class="add"><button data-act="fit" ${MD.rep ? '' : 'disabled'}>Fit to the bed</button><button data-act="mm">Model is in metres: ×1000</button><button data-act="drop">Remove the model</button></div>`
  : help('Opens the model you want to print. It stays in this window and is not saved with the design, so open it again next time. You can also drop a file on the 3D view.', 1));
const orientBody = () => sl('tilt') + sl('azim') + sl('spin') + `<div class="add"><button data-act="asis">As loaded</button><button data-act="flip">Upside down</button><button data-act="flat" ${MD ? '' : 'disabled'}>Largest flat face down</button><button data-act="fitspin" ${MD ? '' : 'disabled'}>Smallest footprint</button></div>`
  + help('Layer steps show on gentle slopes, such as the top of a head or an arm. Walls and flat faces stay smooth. Try a few angles and watch the Steps view change.', 1);
const suggestBody = () => sl('wd') + sl('ws') + sl('wt') + sl('wg') + `<button class="wide full" data-act="find" ${MD ? '' : 'disabled'}>Find the best angles</button>`
  + (SUG ? `<ul class="sug">${SUG.map((c, i) => `<li><button data-sug="${i}" aria-pressed="${same(c.o, P)}"><b>${esc(c.name)}</b><small>${c.r.layers} layers, ${mm(c.r.size[2])} mm tall. Steps show on ${pct(c.r.seen)} of the surface, supports on ${pct(c.r.support)}.</small></button></li>`).join('')}</ul>` + help('These are estimates from the shape alone. Look at each one in the Steps and Overhangs views before you choose.', 1)
    : help(MD ? 'Choose what matters most, then find the best angles. Each one is tried with your layer height and nozzle.' : 'Open a model first.', 1));
const printBody = () => seg('nozzle', 'Nozzle', E.nozzle.map(v => [v, v + ' mm'])) + sl('h') + `<div class="add">${[['Fine', .12], ['Standard', .2], ['Draft', .28]].map(([l, v]) => `<button data-h="${v}">${l} ${v}</button>`).join('')}</div>` + sl('ovh')
  + help(P.h > P.nozzle * .8 + 1e-9 ? `A layer taller than 80% of the nozzle (${(P.nozzle * .8).toFixed(2)} mm) bonds badly.` : 'Finer layers show less stepping and take longer. Keep layers at most 80% of the nozzle width.', 1)
  + help('The overhang limit is how far a downward surface may lean out from a wall before it needs support. 45° is a safe start; good cooling can allow 55° or more.', 1);
const secs = [
  ['model', 'Model', modelBody, () => MD ? esc(MD.name).slice(0, 18) : ''],
  ['orient', 'Angle', orientBody, () => `${P.tilt.toFixed(0)}° tilt`],
  ['suggest', 'Best angles', suggestBody, () => SUG ? SUG.length + ' found' : ''],
  ['print', 'Print settings', printBody, () => `${P.h} mm layers, ${P.nozzle} mm nozzle`],
  ['printer', 'Printer', () => sl('bedX') + sl('bedY') + sl('bedZ') + help('Changing the printer under Settings updates all the tools at once.', 1), () => `${P.bedX} × ${P.bedY} mm`]];
const COLS = {1: [['model', 'orient', 'suggest', 'print', 'printer']], 2: [['model', 'orient', 'suggest'], ['print', 'printer']], 3: [['model', 'orient'], ['suggest'], ['print', 'printer']]};
const opens = Panels.open('align-maker-open', ['model', 'orient', 'suggest']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
let paneling = false;
function panel() {
  if (paneling) return; paneling = true; // taking out a focused box can fire its change event, which must not draw again
  try { drawPanel() } finally { paneling = false } }
function drawPanel() {
  const c = $('al-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details data-t="${id}" data-g="design" ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('al-undo').disabled = !hist.length; $('al-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
let pend = 0; const soon = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; update() }) }; // a slider can fire faster than a big model can be worked out
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, hard = () => { update(); panel(); commit() };
const load = o => { P = clean(o); SUG = null; if (MD) remount(); hard() };

/* ---------- editing ---------- */
const setP = (k, v) => { P[k] = v; if (['h', 'nozzle', 'ovh', 'up'].includes(k)) SUG = null };
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p; if (!k || !R[k]) return; const v = parseFloat(t.value); if (!Number.isFinite(v) || v < R[k][1] || v > R[k][2]) return;
  setP(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); sums(); soon(); later() });
root.addEventListener('change', e => { if (e.target.id === 'al-lines' || e.target.id === 'al-edges') { P[e.target.id === 'al-lines' ? 'lines' : 'edges'] = e.target.checked; paint(); return commit() } if (e.target.dataset.sc !== undefined) return resize(parseFloat(e.target.value) / 100); if (e.target.dataset.p) { panel(); commit() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.mode) { P.mode = d.mode; paint(); return commit() }
  if (d.seg) { const v = d.seg === 'nozzle' ? +d.val : d.val; if (d.seg === 'up') { setP('up', v); if (MD) { remount(); SUG = null } return hard() } setP(d.seg, v); return hard() }
  if (d.h) { setP('h', +d.h); return hard() }
  if (d.sug) { const c = SUG[+d.sug]; if (c) { Object.assign(P, {tilt: c.o.tilt, azim: c.o.azim, spin: c.o.spin}); return hard() } return }
  switch (d.act) {
    case 'open': return $('al-model').click();
    case 'drop': MD = null; SUG = null; clear(); say('Removed the model'); return hard();
    case 'asis': Object.assign(P, {tilt: 0, azim: 0, spin: 0}); return hard();
    case 'flip': { const u = AG.upOf(P), o = AG.fromUp([-u[0], -u[1], -u[2]], P.spin); Object.assign(P, o); return hard() }
    case 'flat': { const f = MD && AG.flatFaces(MD.M, 1)[0]; if (!f) return say('No large flat face was found.'); const o = AG.fromUp(f, AG.bestSpin(MD.M, f)); Object.assign(P, o); return hard() }
    case 'fitspin': if (MD) { const u = AG.upOf(P); Object.assign(P, AG.fromUp(u, AG.bestSpin(MD.M, u))); hard() } return;
    case 'find': return find();
    case 'fit': if (MD && MD.rep) { const z = MD.rep.size, f = Math.min(P.bedZ / z[2], Math.max(Math.min(P.bedX / z[0], P.bedY / z[1]), Math.min(P.bedX / z[1], P.bedY / z[0]))) * .95; resize(MD.scale * f, `Scaled to ${(MD.scale * f * 100).toFixed(1)}% so it fits the bed.`) } return;
    case 'mm': if (MD) resize(MD.scale * 1000, 'Made ×1000.'); return;
  } });
function resize(k, msg) { if (!MD || !(k > 1e-6) || !(k < 1e6)) return panel(); MD.scale = k; SUG = null; remount(); if (msg) say(msg); hard() }
const goto = s => { last = s; P = clean(JSON.parse(s)); SUG = null; if (MD) remount(); try { localStorage.setItem(LS, last) } catch (e) {} panel(); update() },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); slopes(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- the model ---------- */
// the file's own up axis, turned to z (the same turns as the Base maker)
function upFix(t, up, k = 1) { if (up === 'z' && k === 1) return t; const o = new Float32Array(t.length);
  for (let i = 0; i < t.length; i += 3) { const x = t[i] * k, y = t[i + 1] * k, z = t[i + 2] * k; if (up === 'z') { o[i] = x; o[i + 1] = y; o[i + 2] = z } else if (up === 'y') { o[i] = x; o[i + 1] = -z; o[i + 2] = y } else if (up === 'x') { o[i] = -z; o[i + 1] = y; o[i + 2] = x } else { o[i] = x; o[i + 1] = -y; o[i + 2] = -z } } return o }
// a model in metres or centimetres arrives tiny: the unit that makes it 20 to 300 mm is the likely one
function guessScale(raw) { let lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30]; for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++) { const v = raw[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v }
  const d = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); if (!(d > 0) || d >= 5) return {k: 1, d};
  for (const k of [1000, 100, 10, 25.4]) if (d * k >= 20 && d * k <= 300) return {k, d}; return {k: 1, d} }
function adopt(raw, name) { const g = guessScale(raw), M = AG.prep(upFix(raw, P.up, g.k)); MD = {raw, M, name, scale: g.k}; SUG = null; Object.assign(P, {tilt: 0, azim: 0, spin: 0}); clipAll = true; mount();
  say(g.k === 1 ? `Opened ${name}` : `${name} was only ${g.d.toPrecision(2)} mm across, so it looks like ${g.k === 1000 ? 'metres' : g.k === 100 ? 'centimetres' : g.k === 25.4 ? 'inches' : 'a different unit'}. I made it ${g.k === 25.4 ? '' : '×'}${g.k} (${(g.d * g.k).toFixed(0)} mm). Change Size under Model if that is wrong.`); hard() }
async function openModel(f) { if (!f) return;
  try { say('Reading the model…'); adopt(await BaseModel.read(f), f.name) }
  catch (x) { console.error(x); say(x && x.message || 'That model could not be read.') } }
function remount() { try { MD.M = AG.prep(upFix(MD.raw, P.up, MD.scale)); mount() } catch (x) { say(x.message) } }
const fits = r => r.size[2] <= P.bedZ && (r.size[0] <= P.bedX && r.size[1] <= P.bedY || r.size[0] <= P.bedY && r.size[1] <= P.bedX);
$('al-model').onchange = e => { const f = e.target.files[0]; e.target.value = ''; openModel(f) };
$('al-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.tilt !== 'number') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not an Align design.') } };

/* ---------- finding angles ---------- */
function find() { if (!MD || busy) return; busy = true; say('Trying the angles…');
  setTimeout(() => { try { const s = set(), L = AG.suggest(MD.M, s, {detail: P.wd, support: P.ws, speed: P.wt, grip: P.wg});
      SUG = L.map(c => { const o = AG.fromUp(c.u, AG.bestSpin(MD.M, c.u)); return {name: c.name, o, r: AG.report(MD.M, o, s)} }); say(`Found ${SUG.length} angles. Pick one to try it.`) }
    catch (x) { console.error(x); say('The angles could not be tried for this model.') } busy = false; panel() }, 30) }

/* ---------- 3D ---------- */
const host = $('al-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 12000); cam.up.set(0, 0, 1); scene.add(cam);
const all = new THREE.Group(); scene.add(all);
let yaw = .5, pit = .6, zoom = 1, raf = 0, mesh = null, grid = null, geo = null;
const U = {uH: {value: .2}, uMode: {value: 0}, uLines: {value: 0}, uEdges: {value: 0}, uClip: {value: 1e9}, uBase: {value: new THREE.Color('#c4c8cf')}};
const mat = new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide,
  vertexShader: 'attribute vec3 heat; varying vec3 vN; varying vec3 vC; varying float vZ; void main(){ vN = normalize(normalMatrix * normal); vC = heat; vec4 w = modelMatrix * vec4(position,1.0); vZ = w.z; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uH, uClip, uLines, uEdges; uniform int uMode; uniform vec3 uBase; varying vec3 vN; varying vec3 vC; varying float vZ;
    void main(){ if (vZ > uClip) discard; if (!gl_FrontFacing && uClip < 1e8) { gl_FragColor = vec4(.96,.62,.28,1.0); return; }
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = .38 + .55 * max(dot(n, normalize(vec3(-.4,.55,.75))), 0.0) + .25 * max(dot(n, normalize(vec3(.7,-.2,.4))), 0.0);
      vec3 c = uMode == 0 ? uBase * l : mix(vC * (.5 + .5 * l), vC, .35);
      if (uLines > .5) { float q = vZ / uH, t = fract(q), w = fwidth(q), fade = 1.0 - smoothstep(.25, .7, w); c *= 1.0 - .38 * fade * (1.0 - smoothstep(0.0, .22, t)); c *= 1.0 - .05 * fade * step(.5, fract(q * .5)); }
      if (uEdges > .5) { float q = vZ / uH, w = max(fwidth(q), 1e-6), d = abs(fract(q + .5) - .5) / w, line = (1.0 - smoothstep(.4, 1.3, d)) * (1.0 - smoothstep(.22, .42, w)); // a thin line at every layer, as sharp as the screen allows
        float Q = q / 10.0, W = w / 10.0, D = abs(fract(Q + .5) - .5) / W, major = (1.0 - smoothstep(.6, 1.8, D)) * (1.0 - smoothstep(.22, .42, W)); // and a stronger one every ten layers
        c = mix(c, vec3(.03, .04, .06), clamp(max(line * .8, major), 0.0, 1.0)); }
      gl_FragColor = vec4(c, 1.0); }`});
function gridBuild() { if (grid) { all.remove(grid); grid.geometry.dispose(); grid.material.dispose() }
  const w = P.bedX, d = P.bedY, pts = []; for (let x = -Math.floor(w / 20) * 10; x <= w / 2 + 1e-6; x += 10) pts.push(x, -d / 2, 0, x, d / 2, 0); for (let y = -Math.floor(d / 20) * 10; y <= d / 2 + 1e-6; y += 10) pts.push(-w / 2, y, 0, w / 2, y, 0);
  pts.push(-w / 2, -d / 2, 0, w / 2, -d / 2, 0, w / 2, -d / 2, 0, w / 2, d / 2, 0, w / 2, d / 2, 0, -w / 2, d / 2, 0, -w / 2, d / 2, 0, -w / 2, -d / 2, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); grid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color: new THREE.Color(Shell.color('--mut', root)), transparent: true, opacity: .28})); all.add(grid) }
function clear() { if (mesh) { all.remove(mesh); mesh = null } if (geo) { geo.dispose(); geo = null } buf = null; paint() }
function mount() { clear(); const M = MD.M, nrm = new Float32Array(M.n * 9);
  for (let t = 0; t < M.n; t++) for (let k = 0; k < 3; k++) { nrm[t * 9 + k * 3] = M.nrm[t * 3]; nrm[t * 9 + k * 3 + 1] = M.nrm[t * 3 + 1]; nrm[t * 9 + k * 3 + 2] = M.nrm[t * 3 + 2] }
  buf = new Float32Array(M.n * 9); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(M.tris, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setAttribute('heat', new THREE.BufferAttribute(buf, 3));
  mesh = new THREE.Mesh(geo, mat); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; all.add(mesh) }
function render() { raf = 0; if (!ren) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const sz = MD && MD.pl ? MD.pl.size : [60, 60, 60], r = Math.max(Math.hypot(sz[0], sz[1], sz[2]) / 2 * 1.15, 25), f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom, zc = sz[2] / 2;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, zc + Math.sin(pit) * d); cam.lookAt(0, 0, zc); cam.setViewOffset(w, h, 0, h * .03, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine,label') || !host.classList.contains('on')) return; pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(4, Math.max(.2, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(4, Math.max(.2, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false});
  host.addEventListener('dragover', e => { e.preventDefault() }); host.addEventListener('drop', e => { e.preventDefault(); openModel(e.dataTransfer.files[0]) }) }
new ResizeObserver(() => { slopes(); render() }).observe(host.parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { slopes(); ask() } });

/* the look of the model: mode, layer lines, section */
function paint() { const m = P.mode; U.uMode.value = m === 'shaded' ? 0 : 1; U.uLines.value = P.lines ? 1 : 0; U.uEdges.value = P.edges ? 1 : 0; U.uH.value = P.h; U.uClip.value = MD && !clipAll ? clipN * P.h - 1e-4 : 1e9;
  root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); $('al-lines').checked = P.lines; $('al-edges').checked = P.edges;
  if (MD && m !== 'shaded' && buf) { AG.heat(MD.M, P, set(), m, buf); geo.attributes.heat.needsUpdate = true }
  const g = $('al-lgd'); g.hidden = !MD || m === 'shaded';
  if (m === 'steps') g.innerHTML = `Layer steps<i></i><span><span>none</span><span>tall</span></span><span style="display:block;margin-top:3px">Red: steps as tall as a ${AG.STEP_RED} mm layer</span>`;
  else if (m === 'over') g.innerHTML = `Overhangs<i></i><span><span>safe</span><span>over ${P.ovh}°</span></span><span style="display:block;margin-top:3px"><em></em>On the plate</span>`;
  ask() }
const clip = () => { const bar = $('al-clipbar'), n = $('al-clip'); bar.hidden = !MD || !MD.rep; if (!MD || !MD.rep) return; const L = Math.min(3000, MD.rep.layers); n.max = L; if (clipAll) clipN = L; clipN = Math.min(clipN, L); n.value = clipN; $('al-clipn').textContent = clipAll ? `all ${L}` : `${clipN} of ${L}` };
$('al-clip').oninput = e => { clipN = +e.target.value; clipAll = clipN >= +e.target.max; clip(); paint() };

/* everything that follows from the model, angle and settings */
function update() {
  const empty = $('al-empty'); empty.hidden = !!MD; if (!MD) { $('al-st').textContent = ren ? 'No model yet' : 'This browser cannot show 3D.'; $('al-notes').textContent = ''; $('al-clipbar').hidden = true; slopes(); paint(); Shell.tell('align'); return }
  const s = set(), pl = MD.pl = AG.place(MD.M, P), e = pl.R; mesh.matrix.set(e[0], e[1], e[2], pl.t[0], e[3], e[4], e[5], pl.t[1], e[6], e[7], e[8], pl.t[2], 0, 0, 0, 1); mesh.matrixWorldNeedsUpdate = true;
  const r = MD.rep = AG.report(MD.M, P, s); clip(); paint(); slopes();
  const ok = fits(r);
  const n = $('al-notes'); n.textContent = '';
  for (const t of [`${r.size.map(mm).join(' × ')} mm, ${r.layers.toLocaleString()} layers at ${P.h} mm. ${ok ? 'Fits the bed.' : 'Does not fit the bed at this angle. Fit to the bed under Model scales it down.'}`,
    `Layer steps show on ${pct(r.seen)} of the surface. About ${pct(r.support)} (${(r.supportMm2 / 100).toFixed(1)} cm²) leans out past ${P.ovh}° and needs support.`, `${pct(r.bed)} of the surface lies on the plate.`]) { const l = document.createElement('li'); l.textContent = t; n.append(l) }
  $('al-st').textContent = `${r.size.map(mm).join(' × ')} mm, about ${(MD.M.vol * .00124).toFixed(0)} g`; Shell.tell('align'); sums(); ask() }

/* ---------- the slopes view: how much of the surface sits at each angle ---------- */
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join()})`;
function slopes() { const el = $('al-gslope'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  if (!MD || !MD.rep) { el.innerHTML = `<text x="${w / 2}" y="${h / 2}" text-anchor="middle" class="mut">Open a model to see its slopes.</text>`; return }
  const r = MD.rep, s = set(), pad = {l: 44, r: 20, t: 44, b: 40}, one = h < 300, ch = one ? h : (h - 20) / 2, cw = w - pad.l - pad.r; if (cw < 60 || ch < 90) { el.innerHTML = ''; return }
  const chart = (y0, title, note, arr, color, lim) => { const mx = Math.max(...arr, 1e-9), bw = cw / AG.BINS; let o = one ? '' : `<text x="${pad.l}" y="${y0 + 14}" style="font-weight:700;font-size:14px">${title}</text><text x="${pad.l}" y="${y0 + 31}" class="mut">${note}</text>`;
    const top = y0 + (one ? 26 : 40), bot = y0 + ch - (one ? 22 : 30), H = bot - top;
    arr.forEach((a, i) => { const bh = a / mx * H; o += `<rect x="${(pad.l + i * bw + 1).toFixed(1)}" y="${(bot - bh).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${css(color(i))}"><title>${i * 5}° to ${i * 5 + 5}°: ${pct(a / r.total)} of the surface</title></rect>` });
    o += `<path d="M${pad.l} ${bot}H${pad.l + cw}" stroke="var(--line)"/><text x="${pad.l}" y="${bot + 16}" class="mut">0°</text><text x="${pad.l + cw / 2}" y="${bot + 16}" text-anchor="middle" class="mut">45°</text><text x="${pad.l + cw}" y="${bot + 16}" text-anchor="end" class="mut">90°</text><text x="${pad.l - 6}" y="${top + 10}" text-anchor="end" class="mut">${pct(mx / r.total)}</text>`;
    if (lim !== undefined) o += `<path d="M${pad.l + lim / 90 * cw} ${top}V${bot}" stroke="var(--ink)" stroke-dasharray="4 4"/><text x="${pad.l + lim / 90 * cw + 5}" y="${top + 10}">limit ${lim}°</text>`; return o };
  el.innerHTML = chart(0, 'Slope of the surface', 'Flat is 0°, a wall is 90°. Red bars are where layer steps show.', r.stairs, i => AG.ramp(AG.steps(Math.cos((i + .5) * 5 * Math.PI / 180), s) / AG.STEP_RED))
    + (one ? '' : chart(ch + 20, 'Overhangs', 'Downward surfaces: 0° is a wall, 90° a ceiling. Past the limit they need support.', r.over, i => AG.ramp(((i + .5) * 5 - (P.ovh - 20)) / 20), P.ovh)) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('al-mf3').hidden = false;
const say = t => $('al-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'model', base = () => 'align';
function out(ext) { if (!MD) return say('Open a model first.'); if (!SG) return say('The modeller is still loading.');
  const nm = ascii(MD.name.replace(/\.[^.]+$/, '')), o = AG.oriented(MD.M, P), part = {name: nm, rgb: [.8, .8, .8], tris: o.tris}, f = nm + '-aligned', big = MD.M.n > 300000;
  if (ext === '3mf' && big) return say('A model this large is better as STL: a 3MF would be huge and slow to write.');
  const fits = o.size[2] <= P.bedZ && (o.size[0] <= P.bedX && o.size[1] <= P.bedY || o.size[0] <= P.bedY && o.size[1] <= P.bedX);
  save(ext === 'stl' ? f + '.stl' : f + '.3mf', ext === 'stl' ? SG.stl([part]) : SG.mf3([part], [P.bedX, P.bedY])); if (!fits) setTimeout(() => say('Saved, but this angle does not fit the bed.'), 50) }
$('al-stl').onclick = () => out('stl'); $('al-step').onclick = () => {}; $('al-mf3').onclick = () => out('3mf');

panel(); gridBuild(); update();
Prefs.onChange(() => { gridBuild(); ask() });
Shell.add('align', {base, json: () => strip(P), load, undo, redo, reset: () => { load(DEF()) }, openFile: () => $('al-file').click(), say, save, vol: () => MD ? MD.M.vol : 0, bed: o => { Object.assign(P, {bedX: o.bedX, bedY: o.bedY, bedZ: o.bedZ}); gridBuild(); panel(); update() },
  home() { yaw = .5; pit = .6; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { gridBuild(); slopes(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); $('al-st').textContent = MD ? $('al-st').textContent : 'No model yet' }).catch(e => { console.error(e); $('al-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__align = {get ren() { return ren }, get mesh() { return mesh }, get cam() { return cam }, get P() { return P }, get MD() { return MD }, get SUG() { return SUG }, setModel: (tris, name = 'test') => { MD = {raw: tris, M: AG.prep(upFix(tris, P.up)), name, scale: 1}; SUG = null; mount(); hard() }, adopt, resize, set: o => { P = clean({...P, ...o}); SUG = null; if (MD) remount(); hard() }, find: () => { find(); return new Promise(r => { const t = setInterval(() => { if (!busy) { clearInterval(t); r(SUG) } }, 20) }) },
  out: ext => out(ext), mode: m => { P.mode = m; paint() }, get U() { return U }, bytes: ext => { const o = AG.oriented(MD.M, P), part = {name: 'x', rgb: [.8, .8, .8], tris: o.tris}; return ext === 'stl' ? SG.stl([part]) : SG.mf3([part], [P.bedX, P.bedY]) }};
}
