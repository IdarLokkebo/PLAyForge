/* Crafting tools: picking trays, a bead organizer and a spoon and needle handle. Controls, views and export. */
{
const $ = id => document.getElementById(id), root = $('tool-crafting'), LS = 'playforge-craft';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = CRAFT_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const MIDI = {bead: 'midi', ...CRAFT_BEADS.midi, n: 8, cols: 8, rows: 6, ridge: 1.2, orib: 1, oridge: 1.2, bwall: 1.4};
const PRE = {
  'Ridged tray, mini beads': () => ({item: 'tray', tstyle: 'ridged'}),
  'Ridged tray, midi beads': () => ({item: 'tray', tstyle: 'ridged', ...MIDI}),
  'Plain tray with a pouring corner': () => ({item: 'tray', tstyle: 'plain'}),
  'Organizer with lid, mini beads': () => ({item: 'organizer'}),
  'Organizer with lid, midi beads': () => ({item: 'organizer', ...MIDI}),
  'Spoon and needle handle': () => ({item: 'needle', endA: 'spoon', endB: 'needle', nd: 1, hold: 'glue'}),
  'Needle on both ends': () => ({item: 'needle', endA: 'needle', endB: 'needle', nd: 1, nd2: .6, hold: 'screw'})};

/* [label, min, max, step, unit] */
const R = {bd: ['Bead width', 1.5, 10, .05, 'mm'], bh: ['Bead height', 1.5, 10, .05, 'mm'], play: ['Room round a bead', 0, 1, .05, 'mm'],
  n: ['Grooves', 1, 40, 1, ''], tl: ['Length', 20, 200, 1, 'mm'], ridge: ['Ridge between grooves', .4, 3, .05, 'mm'], tfl: ['Floor under the grooves', .6, 4, .1, 'mm'], twall: ['Wall', .8, 4, .1, 'mm'], wh: ['Wall above the ridges', 1, 15, .5, 'mm'], cr: ['Round the corners', 0, 12, .5, 'mm'],
  pw: ['Width', 20, 200, 1, 'mm'], pdp: ['Depth', 20, 200, 1, 'mm'], ph: ['Height', 3, 30, .5, 'mm'], spout: ['Pouring corner', 5, 60, 1, 'mm'],
  rows: ['Rows (one colour each)', 1, 24, 1, ''], cols: ['Beads in a row', 1, 40, 1, ''], orib: ['Rib between beads', .4, 3, .05, 'mm'], oridge: ['Ridge between rows', .4, 3, .05, 'mm'], ofl: ['Floor', .6, 4, .1, 'mm'], owall: ['Wall', .8, 4, .1, 'mm'], lt: ['Lid thickness', .8, 4, .1, 'mm'], lc: ['Play round the lid plug', 0, .8, .05, 'mm'],
  len: ['Length', 60, 250, 1, 'mm'], w: ['Width in the middle', 6, 30, .5, 'mm'], wend: ['Width at the ends', 4, 20, .5, 'mm'], th: ['Thickness', 3, 14, .1, 'mm'],
  nd: ['Needle width, end B', .2, 5, .05, 'mm'], nd2: ['Needle width, end A', .2, 5, .05, 'mm'], nfit: ['Play round the needle', -.2, .6, .01, 'mm'], bore: ['Depth of the needle hole', 6, 40, 1, 'mm'],
  bl: ['Spoon length', 10, 40, .5, 'mm'], bw: ['Spoon width', 8, 30, .5, 'mm'], bdp: ['Spoon depth', 2, 14, .5, 'mm'], bwall: ['Spoon wall', .6, 3, .1, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const E = {item: ['tray', 'organizer', 'needle'].map(k => [k]), tstyle: ['ridged', 'plain'].map(k => [k]), bead: ['mini', 'midi', 'own'].map(k => [k]), hold: ['glue', 'screw'].map(k => [k]),
  endA: ['spoon', 'needle', 'plain'].map(k => [k]), endB: ['spoon', 'needle', 'plain'].map(k => [k]), screw: Object.keys(CRAFT_NUTS).map(k => [k])};
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; return !Number.isFinite(v) ? d : r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.some(q => q[0] === v) ? d : v.slice(0, 80) }
  return v };
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (k !== 'plate_c') p[k] = val(k, o[k], d[k]);
  const c = o.plate_c && typeof o.plate_c === 'object' ? o.plate_c : d.plate_c;
  p.plate_c = {name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, d.plate_c.hex), finish: Finish.clean(c.finish, c.name)};
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, SG = null, X = null, tm = 0, ht = 0, colSel = false;
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'cfp-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o) => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="cf-p-${k}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const isNeedle = () => P.item === 'needle';
const beadBody = () => seg('bead', 'Bead size', [['mini', 'Mini 2.6'], ['midi', 'Midi 5'], ['own', 'Own']]) + sl('bd') + sl('bh') + sl('play')
  + help('The grooves and pockets follow the bead. Mini beads (2.6 mm between pegs) are about 2.5 mm wide, midi (5 mm) 5 mm wide. Measure yours, brands differ a little, and the room round a bead keeps them from sticking.');
