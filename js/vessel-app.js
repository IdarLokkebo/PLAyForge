/* Vessel maker: bottles drawn as a profile, containers in a few shapes, and the corks, caps and lids that close them. */
{
const $ = id => document.getElementById(id), root = $('tool-vessels'), LS = 'vessel-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const mix = (a, b) => { const o = {...a}; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && a[k] && typeof a[k] === 'object' ? mix(a[k], b[k]) : b[k]; return o };
const DEF = () => { const d = VESSEL_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const BOTTLE = (name, pts, neckLen, o = {}) => ({kind: 'bottle', bottle: {preset: name, pts, neckLen, solid: false, smooth: true, ...o}});
const CONT = (name, o) => ({kind: 'container', cont: {preset: name, ...o}});
const PRE = {
  'Apothecary flask': () => BOTTLE('Apothecary flask', [[20, 0], [27, 3], [30, 12], [30, 40], [27, 56], [18, 66], [12, 72]], 14, {closure: 'screw'}),
  'Wine bottle': () => BOTTLE('Wine bottle', [[28, 0], [33, 2.5], [34, 6], [34, 86], [31, 100], [22, 114], [14, 124]], 26, {closure: 'cork', wall: 2.6, cork: {len: 16, over: 4, taper: .8, rings: 2, ht: 6, top: 'plain'}}),
  'Vial': () => BOTTLE('Vial', [[9, 0], [11, 2], [11, 50], [10, 56]], 10, {closure: 'cork', wall: 1.6, floor: 2, cork: {len: 10, over: 3, taper: .5, rings: 1, ht: 5, top: 'plain'}}),
  'Potion flask': () => BOTTLE('Potion flask', [[8, 0], [17, 4], [27, 12], [33, 26], [33, 38], [27, 52], [15, 62], [9, 68]], 18, {closure: 'cork', cork: {len: 14, over: 5, taper: .8, rings: 2, ht: 7, top: 'plain'}}),
  'Carafe': () => BOTTLE('Carafe', [[26, 0], [34, 3], [38, 28], [31, 66], [17, 92], [14, 104]], 22, {closure: 'snap', snap: {depth: 12, bead: .4, pos: 5, wall: 2, ht: 4, top: 'plain'}}),
  'Wide-mouth bottle': () => BOTTLE('Wide-mouth bottle', [[24, 0], [31, 3], [33, 10], [33, 50], [30, 60], [24, 66]], 14, {closure: 'screw', screw: {pitch: 4, depth: 1.6, len: 10, top: 'knurled', wall: 2.2, ht: 4, over: 4}}),
  'Ornamental potion': () => BOTTLE('Ornamental potion', [[8, 0], [17, 4], [27, 12], [33, 26], [33, 38], [27, 52], [15, 62], [9, 68]], 14, {closure: 'none', solid: true}),
  'Round 40 mm': () => CONT('Round 40 mm', {shape: 'round', w: 40, h: 35, wall: 1.6, lid: 'screw', pitch: 3, depth: 1.2, thLen: 7, lidWall: 1.6, top: 'plain'}),
  'Round 60 mm': () => CONT('Round 60 mm', {shape: 'round', w: 60, h: 50, wall: 2, lid: 'screw', pitch: 4, depth: 1.5, thLen: 9, lidWall: 2, top: 'knurled'}),
  'Round 80 mm': () => CONT('Round 80 mm', {shape: 'round', w: 80, h: 65, wall: 2.2, lid: 'screw', pitch: 4.5, depth: 1.6, thLen: 10, lidWall: 2.2, top: 'knurled'}),
  'Round 100 mm': () => CONT('Round 100 mm', {shape: 'round', w: 100, h: 80, wall: 2.4, lid: 'screw', pitch: 5, depth: 1.8, thLen: 11, lidWall: 2.4, top: 'knurled'}),
  'Square 70 mm': () => CONT('Square 70 mm', {shape: 'square', w: 70, h: 50, wall: 2, corner: 8, lid: 'slip', lipH: 9, lidWall: 1.6, top: 'plain'}),
  'Box 120 × 80': () => CONT('Box 120 × 80', {shape: 'rect', w: 120, d: 80, h: 45, wall: 2, corner: 8, lid: 'fit', plugH: 7, top: 'plain'}),
  'Hex 70 mm': () => CONT('Hex 70 mm', {shape: 'hex', w: 70, h: 45, wall: 2, corner: 5, lid: 'slip', lipH: 9, lidWall: 1.6, top: 'plain'})};
const BOTTLES = ['Apothecary flask', 'Wine bottle', 'Vial', 'Potion flask', 'Carafe', 'Wide-mouth bottle', 'Ornamental potion'], CONTS = ['Round 40 mm', 'Round 60 mm', 'Round 80 mm', 'Round 100 mm', 'Square 70 mm', 'Box 120 × 80', 'Hex 70 mm'];

/* [label, min, max, step, unit] */
const R = {layer: ['Layer height', .05, .4, .01, 'mm'], clr: ['Fit clearance', .05, .6, .05, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm'],
  'bottle.neckLen': ['Neck length', 6, 80, .5, 'mm'], 'bottle.wall': ['Wall thickness', 1.2, 8, .1, 'mm'], 'bottle.floor': ['Floor thickness', 1.2, 12, .1, 'mm'],
  'bottle.cork.len': ['Plug length', 4, 40, .5, 'mm'], 'bottle.cork.taper': ['Taper', 0, 3, .1, 'mm'], 'bottle.cork.rings': ['Sealing rings', 0, 4, 1, ''], 'bottle.cork.over': ['Head wider than the neck by', 1, 14, .5, 'mm'], 'bottle.cork.ht': ['Head thickness', 3, 16, .5, 'mm'],
  'bottle.screw.pitch': ['Thread pitch', 2, 8, .1, 'mm'], 'bottle.screw.depth': ['Thread depth', .8, 3, .1, 'mm'], 'bottle.screw.len': ['Thread length', 4, 30, .5, 'mm'], 'bottle.screw.wall': ['Cap wall', 1.2, 6, .1, 'mm'], 'bottle.screw.ht': ['Cap top thickness', 2, 12, .5, 'mm'], 'bottle.screw.over': ['Head wider than the neck by', 1, 14, .5, 'mm'],
  'bottle.snap.depth': ['Cap depth', 5, 30, .5, 'mm'], 'bottle.snap.bead': ['Bead height', .2, 1, .05, 'mm'], 'bottle.snap.pos': ['Bead, down from the lip', 2, 15, .5, 'mm'], 'bottle.snap.wall': ['Cap wall', 1.2, 6, .1, 'mm'], 'bottle.snap.ht': ['Cap top thickness', 2, 12, .5, 'mm'],
  'cont.w': ['Width', 25, 200, .5, 'mm'], 'cont.d': ['Depth', 25, 200, .5, 'mm'], 'cont.h': ['Height', 15, 200, .5, 'mm'], 'cont.wall': ['Wall thickness', 1.2, 8, .1, 'mm'], 'cont.floor': ['Floor thickness', 1.2, 10, .1, 'mm'], 'cont.corner': ['Round the corners', 0, 40, .5, 'mm'],
  'cont.lidT': ['Lid top thickness', 1.6, 10, .2, 'mm'], 'cont.lidWall': ['Lid wall', 1.6, 6, .1, 'mm'], 'cont.lipH': ['Lid skirt depth', 4, 30, .5, 'mm'], 'cont.plugH': ['Plug depth', 3, 25, .5, 'mm'], 'cont.pitch': ['Thread pitch', 2, 8, .1, 'mm'], 'cont.depth': ['Thread depth', 1, 3, .1, 'mm'], 'cont.thLen': ['Thread length', 5, 30, .5, 'mm']};
const E = {kind: [['bottle'], ['container']], 'bottle.closure': [['cork'], ['screw'], ['plug'], ['snap'], ['none']], 'bottle.cork.top': [['plain'], ['knurled'], ['hex']], 'bottle.screw.top': [['plain'], ['knurled'], ['hex']], 'bottle.snap.top': [['plain'], ['knurled'], ['hex']],
  'bottle.screw.thread': [['custom'], ...Object.keys(VESSEL_THREADS).map(k => [k])], 'cont.thread': [['custom'], ...Object.keys(VESSEL_THREADS).map(k => [k])], 'cont.shape': [['round'], ['square'], ['rect'], ['hex']], 'cont.lid': [['screw'], ['fit'], ['slip'], ['none']], 'cont.top': [['plain'], ['knurled'], ['hex']]};
const MAXPTS = 24;

/* ---------- loading and checking designs ---------- */
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const pts = a => { const o = Array.isArray(a) ? a.filter(p => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1])).slice(0, MAXPTS).map(p => [Math.min(150, Math.max(1, +p[0])), Math.min(300, Math.max(0, +p[1]))]) : [];
  if (o.length < 2) return null; o.sort((a, b) => a[1] - b[1]); o[0][1] = 0; for (let i = 1; i < o.length; i++) o[i][1] = Math.max(o[i][1], o[i - 1][1] + .5); return o };
function walk(d, o, path) {
  const p = {};
  for (const k in d) { const key = path ? path + '.' + k : k, v = o && typeof o === 'object' ? o[k] : undefined;
    if (key === 'bottle.pts') p[k] = pts(v) || d[k].map(q => q.slice());
    else if (key === 'colors') continue;
    else if (d[k] && typeof d[k] === 'object') p[k] = walk(d[k], v, key);
    else if (typeof d[k] === 'number') { const r = R[key]; p[k] = Number.isFinite(v) ? (r ? Math.min(r[2], Math.max(r[1], v)) : v) : d[k] }
    else if (typeof d[k] === 'boolean') p[k] = typeof v === 'boolean' ? v : d[k];
    else if (typeof d[k] === 'string') { const e = E[key]; p[k] = typeof v === 'string' && (!e || e.some(q => q[0] === v)) ? v.slice(0, 40) : d[k] } }
  return p }
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = walk(d, o, '');
  p.colors = d.colors.map((c, i) => { const q = Array.isArray(o.colors) ? o.colors[i] : null; return q ? {name: String(q.name || c.name).slice(0, 24), hex: hx(q.hex, c.hex), finish: Finish.clean(q.finish, q.name)} : c });
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, SG = null, X = null, tm = 0, ht = 0, selPt = 0, colSel = -1, apart = 0, cut = false, dragging = false;
const path = k => { const a = k.split('.'); let o = P; for (const s of a.slice(0, -1)) o = o && o[s]; return [o, a[a.length - 1]] };
const get = k => { const [o, n] = path(k); return o ? o[n] : 0 }, set = (k, v) => { const [o, n] = path(k); if (o) o[n] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'v-' + k.replace(/\./g, '-');
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`, label = (o, v) => (o.find(q => q[0] === v) || ['', ''])[1];
const TOPS = [['plain', 'Plain'], ['knurled', 'Grip ridges'], ['hex', 'Hexagon']], CLOSURES = [['cork', 'Cork'], ['screw', 'Screw cap'], ['plug', 'Screw plug'], ['snap', 'Snap cap'], ['none', 'None']];
const LIDS = [['screw', 'Screw'], ['fit', 'Press-fit'], ['slip', 'Slip-over'], ['none', 'None']], SHAPES = [['round', 'Round'], ['square', 'Square'], ['rect', 'Rectangle'], ['hex', 'Hexagon']];
const ml = () => X && X.cap ? `Holds about ${X.cap < 100 ? X.cap.toFixed(0) : Math.round(X.cap / 5) * 5} ml when full to the brim.` : '';

function ptRows() { const L = P.bottle.pts;
  return `<ul class="lay">${L.map((q, i) => `<li class="${i === selPt ? 'sel' : ''}"><div class="slot" style="display:flex;gap:6px;align-items:center;padding:3px 4px"><button class="nm" data-pt="${i}" style="flex:1;text-align:left">${i === 0 ? 'Base' : i === L.length - 1 ? 'Neck base' : 'Point ' + (i + 1)}</button>`
    + `<label class="num" style="gap:3px">r <input type="number" aria-label="Radius of point ${i + 1}" data-ptr="${i}" min="1" max="150" step=".5" value="${+q[0].toFixed(2)}"></label><label class="num" style="gap:3px">z <input type="number" aria-label="Height of point ${i + 1}" data-ptz="${i}" min="0" max="300" step=".5" value="${+q[1].toFixed(2)}" ${i === 0 ? 'disabled' : ''}></label>`
    + `<button class="ib" data-ptdel="${i}" aria-label="Delete point ${i + 1}" ${L.length < 3 || i === 0 ? 'disabled' : ''}>${Icon('bin')}</button></div></li>`).join('')}</ul><div class="add"><button data-act="ptadd">+ Point</button><button data-act="trace">Trace from an SVG</button></div>` }
const bottleShape = () => seg('bottle.solid', '', [[false, 'Fillable'], [true, 'Ornamental']]) + help(P.bottle.solid ? 'Solid inside, for a bottle that is only to look at. It prints faster and has no closure.' : 'Hollow, with an opening for the closure. It holds liquid if it is printed with enough walls and sealed (see Print).', 1)
  + `<p class="sub">Shape: radius r and height z of each point, from the base up to where the neck starts</p>` + help('You can also draw it: click in the Profile view to add a point and drag a point to move it. Double-click a point to remove it.')
  + seg('bottle.smooth', 'Curve', [[true, 'Smooth'], [false, 'Straight lines']]) + ptRows() + sl('bottle.neckLen') + help(ml(), 1);
const contShape = () => seg('cont.shape', '', SHAPES) + `<p class="sub">Popular widths</p><div class="add">${[40, 60, 80, 100, 120].map(w => `<button data-w="${w}" aria-pressed="${P.cont.w === w}">${w} mm</button>`).join('')}</div>` + sl('cont.w') + (P.cont.shape === 'rect' ? sl('cont.d') : '') + sl('cont.h') + (P.cont.shape === 'round' ? '' : sl('cont.corner')) + help(ml(), 1);
const wallBody = () => P.kind === 'bottle' ? (P.bottle.solid ? help('An ornamental bottle has no inside.', 1) : sl('bottle.wall') + sl('bottle.floor') + help('Four lines of a 0.4 mm nozzle (1.6 mm) is the least that holds liquid. Print with 100 % flow checked and the walls sealed.')) : sl('cont.wall') + sl('cont.floor');
const topPick = k => seg(k, 'Top of the closure', TOPS);
/* thread choice, shared by screw caps and screw lids: fine, medium or coarse, or a standard size that shop caps and jars fit */
const SIZES = {bottle: {fine: [2, .9], medium: [3.5, 1.4], coarse: [6, 2.2]}, cont: {fine: [2.5, 1], medium: [4, 1.5], coarse: [8, 2.5]}};
const threadBlock = (pre, kind, o = {}) => { const k = pre + '.thread', cur = get(k), st = VESSEL_THREADS[cur], sz = SIZES[kind], on = n => cur === 'custom' && get(pre + '.pitch') === sz[n][0] && get(pre + '.depth') === sz[n][1];
  let h = `<div class="seg"><span>Thread size</span><div>${['fine', 'medium', 'coarse'].map(n => `<button data-thr="${n}" data-kind="${kind}" aria-pressed="${on(n)}">${n[0].toUpperCase() + n.slice(1)}</button>`).join('')}</div></div>`
    + help('Fine threads (2 to 2.5 mm apart) are neat but weaker, and a 0.4 mm nozzle prints them less cleanly. Coarse threads are stronger and print reliably, but do not fit shop caps or jars.', 1);
  if (!o.noStd) h += `<label class="pick"><span>Standard size</span><select data-p="${k}" id="v-${k.replace(/\./g, '-')}"><option value="custom" ${cur === 'custom' ? 'selected' : ''}>My own, set below</option>${Object.entries(VESSEL_THREADS).map(([id, t]) => `<option value="${id}" ${cur === id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select></label>`;
  if (st) return h + help(`${esc(st.label)}: thread ${st.T} mm across, neck ${st.E} mm, pitch ${st.pitch} mm. The neck or container is set to this size. Nominal values, <b>not yet tested</b> against real caps.`, 1);
  return h + sl(pre + '.pitch') + sl(pre + '.depth') };
const closureBody = () => { const B = P.bottle; if (P.kind === 'container') { const c = P.cont; let h = seg('cont.lid', 'Lid', LIDS);
    h += help({screw: 'A thread on the container and in the lid. The lid wall, the thread depth and the opening are worked out so that the lid is as wide as the container.', fit: 'A plug on the underside of the lid presses into the opening. The lid sits flat on the rim.', slip: 'The top of the container is stepped in and the lid slips over it, so the two end up flush.', none: 'No lid.'}[c.lid], 1);
    if (c.lid === 'screw' && c.shape !== 'round') h += help('Screw lids need a round container. This one is given a fitted lid instead.', 1);
    if (c.lid !== 'none') { h += sl('cont.lidT') + topPick('cont.top'); if (c.lid === 'screw') h += threadBlock('cont', 'cont', {noStd: c.shape !== 'round'}) + sl('cont.thLen') + sl('cont.lidWall'); if (c.lid === 'slip') h += sl('cont.lipH') + sl('cont.lidWall'); if (c.lid === 'fit') h += sl('cont.plugH') }
    return h }
  if (B.solid) return help('Ornamental bottles are solid and have no closure.', 1);
  let h = seg('bottle.closure', '', CLOSURES);
  if (B.closure === 'cork') h += help('A tapered plug with a head. It is printed head down, so it needs no supports. Sealing rings give it something to grip.', 1) + sl('bottle.cork.len') + sl('bottle.cork.taper') + sl('bottle.cork.rings') + sl('bottle.cork.over') + sl('bottle.cork.ht') + topPick('bottle.cork.top');
  if (B.closure === 'screw') h += help('A cap with a thread inside that screws onto a thread on the neck.', 1) + threadBlock('bottle.screw', 'bottle') + sl('bottle.screw.len') + sl('bottle.screw.wall') + sl('bottle.screw.ht') + topPick('bottle.screw.top');
  if (B.closure === 'plug') h += help('A plug with a thread on its own stem that screws into a thread inside the neck.', 1) + threadBlock('bottle.screw', 'bottle', {noStd: true}) + sl('bottle.screw.len') + sl('bottle.screw.over') + sl('bottle.screw.ht') + topPick('bottle.screw.top');
  if (B.closure === 'snap') h += help('A cap that slips over the neck and clicks onto a small bead.', 1) + sl('bottle.snap.depth') + sl('bottle.snap.bead') + sl('bottle.snap.pos') + sl('bottle.snap.wall') + sl('bottle.snap.ht') + topPick('bottle.snap.top');
  if (B.closure === 'none') h += help('No closure.', 1);
  return h };
const FILS = () => `<ul class="fils">${P.colors.map((c, i) => `<li class="${i === colSel ? 'sel' : ''}"><button data-cs="${i}" aria-expanded="${i === colSel}"><i style="background:${c.hex}"></i><b>${i ? 'Closure' : P.kind === 'bottle' ? 'Bottle' : 'Container'}: ${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${i === colSel ? `<div class="slot"><input type="color" data-col="${i}" value="${c.hex}" aria-label="Colour ${i + 1}"><input class="txt" data-cname="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of colour ${i + 1}"><select class="txt fin" data-cfin="${i}" aria-label="Finish of colour ${i + 1}">${Finish.options(c.finish)}</select><button class="wide" data-fil="${i}">From my library</button></div>` : ''}</li>`).join('')}</ul>`;
const fitBody = () => sl('clr') + help('Space left between the closure and the bottle. 0.2 mm suits most printers. If a screw cap is tight or loose, print the thread test pieces first. They are a short ring and the real cap, and take a few minutes.')
  + `<label class="chk"><input type="checkbox" data-p="tests" ${P.tests ? 'checked' : ''}>Add a short thread test ring to the parts</label>` + sl('layer') + sl('bedX') + sl('bedY')
  + help('Everything prints without supports. Closures print face down, bottles and containers print base down. For liquids use a slow outer wall, 4 or more walls and no gaps in the first layers.');
const secs = [
  ['start', 'Kind and examples', () => seg('kind', '', [['bottle', 'Bottle'], ['container', 'Container']]) + `<p class="sub">${P.kind === 'bottle' ? 'Bottles' : 'Containers'}</p><div class="add">${(P.kind === 'bottle' ? BOTTLES : CONTS).map(k => `<button data-pre="${k}" aria-pressed="${(P.kind === 'bottle' ? P.bottle.preset : P.cont.preset) === k}">${k}</button>`).join('')}</div>`
    + `<p class="sub">${P.kind === 'bottle' ? 'Containers' : 'Bottles'}</p><div class="add">${(P.kind === 'bottle' ? CONTS : BOTTLES).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>`, () => P.kind === 'bottle' ? 'Bottle' : 'Container'],
  ['shape', 'Shape and size', () => P.kind === 'bottle' ? bottleShape() : contShape(), () => X && !X.empty ? `${(P.kind === 'bottle' ? X.W0 : P.cont.w).toFixed(0)} wide, ${X.H.toFixed(0)} tall` : ''],
  ['walls', 'Walls and inside', wallBody, () => P.kind === 'bottle' ? (P.bottle.solid ? 'Solid' : `${P.bottle.wall} mm`) : `${P.cont.wall} mm`],
  ['closure', P.kind === 'bottle' ? 'Closure' : 'Lid', closureBody, () => P.kind === 'bottle' ? (P.bottle.solid ? 'None' : label(CLOSURES, P.bottle.closure)) : label(LIDS, X && X.closure || P.cont.lid)],
  ['colours', 'Colours', FILS, () => P.colors.map(c => `<i style="background:${c.hex}"></i>`).join('')],
  ['fit', 'Fit and printer', fitBody, () => `${P.clr} mm clearance`]];
const COLS = {1: [['start', 'shape', 'walls', 'closure', 'colours', 'fit']], 2: [['start', 'shape', 'walls'], ['closure', 'colours', 'fit']], 3: [['start', 'shape'], ['walls', 'closure'], ['colours', 'fit']]};
const opens = Panels.open('vessel-maker-open', ['start', 'shape', 'closure']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('v-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id === 'closure' ? 'fit' : id, id === 'closure' ? (P.kind === 'bottle' ? 'Closure' : 'Lid') : t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('v-undo').disabled = !hist.length; $('v-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(150, X && X.ms > 400 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); selPt = 0; hard() };

/* ---------- editing ---------- */
const sortPts = () => { const L = P.bottle.pts, s = L[selPt]; L.sort((a, b) => a[1] - b[1]); L[0][1] = 0; for (let i = 1; i < L.length; i++) L[i][1] = Math.max(L[i][1], L[i - 1][1] + .5); selPt = Math.max(0, L.indexOf(s)) };
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[t.dataset.col].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[t.dataset.cname].name = t.value || 'Colour'; later(); return }
  if (t.dataset.ptr || t.dataset.ptz) { const i = +(t.dataset.ptr || t.dataset.ptz), v = parseFloat(t.value); if (!Number.isFinite(v)) return; const q = P.bottle.pts[i];
    if (t.dataset.ptr) q[0] = Math.min(150, Math.max(1, v)); else { q[1] = Math.min(300, Math.max(0, v)) } selPt = i; kick(); profile(); later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel();
  if (t.dataset.cfin) { P.colors[t.dataset.cfin].finish = t.value; paint(); commit(); return }
  if (t.dataset.ptz) { sortPts(); return hard() } if (t.dataset.ptr) return hard();
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); if (/thread$/.test(k)) stdApply(); return hard() }
  if (t.type === 'checkbox') { set(k, t.checked); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number' || /rings/.test(k)) { panel(); kick() } later() } });
// a standard thread fixes the neck of a bottle and the width of a container
function stdApply() { if (P.kind === 'bottle') { const t = VESSEL_THREADS[P.bottle.screw.thread]; if (t) { P.bottle.pts[P.bottle.pts.length - 1][0] = t.E / 2; P.bottle.screw.pitch = t.pitch; P.bottle.screw.depth = +((t.T - t.E) / 2).toFixed(2) } }
  else { const t = VESSEL_THREADS[P.cont.thread]; if (t) { P.cont.pitch = t.pitch; P.cont.depth = +((t.T - t.E) / 2).toFixed(2); P.cont.w = Math.max(P.cont.w, Math.ceil(4 * (t.E / 2 + (t.T - t.E) / 2 + P.clr + P.cont.lidWall)) / 2) } } }
const apply = o => { P = clean(mix(DEF(), {...o, colors: P.colors, layer: P.layer, clr: P.clr, bedX: P.bedX, bedY: P.bedY, tests: P.tests})); selPt = 0; hard() };
let svgFor = 'trace';
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.cs) { colSel = +d.cs === colSel ? -1 : +d.cs; return panel() }
  if (d.pt) { selPt = +d.pt; panel(); return profile() }
  if (d.ptdel) { const L = P.bottle.pts; if (L.length > 2 && +d.ptdel > 0) { L.splice(+d.ptdel, 1); selPt = Math.min(selPt, L.length - 1); hard() } return }
  if (d.w) { P.cont.w = +d.w; P.cont.h = Math.max(15, Math.round(P.cont.w * .8)); if (P.cont.shape === 'rect') P.cont.d = Math.round(P.cont.w * .66); return hard() }
  if (d.seg) { const v = d.val === 'true' ? true : d.val === 'false' ? false : isNaN(+d.val) ? d.val : +d.val; set(d.seg, v); return hard() }
  if (d.thr) { const [pi, de] = SIZES[d.kind][d.thr], pre = d.kind === 'bottle' ? 'bottle.screw' : 'cont'; set(pre + '.thread', 'custom'); set(pre + '.pitch', pi); set(pre + '.depth', de); return hard() }
  if (d.fil) return Filaments.pick(f => { P.colors[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return apply(PRE[d.pre]());
  switch (d.act) {
    case 'ptadd': { const L = P.bottle.pts, i = Math.min(selPt, L.length - 2), a = L[i], c = L[i + 1]; L.splice(i + 1, 0, [+((a[0] + c[0]) / 2).toFixed(1), +((a[1] + c[1]) / 2).toFixed(1)]); selPt = i + 1; return hard() }
    case 'trace': return $('v-svg').click();
    case 'file-save': return save(base() + '.json', strip(P));
    case 'file-open': return $('v-file').click();
  } });
/* a bottle traced from the outline of a drawing: the right-hand side of the first shape, or all of it if it is symmetrical */
$('v-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!G) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? G.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  const poly = s && s.all.slice().sort((a, b) => b.length - a.length)[0]; if (!poly || poly.length < 4) return say('No filled shape was found in that SVG. Turn text into outlines and try again.');
  const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, Hh = P.bottle.pts[P.bottle.pts.length - 1][1] + 0, k = (Math.max(30, Hh) ) / (y1 - y0);
  const bands = 40, prof = []; for (let i = 0; i <= bands; i++) { const z = y0 + (y1 - y0) * i / bands; let r = 0;
    for (let j = 0; j < poly.length; j++) { const a = poly[j], c = poly[(j + 1) % poly.length]; if ((a[1] - z) * (c[1] - z) <= 0 && a[1] !== c[1]) { const x = a[0] + (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]); r = Math.max(r, Math.abs(x - cx)) } }
    prof.push([Math.max(1, r * k), (z - y0) * k]) }
  // an SVG has y pointing down; whichever end is wider is the base
  const flip = prof[0][0] < prof[bands][0]; if (flip) prof.reverse(), prof.forEach(q => q[1] = (y1 - y0) * k - q[1]);
  prof.sort((a, b) => a[1] - b[1]);
  const dp = (L, tol) => { if (L.length < 3) return L; const [a, c] = [L[0], L[L.length - 1]]; let m = 0, mi = 0; for (let i = 1; i < L.length - 1; i++) { const t = (L[i][1] - a[1]) / (c[1] - a[1] || 1), d = Math.abs(L[i][0] - (a[0] + (c[0] - a[0]) * t)); if (d > m) { m = d; mi = i } } if (m < tol) return [a, c]; return [...dp(L.slice(0, mi + 1), tol).slice(0, -1), ...dp(L.slice(mi), tol)] };
  const out = dp(prof, 1.2).slice(0, MAXPTS).map(q => [+q[0].toFixed(1), +q[1].toFixed(1)]);
  // the top fifth is the neck: its last point becomes the neck base
  if (out.length < 3) return say('That outline is too simple to trace.');
  P.bottle.pts = pts(out); P.bottle.preset = f.name.replace(/\.svg$/i, '').slice(0, 30) || 'Traced'; selPt = 0; say(`Traced ${P.bottle.pts.length} points from ${f.name}. Adjust the neck length and the points to taste.`); hard() };
ArtLib.target('vessels', 'Vessels', 'Traces its outline as the shape of a bottle', (s, n) => ArtLib.feed($('v-svg'), s, n));
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('v-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.localClippingEnabled = true; host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(), clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0); scene.add(all);
let yaw = .5, pit = .5, zoom = 1, raf = 0, junk = [], mats = [], movers = [];
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = []; movers = [];
  for (const p of X.parts) { if (p.test) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.atris, 3)); g.computeVertexNormals(); const l = new THREE.EdgesGeometry(g, 28);
    const m = new THREE.MeshStandardMaterial({roughness: .45, metalness: .1, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide}), k = new THREE.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .25});
    mats.push([p.slot, m, k]); junk.push(g, l, m, k); const a = new THREE.Mesh(g, m), c = new THREE.LineSegments(l, k), grp = new THREE.Group(); grp.add(a, c); all.add(grp); if (p.asm) movers.push(grp) }
  all.position.set(0, 0, -X.H / 2); lift(); tint() }
