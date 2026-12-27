/* Case maker: a standing display case with glass on four sides. Controls, views and export. */
{
const $ = id => document.getElementById(id), root = $('tool-cases'), LS = 'case-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = CASE_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const PRE = {
  'Figurine case': () => ({}),
  'Small mini case': () => ({iw: 60, id: 60, ih: 80, bh: 16, lh: 12, rim: 8, labW: 36, labH: 8}),
  'Tall collectable': () => ({iw: 90, id: 90, ih: 220, bh: 24, lh: 16, rim: 10, labW: 50}),
  'Wide shelf case': () => ({iw: 180, id: 70, ih: 110, bh: 20, lh: 14, labW: 90, cable: true}),
  'Glass 5 mm': () => ({iw: 120, id: 100, ih: 140, gt: 5, gd: 10, rim: 11, bh: 24, lh: 16})};

/* [label, min, max, step, unit] */
const R = {iw: ['Width inside the glass', 30, 220, 1, 'mm'], id: ['Depth inside the glass', 30, 220, 1, 'mm'], ih: ['Height between plinth and lid', 30, 300, 1, 'mm'],
  gt: ['Glass thickness', 2, 8, .5, 'mm'], clr: ['Play round the glass', 0, 1, .05, 'mm'], rim: ['Wall outside the groove', 4, 20, .5, 'mm'], gd: ['Groove depth', 4, 16, .5, 'mm'],
  bh: ['Plinth height', 10, 60, 1, 'mm'], lh: ['Lid height', 10, 50, 1, 'mm'], cr: ['Round the corners', 0, 20, .5, 'mm'],
  labW: ['Label width', 10, 200, 1, 'mm'], labH: ['Label height', 4, 40, .5, 'mm'], cableD: ['Cable hole size', 4, 16, .5, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const MATS = Object.entries(CASE_MATERIALS).map(([k, m]) => [k, m[0]]);
const E = {material: MATS};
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
  p.colors = [{name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, '#3a3d44'), finish: Finish.clean(c.finish, c.name)}];
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, SG = null, X = null, tm = 0, ht = 0, colSel = false;
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { label = label || '';  const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'x-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="x-p-${k}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o) => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const FILS = () => `<ul class="fils"><li class="${colSel ? 'sel' : ''}"><button data-cs="1" aria-expanded="${colSel}"><i style="background:${P.colors[0].hex}"></i><b>${esc(P.colors[0].name)}</b><small>${P.colors[0].finish === 'basic' ? '' : Finish.label(P.colors[0].finish)}</small></button>${colSel ? `<div class="slot"><input type="color" data-col="0" value="${P.colors[0].hex}" aria-label="Colour"><input class="txt" data-cname="0" maxlength="24" value="${esc(P.colors[0].name)}" aria-label="Name of the colour"><select class="txt fin" data-cfin="0" aria-label="Finish">${Finish.options(P.colors[0].finish)}</select><button data-fil="0">From my filaments</button></div>` : ''}</li></ul>`;
const glassBody = () => { let h = sl('iw') + sl('id') + sl('ih') + sl('gt') + sl('clr') + sl('gd') + help('The glass is bought, and stands in a groove in the plinth and in the lid. Front and back panes run the full width, and the side panes fit between them. The page lists the pane sizes to order.');
  if (X && !X.empty) h += help(`Order: 2 panes of ${(P.iw + 2 * P.gt).toFixed(1)} × ${X.glassSizes[0].h.toFixed(1)} mm and 2 panes of ${P.id.toFixed(1)} × ${X.glassSizes[0].h.toFixed(1)} mm, ${P.gt} mm thick.`, 1); return h };
const bodyBody = () => sl('rim') + sl('bh') + sl('lh') + sl('cr') + help('The plinth and the lid have the same outline. A wider wall outside the groove makes them sturdier.');
const extrasBody = () => chk('label', 'Label recess in the front of the plinth') + (P.label ? sl('labW') + sl('labH') + help('A shallow recess, 1.6 mm deep, for a printed plate or a paper label. Print the plate in another colour, or glue a label in.') : '')
  + chk('cable', 'Cable hole in the back, for an LED strip') + (P.cable ? sl('cableD') + help('A tunnel under the groove from the back of the plinth, then a hole up into the case.') : '');
const secs = [
  ['start', 'Start', () => `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>` + help('A standing case: a plinth, a lid and four panes of glass or clear acrylic that you buy. The lid lifts off. Printed in one colour.', 1), () => ''],
  ['glass', 'Glass and size', glassBody, () => `${P.iw} × ${P.id} × ${P.ih} mm`],
  ['body', 'Plinth and lid', bodyBody, () => `${P.bh} + ${P.lh} mm`],
  ['extras', 'Label and cable', extrasBody, () => P.label || P.cable ? [P.label && 'Label', P.cable && 'Cable'].filter(Boolean).join(', ') : 'None'],
  ['material', 'Material', () => pick('material', 'Material', MATS) + help('Lights in the case warm it. PLA softens at about 50 °C, PETG at 70.'), () => (CASE_MATERIALS[P.material] || [''])[0]],
  ['colours', 'Colour', FILS, () => `<i style="background:${P.colors[0].hex}"></i>`],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`]];
const COLS = {1: [['start', 'glass', 'body', 'extras', 'material', 'colours', 'printer']], 2: [['start', 'glass', 'body'], ['extras', 'material', 'colours', 'printer']], 3: [['start', 'glass'], ['body', 'extras'], ['material', 'colours', 'printer']]};
const opens = Panels.open('case-maker-open', ['start', 'glass']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('x-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).filter(s => !s[4] || s[4]()).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('x-undo').disabled = !hist.length; $('x-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(120, X && X.ms > 300 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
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
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), colors: P.colors, bedX: P.bedX, bedY: P.bedY, layer: P.layer, material: P.material}) });
$('x-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.iw !== 'number') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a case design.') } };
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('x-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = -.55, pit = .55, zoom = 1, raf = 0, an = 0, junk = [], mats = [];
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(X.tris, 3)); g.computeVertexNormals(); const l = new THREE.EdgesGeometry(g, 28);
  const m = new THREE.MeshStandardMaterial({roughness: .45, metalness: .1, flatShading: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide}), k = new THREE.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .2});
  mats.push([m, k]); junk.push(g, l, m, k); all.add(new THREE.Mesh(g, m), new THREE.LineSegments(l, k));
  const gg = new THREE.MeshPhysicalMaterial({color: 0xbfe3ff, transparent: true, opacity: .22, roughness: .05, metalness: 0, side: THREE.DoubleSide, depthWrite: false}); junk.push(gg);
  for (const b of X.glass) { const bx = new THREE.BoxGeometry(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]); bx.translate((b.max[0] + b.min[0]) / 2, (b.max[1] + b.min[1]) / 2, (b.max[2] + b.min[2]) / 2); const e = new THREE.EdgesGeometry(bx), ln = new THREE.LineBasicMaterial({color: 0x9ccdf2, transparent: true, opacity: .6}); junk.push(bx, e, ln); const ms = new THREE.Mesh(bx, gg); ms.renderOrder = 2; all.add(ms, new THREE.LineSegments(e, ln)) }
  all.position.set(-(X.bb.min[0] + X.bb.max[0]) / 2, -(X.bb.min[1] + X.bb.max[1]) / 2, -(X.bb.min[2] + X.bb.max[2]) / 2); tint() }
const tint = () => { hemi.intensity = 1.3; mats.forEach(([m]) => { const c = P.colors[0]; m.color.set(c.hex); Finish.apply(m, c.finish, [.45, .1, 0]) }) };
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(X.bb.max[0] - X.bb.min[0], X.bb.max[1] - X.bb.min[1], X.bb.max[2] - X.bb.min[2]) / 2 * .95, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
function turnTo(b) { cancelAnimationFrame(an); const p0 = pit, p1 = (b ? -1 : 1) * Math.max(.5, Math.abs(pit)), t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const go = t => { const k = still ? 1 : Math.min(1, (t - t0) / 700), e = k * k * (3 - 2 * k); pit = p0 + (p1 - p0) * e; ask(); if (k < 1) an = requestAnimationFrame(go) }; an = requestAnimationFrame(go) }
$('x-flip').onclick = () => turnTo(pit > 0);
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; cancelAnimationFrame(an); pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }

/* ---------- 2D ---------- */
const fill = () => P.colors[0].hex;
const pathOf = (a, s, ox, oy) => a.map(p => 'M' + p.map(q => ((q[0] - ox) * s).toFixed(2) + ' ' + (-(q[1] - oy) * s).toFixed(2)).join('L') + 'z').join('');
function outline(el, polys, mini, big, note, extra) {
  const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const pad = mini ? 3 : big ? 46 : 28;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of polys) for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]) }
  const s = Math.min((w - 2 * pad) / Math.max(1, x1 - x0), (h - 2 * pad) / Math.max(1, y1 - y0)), ox = (x0 + x1) / 2, oy = (y0 + y1) / 2; let o = `<path fill="${fill()}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".8" d="${pathOf(polys, s, ox, oy)}"/>`;
  if (extra) o += extra(s, ox, oy);
  if (big) { const y = (y1 - oy) * s + 20, x = (x1 - x0) * s / 2; o += `<path stroke="var(--dim)" d="M${-x} ${y}H${x}M${-x} ${y - 4}v8M${x} ${y - 4}v8"/><text y="${y + 14}" text-anchor="middle">${note(x1 - x0, y1 - y0)}</text>` }
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
function sectionSvg(el) {
  const big = el.parentNode.classList.contains('on'); if (!X) return;
  outline(el, X.sec, false, big, (a, b) => `${a.toFixed(0)} mm across, ${b.toFixed(0)} mm high`, (s, ox, oy) => X.secGlass.map(g => `<rect x="${((g.x0 - ox) * s).toFixed(1)}" y="${(-(g.z1 - oy) * s).toFixed(1)}" width="${((g.x1 - g.x0) * s).toFixed(1)}" height="${((g.z1 - g.z0) * s).toFixed(1)}" fill="#9ccdf2" fill-opacity=".55" stroke="#6fa9d6" stroke-width=".8"/>`).join('')) }
const glassRects = (rs, f) => (s, ox, oy) => rs.map(g => { const [a, b, c, d] = f(g); return `<rect x="${((a - ox) * s).toFixed(1)}" y="${(-(d - oy) * s).toFixed(1)}" width="${((b - a) * s).toFixed(1)}" height="${((d - c) * s).toFixed(1)}" fill="#9ccdf2" fill-opacity=".45" stroke="#6fa9d6" stroke-width=".8"/>` }).join('');
function draw2d() { if (!X || X.empty || root.hidden) return; const big = id => $(id).parentNode.classList.contains('on');
  outline($('x-gtop'), X.top, false, big('x-gtop'), (a, b) => `${a.toFixed(0)} mm wide, ${b.toFixed(0)} mm deep`, glassRects(X.topGlass, g => [g.x0, g.x1, g.y0, g.y1]));
  outline($('x-gside'), X.side, false, big('x-gside'), (a, b) => `${a.toFixed(0)} mm wide, ${b.toFixed(0)} mm tall`, glassRects(X.sideGlass, g => [g.x0, g.x1, g.z0, g.z1]));
  sectionSvg($('x-gsec')) }
const paint = () => { tint(); draw2d(); ask() };
new ResizeObserver(() => { draw2d(); render() }).observe($('x-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });

/* ---------- build ---------- */
const notesOf = n => { const e = $('x-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); X = null; $('x-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); draw2d(); render(); $('x-st').textContent = 'Nothing to show'; Shell.tell('cases'); panel(); notesOf(X.notes); return }
  scene3(); draw2d(); render();
  $('x-st').textContent = `${X.W.toFixed(0)} × ${X.D.toFixed(0)} × ${X.hgt.toFixed(0)} mm, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('cases'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('x-mf3').hidden = false;
const say = t => $('x-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `case-${P.iw}x${P.id}x${P.ih}mm`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const onPlate = () => [{slot: 0, name: ascii(P.colors[0].name), rgb: rgb(P.colors[0].hex), tris: X.print, list: [X.print]}];
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const L = onPlate(), b = base();
  if (ext === 'stl') save(b + '.stl', SG.stl(L)); else if (ext === 'step') save(b + '.step', SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'Case', .06, .9999999, 2e-4)); else save(b + '.3mf', SG.mf3(L, [P.bedX, P.bedY])) }
$('x-stl').onclick = () => out('stl'); $('x-step').onclick = () => out('step'); $('x-mf3').onclick = () => out('3mf');

panel();
Shell.add('cases', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('x-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { cancelAnimationFrame(an); yaw = -.55; pit = .55; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); G = CaseGeom(THREE, w, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('x-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__case = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), DEF,
  out: ext => ext === 'stl' ? [...SG.stl(onPlate())] : SG.step(onPlate().map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'c', .06, .9999999, 2e-4), plate: () => onPlate().map(c => ({slot: c.slot, tris: c.tris})), get P() { return P }, get X() { return X }};
}