const trayBody = () => seg('tstyle', 'Kind', [['ridged', 'Ridged'], ['plain', 'Plain, pouring corner']])
  + (P.tstyle === 'ridged' ? sl('n') + sl('tl') + sl('ridge') + sl('tfl') + sl('twall') + sl('wh') + sl('cr') + (X && !X.empty ? help(`The tray is ${X.parts[0].W.toFixed(0)} mm wide, from the number of grooves.`, 1) : '')
      + help('The beads line up in single file in the grooves and roll out at the open end when you tip the tray. A needle or tweezers picks them one at a time.')
    : sl('pw') + sl('pdp') + sl('ph') + sl('spout') + sl('tfl', 'Floor') + sl('twall') + sl('cr')
      + help('A shallow tray with one corner cut down to the floor, so you can pour the beads into a jar or onto a board.'));
const orgBody = () => sl('rows') + sl('cols') + sl('orib') + sl('oridge') + sl('ofl') + sl('owall')
  + (X && !X.empty ? help(`The box is ${X.parts[0].W.toFixed(0)} × ${X.parts[0].D.toFixed(0)} mm.`, 1) : '')
  + help('Each row is for one colour, and each bead lies in its own pocket. Fill the pockets, put the lid on, and the beads stay sorted.');
const fitBody = () => sl('lt') + sl('lc') + help('The lid has a plug that goes into the box. More play makes it easier to open, less holds it tighter. The lid prints flat, plug up.');
const endsBody = () => seg('endA', 'End A', [['spoon', 'Spoon'], ['needle', 'Needle'], ['plain', 'Round']]) + seg('endB', 'End B', [['spoon', 'Spoon'], ['needle', 'Needle'], ['plain', 'Round']])
  + sl('len') + sl('w') + sl('wend') + sl('th') + help('The handle prints flat, so the spoon opens upwards. The length is the handle only: a needle sticks out beyond it.');
const needleBody = () => (P.endA === 'needle' || P.endB === 'needle' ? (P.endB === 'needle' ? sl('nd') : '') + (P.endA === 'needle' ? sl('nd2') : '') + sl('nfit') + sl('bore')
    + seg('hold', 'Holds the needle with', [['glue', 'Glue'], ['screw', 'Set screw']]) + (P.hold === 'screw' ? pick('screw', 'Screw and nut', Object.keys(CRAFT_NUTS).map(k => [k, k])) + help('A screw runs down through a nut in the top face and presses on the needle. The handle gets thicker if the nut needs room.') : '')
    + help('Enter the width of your own needle, in mm, and the hole is made to fit. Use the play to tune it: 0.05 holds a needle with a drop of glue, a bigger number slides. Measure the needle with calipers.')
    : help('Neither end is a needle. Set an end to Needle to add a hole for your own.'));