const lift = () => { if (!X) return; for (const g of movers) g.position.z = apart * (X.H * .45 + 25) };
const tint = () => { hemi.intensity = 1.3; mats.forEach(([s, m, k]) => { const c = P.colors[s] || P.colors[0]; m.color.set(c.hex); Finish.apply(m, c.finish, [.45, .1, 0]); m.clippingPlanes = cut ? [clip] : []; k.clippingPlanes = cut ? [clip] : []; m.needsUpdate = true }) };
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(X.W0 / 2, (X.H + apart * (X.H * .45 + 25)) / 2 + 8) * 1.08, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d + apart * (X.H * .45 + 25) / 2); cam.lookAt(0, 0, apart * (X.H * .45 + 25) / 2); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
$('v-cut').onchange = e => { cut = e.target.checked; tint(); ask() };
$('v-apart').oninput = e => { apart = +e.target.value; lift(); ask() };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }

/* ---------- 2D ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), col = i => (P.colors[i] || P.colors[0]).hex;
const pathOf = (a, s, ox = 0, oy = 0, y = -1) => a.map(p => 'M' + p.map(q => ((q[0] - ox) * s).toFixed(2) + ' ' + ((q[1] - oy) * s * y).toFixed(2)).join('L') + 'z').join('');
/* the Profile view: for a bottle, the curve you draw; for a container, the outline from above */
let pm = null;
function profile() { const el = $('v-gprof'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const big = el.parentNode.classList.contains('on');
  if (P.kind !== 'bottle') { el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); const p0 = X && X.parts[0]; if (!p0) return el.innerHTML = ''; const bb = p0.bb, W = bb.max[0] - bb.min[0], D = bb.max[1] - bb.min[1], s = Math.min((w - 120) / W, (h - 100) / D), cx = (bb.min[0] + bb.max[0]) / 2, cy = (bb.min[1] + bb.max[1]) / 2;
    el.innerHTML = `<path fill="${col(0)}" fill-rule="evenodd" stroke="var(--edge)" d="${pathOf(p0.plan, s, cx, cy)}"/>` + (big ? `<path stroke="var(--dim)" d="M${-W * s / 2} ${D * s / 2 + 18}H${W * s / 2}M${-W * s / 2} ${D * s / 2 + 14}v8M${W * s / 2} ${D * s / 2 + 14}v8"/><text y="${D * s / 2 + 34}" text-anchor="middle">${W.toFixed(1)} × ${D.toFixed(1)} mm from above</text>` : ''); return }
  const c = G ? G.curve(P.bottle) : [], rm = Math.max(...c.map(q => q[0]), 20), Hh = c.length ? c[c.length - 1][1] : 60;
  if (!dragging || !pm) { const R0 = Math.max(rm, 40) + 8, H0 = Math.max(Hh, 60) + 8, s = Math.min((w - 70) / (2 * R0), (h - 70) / H0); pm = {s, ox: w / 2, oy: h - 36} }
  const {s, ox, oy} = pm, X0 = r => ox + r * s, Y0 = z => oy - z * s; el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  let o = ''; if (big) { for (let r = -100; r <= 100; r += 10) { const x = X0(r); if (x > 0 && x < w) o += `<path d="M${x} 0V${h}" stroke="var(--grid)" stroke-width="${r % 50 ? .3 : .8}" opacity=".6"/>` } for (let z = 0; z <= 300; z += 10) { const y = Y0(z); if (y > 0 && y < h) o += `<path d="M0 ${y}H${w}" stroke="var(--grid)" stroke-width="${z % 50 ? .3 : .8}" opacity=".6"/>` } o += `<path d="M${ox} 0V${h}" stroke="var(--dim)" stroke-dasharray="6 5" fill="none"/>` }
  if (c.length) { const L = c.map(q => `${X0(q[0]).toFixed(1)} ${Y0(q[1]).toFixed(1)}`), R2 = c.map(q => `${X0(-q[0]).toFixed(1)} ${Y0(q[1]).toFixed(1)}`).reverse();
    o += `<path fill="${P.bottle.solid ? col(0) : 'var(--v1)'}" fill-opacity="${P.bottle.solid ? .9 : .55}" stroke="${col(0)}" stroke-width="2.5" stroke-linejoin="round" d="M${L.join('L')}L${R2.join('L')}z"/>`;
    const nl = c[c.length - 1][1], nb = P.bottle.pts[P.bottle.pts.length - 1][1]; o += `<path d="M${X0(-rm - 6)} ${Y0(nb)}H${X0(rm + 6)}" stroke="var(--sel)" stroke-dasharray="3 4" opacity=".6"/><text x="${X0(rm + 8)}" y="${Y0(nb) - 4}" fill="var(--dim)">neck</text>`;
    if (big) o += `<path stroke="var(--dim)" d="M${X0(rm) + 24} ${Y0(0)}V${Y0(nl)}M${X0(rm) + 20} ${Y0(0)}h8M${X0(rm) + 20} ${Y0(nl)}h8"/><text x="${X0(rm) + 30}" y="${(Y0(0) + Y0(nl)) / 2}" fill="var(--dim)">${nl.toFixed(0)} mm</text>` }
  if (big) P.bottle.pts.forEach((q, i) => { o += `<circle data-i="${i}" cx="${X0(q[0])}" cy="${Y0(q[1])}" r="${i === selPt ? 8 : 6}" fill="${i === selPt ? 'var(--sel)' : 'var(--v0)'}" stroke="var(--sel)" stroke-width="2" style="cursor:grab"/>` });
  el.innerHTML = o }
{ const el = $('v-gprof'); let g = null;
  const at = e => { const r = el.getBoundingClientRect(); return [Math.max(1, Math.min(150, +(((e.clientX - r.left) - pm.ox) / pm.s).toFixed(1))), Math.max(0, Math.min(300, +(((pm.oy - (e.clientY - r.top)) / pm.s)).toFixed(1)))] };
  el.addEventListener('pointerdown', e => { if (P.kind !== 'bottle' || !el.parentNode.classList.contains('on') || !pm) return; const i = e.target.dataset && e.target.dataset.i; const L = P.bottle.pts;
    if (i !== undefined) { selPt = +i; g = {i: +i, moved: false}; dragging = true; el.setPointerCapture(e.pointerId); panel(); profile(); return }
    const q = at(e); if (L.length >= MAXPTS) return; L.push([Math.abs(q[0]) < 1 ? 1 : Math.abs(q[0]), Math.max(.5, q[1])]); const s0 = L[L.length - 1]; L.sort((a, b) => a[1] - b[1]); L[0][1] = 0; for (let k = 1; k < L.length; k++) L[k][1] = Math.max(L[k][1], L[k - 1][1] + .5); selPt = L.indexOf(s0); hard(); profile() });
  el.addEventListener('pointermove', e => { if (!g) return; const q = at(e), L = P.bottle.pts, i = g.i, v = L[i], snap = x => Math.round(x * 2) / 2;
    v[0] = Math.max(1, snap(Math.abs(q[0]))); if (i > 0) v[1] = Math.min(i < L.length - 1 ? L[i + 1][1] - .5 : 300, Math.max(L[i - 1][1] + .5, snap(q[1]))); g.moved = true; kick(); profile() });
  const end = () => { if (g && g.moved) { panel(); commit() } g = null; dragging = false; profile() }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('dblclick', e => { const i = e.target.dataset && e.target.dataset.i; if (i === undefined || +i === 0) return; const L = P.bottle.pts; if (L.length > 2) { L.splice(+i, 1); selPt = Math.min(selPt, L.length - 1); hard(); profile() } }) }
/* the Section view: a cut down the middle, with the closure in place */
function section(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X || X.empty) return; const big = el.parentNode.classList.contains('on'), ps = X.parts.filter(p => !p.test);
  const all2 = ps.flatMap(p => p.section.flat()), x0 = Math.min(...all2.map(q => q[0])), x1 = Math.max(...all2.map(q => q[0])), y0 = Math.min(...all2.map(q => q[1])), y1 = Math.max(...all2.map(q => q[1]));
  const W = x1 - x0, Hh = y1 - y0, s = Math.min((w - (big ? 120 : 40)) / W, (h - (big ? 90 : 30)) / Hh), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); let o = '';
  for (const p of ps) o += `<path fill="${col(p.slot)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".6" d="${pathOf(p.section, s, cx, cy)}"/>`;
  if (big) { const y = Hh * s / 2 + 18; o += `<path stroke="var(--dim)" d="M${-W * s / 2} ${y}H${W * s / 2}M${-W * s / 2} ${y - 4}v8M${W * s / 2} ${y - 4}v8"/><text y="${y + 14}" text-anchor="middle">${W.toFixed(1)} × ${Hh.toFixed(1)} mm${X.cap ? `, about ${X.cap < 100 ? X.cap.toFixed(0) : Math.round(X.cap / 5) * 5} ml inside` : ''}</text>` }
  el.innerHTML = o }