const spoonBody = () => (P.endA === 'spoon' || P.endB === 'spoon' ? sl('bl') + sl('bw') + sl('bdp') + sl('bwall') + help('The spoon scoops up a few beads at a time.') : help('Neither end is a spoon.'));
const colBody = () => `<ul class="fils"><li class="${colSel ? 'sel' : ''}"><button data-cs="1" aria-expanded="${colSel}"><i style="background:${P.plate_c.hex}"></i><b>${esc(P.plate_c.name)}</b><small>${P.plate_c.finish === 'basic' ? '' : Finish.label(P.plate_c.finish)}</small></button>${colSel ? `<div class="slot"><input type="color" data-pc="1" value="${P.plate_c.hex}" aria-label="Colour"><input class="txt" data-pname="1" maxlength="24" value="${esc(P.plate_c.name)}" aria-label="Name of the colour"><select class="txt fin" data-pfin="1" aria-label="Finish">${Finish.options(P.plate_c.finish)}</select><button data-fil="1">From my filaments</button></div>` : ''}</li></ul>`
  + help('PLA is fine for all of these. They do not get hot.');
const secs = [
  ['start', 'Start', () => seg('item', 'Make', [['tray', 'Picking tray'], ['organizer', 'Organizer'], ['needle', 'Needle tool']]) + `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>`, () => ({tray: 'Picking tray', organizer: 'Organizer', needle: 'Needle tool'}[P.item])],
  ['beads', 'Bead size', beadBody, () => P.bead === 'own' ? `${P.bd} mm beads` : P.bead === 'mini' ? 'Mini 2.6 mm' : 'Midi 5 mm', () => !isNeedle() || false],
  ['shape', 'Tray', trayBody, () => P.tstyle === 'ridged' ? `${P.n} grooves` : 'Plain', () => P.item === 'tray'],
  ['shape2', 'Box', orgBody, () => `${P.rows} × ${P.cols}`, () => P.item === 'organizer'],
  ['fit', 'Lid', fitBody, () => `${P.lc} mm play`, () => P.item === 'organizer'],
  ['tools', 'Handle', endsBody, () => `${P.len} mm`, () => isNeedle()],
  ['needle', 'Needle', needleBody, () => P.endB === 'needle' ? `${P.nd} mm` : P.endA === 'needle' ? `${P.nd2} mm` : 'None', () => isNeedle()],
  ['spoon', 'Spoon', spoonBody, () => P.endA === 'spoon' || P.endB === 'spoon' ? `${P.bl} × ${P.bw} mm` : 'None', () => isNeedle()],
  ['colours', 'Colour', colBody, () => P.plate_c.name],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`]];
const ICON = {shape2: 'shape', spoon: 'start', needle: 'tools'};
const live = () => secs.filter(s => !s[4] || s[4]());
const colsOf = () => { const L = live().map(s => s[0]), n = Panels.n, per = Math.ceil(L.length / n), o = []; for (let i = 0; i < n; i++) o.push(L.slice(i * per, (i + 1) * per)); return o.filter(c => c.length) };
const opens = Panels.open('craft-open', ['start', 'beads', 'shape', 'shape2', 'tools']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = esc(t) } } });
function whichList() { const o = []; if (X && !X.empty) X.parts.forEach((p, i) => o.push(['p' + i, p.name])); return o.length ? o : [['p0', 'Part']] }
function fillWhich() { const s = $('cf-which'), cur = s.value, o = whichList(); if (s._k === JSON.stringify(o)) return; s._k = JSON.stringify(o); s.innerHTML = o.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); if (o.some(q => q[0] === cur)) s.value = cur }
function panel() {
  const c = $('cf-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = colsOf().map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(ICON[id] === 'shape' ? 'shape' : id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(ICON[id] || id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); fillWhich(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('cf-undo').disabled = !hist.length; $('cf-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(200, X && X.ms > 300 ? X.ms * .6 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.pc) { P.plate_c.hex = t.value; paint(); later(); return }
  if (t.dataset.pname) { P.plate_c.name = t.value || 'Colour'; later(); return }
  if (!k || t.tagName === 'SELECT') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); if (['bd', 'bh'].includes(k) && P.bead !== 'own') { P.bead = 'own'; panel() }
  root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.pc) return panel();
  if (t.dataset.pfin) { P.plate_c.finish = t.value; paint(); commit(); return }
  if (t.id === 'cf-which') return refresh();
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number') { setTimeout(panel, 0); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return;
  if (d.cs) { colSel = !colSel; return panel() }
  if (d.seg === 'bead') { if (d.val !== 'own') { Object.assign(P, CRAFT_BEADS[d.val]); if (d.val === 'midi') Object.assign(P, {n: 8, cols: 8, rows: 6}); else Object.assign(P, {n: 14, cols: 14, rows: 10}) } P.bead = d.val; return hard() }
  if (d.seg) { set(d.seg, d.val); return hard() }
  if (d.fil) return Filaments.pick(f => { P.plate_c = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), plate_c: P.plate_c, bedX: P.bedX, bedY: P.bedY, layer: P.layer}) });
$('cf-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.item !== 'string') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a crafting tool design.') } };
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => ask()));

/* ---------- 3D ---------- */
const host = $('cf-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = -.4, pit = .85, zoom = 1, raf = 0, junk = [], mats = [], span = [0, 0, 0, 0];
const tint = () => { hemi.intensity = 1.3; mats.forEach(m => { const c = P.plate_c; m.color.set(c.hex); Finish.apply(m, c.finish, [.5, .05, 0]) }) };
/* the parts lie side by side, a small gap apart, so the whole kit shows at once */
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  const gap = 10, tot = X.parts.reduce((a, p) => a + p.W, 0) + gap * (X.parts.length - 1); let x = -tot / 2, dmax = 0;
  X.parts.forEach(p => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.tris, 3)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .05, side: THREE.DoubleSide}); mats.push(m); junk.push(g, m); const me = new THREE.Mesh(g, m);
    me.position.set(x - p.bb.min[0], -(p.bb.min[1] + p.bb.max[1]) / 2, 0); all.add(me); x += p.W + gap; dmax = Math.max(dmax, p.D) });
  span = [tot, dmax, Math.max(...X.parts.map(p => p.H))]; all.position.set(0, 0, -span[2] / 2); tint() }
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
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
function refresh() { if (X && !X.empty) { scene3(); ask() } }
const paint = () => { tint(); ask() };
new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) ask() });

/* ---------- build ---------- */
const notesOf = n => { const e = $('cf-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); X = null; $('cf-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); render(); $('cf-st').textContent = 'Nothing to show'; Shell.tell('crafting'); panel(); notesOf(X.notes); return }
  refresh(); render();
  $('cf-st').textContent = `${X.dims}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('crafting'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('cf-mf3').hidden = false;
const say = t => $('cf-msg').textContent = t;
async function save(name, data, type) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], type ? {type} : {})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const base = () => `craft-${P.item}${P.item === 'tray' ? '-' + P.tstyle : ''}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ascii = s => s.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
function onPlate(w) { const p = X.parts[+(w || $('cf-which').value).slice(1)] || X.parts[0]; return [{slot: 0, name: ascii(P.plate_c.name) || 'colour', rgb: rgb(P.plate_c.hex), tris: p.tris, list: [p.tris], file: ascii(p.name)}] }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const L = onPlate(), b = `${base()}-${L[0].file}`;
  if (ext === 'stl') save(b + '.stl', SG.stl(L)); else if (ext === 'step') save(b + '.step', SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'Crafting', .06, .9999999, 2e-4)); else save(b + '.3mf', SG.mf3(L, [P.bedX, P.bedY])) }
$('cf-stl').onclick = () => out('stl'); $('cf-step').onclick = () => out('step'); $('cf-mf3').onclick = () => out('3mf');

panel();
Shell.add('crafting', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('cf-file').click(), say, save, vol: () => X && !X.empty ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { yaw = -.4; pit = .85; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); G = CraftGeom(THREE, w, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('cf-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__craft = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), DEF,
  out: (ext, w) => { const L = onPlate(w); return ext === 'stl' ? [...SG.stl(L)] : SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'c', .06, .9999999, 2e-4) }, get P() { return P }, get X() { return X }};
}