function plates(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const n = X.plates, g = 14; let best = [0, 1];
  for (let c = 1; c <= Math.max(1, n); c++) { const r = Math.ceil(n / c), s = Math.min((w - g * (c + 1)) / (c * P.bedX), (h - 30 - (g + 16) * r) / (r * P.bedY)); if (s > best[0]) best = [s, c] }
  const [s, c] = best, ox = (w - c * P.bedX * s - (c - 1) * g) / 2; let o = '';
  X.parts.forEach((p, i) => { const bx = ox + (i % c) * (P.bedX * s + g) + P.bedX * s / 2, by = 30 + Math.floor(i / c) * (P.bedY * s + g + 16) + P.bedY * s / 2, cx = (p.bb.min[0] + p.bb.max[0]) / 2, cy = (p.bb.min[1] + p.bb.max[1]) / 2;
    o += `<rect x="${bx - P.bedX * s / 2}" y="${by - P.bedY * s / 2}" width="${P.bedX * s}" height="${P.bedY * s}" rx="4" fill="var(--plate)"/><text x="${bx - P.bedX * s / 2}" y="${by + P.bedY * s / 2 + 14}">${p.name}${el.parentNode.classList.contains('on') ? (p.key === 'closure' ? ', face down' : p.test ? ', test piece' : ', base down') : ''}</text>`;
    o += `<g transform="translate(${bx} ${by})"><path fill="${col(p.slot)}" fill-rule="evenodd" d="${pathOf(p.plan, s, cx, cy, 1)}"/></g>` });
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (root.hidden) return; profile(); if (!X) return; section($('v-gsec')); plates($('v-gplate')) }
const paint = () => { tint(); draw2d(); ask() };
new ResizeObserver(() => { draw2d(); render() }).observe($('v-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });

/* ---------- build ---------- */
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); $('v-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  const n = $('v-notes'); n.textContent = ''; X.notes.forEach(t => { const l = document.createElement('li'); l.textContent = t; n.append(l) });
  if (X.empty) { all.clear(); draw2d(); render(); $('v-st').textContent = 'Nothing to show'; Shell.tell('vessels'); panel(); return }
  scene3(); draw2d(); render();
  $('v-st').textContent = `${X.W0.toFixed(0)} wide, ${X.H.toFixed(0)} tall, about ${(X.vol * .00124).toFixed(0)} g${X.cap ? `, holds about ${X.cap < 100 ? X.cap.toFixed(0) : Math.round(X.cap / 5) * 5} ml` : ''}`; Shell.tell('vessels');
  panel(); const w = $('v-which'), o = w.value; w.innerHTML = (X.plates > 1 ? '<option value="-1">All parts</option>' : '') + X.parts.map((p, i) => `<option value="${i}">${p.name}</option>`).join(''); if ([...w.options].some(q => q.value === o)) w.value = o }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('v-mf3').hidden = false;
const say = t => $('v-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'part';
const base = () => `${P.kind === 'bottle' ? 'bottle' : 'container'}-${ascii(P.kind === 'bottle' ? P.bottle.preset : P.cont.preset)}-${Math.round(X && !X.empty ? X.H : 0)}mm`;
// a part as it prints, centred on the bed
function onPlate(i) { const p = X.parts[i], cx = (p.bb.min[0] + p.bb.max[0]) / 2, cy = (p.bb.min[1] + p.bb.max[1]) / 2, o = new Float32Array(p.tris.length);
  for (let j = 0; j < o.length; j += 3) { o[j] = p.tris[j] - cx; o[j + 1] = p.tris[j + 1] - cy; o[j + 2] = p.tris[j + 2] }
  return [{slot: p.slot, name: ascii(P.colors[p.slot].name), rgb: rgb(P.colors[p.slot].hex).map(v => v / 255), tris: o, list: [o]}] }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const i = +$('v-which').value, ps = i < 0 ? X.parts.map((_, j) => j) : [i], files = [];
  for (const j of ps) { const L = onPlate(j), b = `${base()}-${X.parts[j].key}`;
    if (ext === 'stl') files.push({name: b + '.stl', data: SG.stl(L)});
    else if (ext === 'step') files.push({name: b + '.step', data: SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), X.parts[j].name, .06, .9999999, 2e-4)});
    else files.push({name: b + '.3mf', data: SG.mf3(L, [P.bedX, P.bedY])}) }
  if (files.length === 1) save(files[0].name, files[0].data); else save(`${base()}-${ext}.zip`, SG.zip(files)) }
$('v-stl').onclick = () => out('stl'); $('v-step').onclick = () => out('step'); $('v-mf3').onclick = () => out('3mf');
$('v-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || (!o.bottle && !o.cont)) throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a vessel design.') } };

panel();
Shell.add('vessels', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('v-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() }, home() { yaw = .5; pit = .5; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); const CG = CoinGeom(THREE, w, SG.getTris); G = VesselGeom(THREE, w, CG, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('v-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__vessel = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean(mix(P, o)); hard() }, pre: k => apply(PRE[k]()), PRE: Object.keys(PRE), DEF, out: i => onPlate(i), get P() { return P }, get X() { return X }};
}
