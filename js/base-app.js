/* Base maker: controls, views and export. Bases for figurines, models and prints, with mixed 3D textures, and a model to preview on them. */
{
const $ = id => document.getElementById(id), root = $('tool-bases'), LS = 'base-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const BT = BaseTex, INFO = BT.INFO;

/* ---------- the design ---------- */
const lay = (tex, o) => BT.layer(tex, {seed: 11, ...o});
const DEF = () => { const d = BASE_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; d.colors = COLORS(); d.layers = [lay('smooth', {name: 'Smooth', c1: 0}), lay('brick', {mask: 'patches', cover: 38, msize: 26, soft: .25, c1: 5, c2: 1, seed: 31, name: 'Brick patches'})]; return d };
function COLORS() { return [['Stone grey', '#8f9298', 'matte'], ['Dark grey', '#4a4d54', 'matte'], ['Green', '#5f8f43', 'matte'], ['Brown', '#7b5a3c', 'matte'], ['Sand', '#d8c38a', 'matte'], ['Brick red', '#9a4b3c', 'matte'], ['Blue', '#3d7fb8', 'basic']].map(([name, hex, finish]) => ({name, hex, finish})) }
/* examples: colours 0 stone, 1 dark grey, 2 green, 3 brown, 4 sand, 5 brick red, 6 blue */
const PRE = {
  'Smooth with brick patches': () => ({}),
  'Miniature, grass on rock': () => ({kind: 'round', w: 32, d: 32, h: 3.5, taper: 1.2, topR: .6, botCh: .3, detail: .5, layers: [lay('rocky', {c1: 3, c2: 1, s: 9, depth: 1.2, seed: 5}), lay('grass', {mask: 'patches', cover: 60, msize: 12, soft: .2, c1: 2, c2: 2, s: 5, depth: 1.4, seed: 8, name: 'Grass'})]}),
  'Dungeon floor, brick edge': () => ({kind: 'rect', w: 80, d: 80, h: 7, soft: 3, taper: 1.5, skirt: true, layers: [lay('tiles', {c1: 0, c2: 1, s: 12, seed: 3}), lay('brick', {mask: 'edge', zw: 7, feather: 1.5, rag: 1.5, c1: 5, c2: 1, seed: 4, name: 'Brick edge'})]}),
  'Swamp': () => ({kind: 'round', w: 90, d: 60, h: 7, taper: 2, detail: .8, layers: [lay('mud', {c1: 3, c2: 6, seed: 12}), lay('moss', {mask: 'patches', cover: 38, msize: 22, c1: 2, c2: 2, seed: 9, name: 'Moss'}), lay('grass', {mask: 'circle', zx: 18, zy: 8, zw: 22, zd: 16, feather: 5, rag: 3, c1: 2, c2: 4, seed: 4, name: 'Reeds'})]}),
  'Cobbled street': () => ({kind: 'rect', w: 120, d: 60, h: 6, soft: 4, taper: 1, detail: .8, layers: [lay('cobble', {c1: 0, c2: 1, seed: 14}), lay('urban', {mask: 'path', zw: 22, rot: 0, wob: 4, msize: 40, feather: 1, c1: 4, c2: 1, seed: 6, name: 'Pavement'})]}),
  'Sci-fi platform': () => ({kind: 'poly', sides: 6, w: 90, d: 90, h: 8, taper: 3, skirt: true, skirtH: 3, skirtO: 3, detail: .6, layers: [lay('scifi', {c1: 0, c2: 1, seed: 2}), lay('cyber', {mask: 'circle', zw: 44, zd: 44, feather: 2, c1: 0, c2: 6, seed: 5, name: 'Circuit disc'})]}),
  'Pond': () => ({kind: 'round', w: 75, d: 75, h: 7, taper: 2, detail: .7, layers: [lay('dunes', {c1: 4, c2: 4, seed: 6, depth: 1.2}), lay('water', {mask: 'circle', zw: 46, zd: 46, feather: 5, rag: 3, c1: 6, c2: 0, seed: 7, depth: 1.6, name: 'Water'}), lay('rough', {mask: 'edge', zw: 5, feather: 3, c1: 0, c2: 1, seed: 3, name: 'Stones'})]})};
const SIZES = [['Round 25 mm', 'round', 25, 25], ['Round 28.5 mm', 'round', 28.5, 28.5], ['Round 32 mm', 'round', 32, 32], ['Round 40 mm', 'round', 40, 40], ['Round 50 mm', 'round', 50, 50], ['Round 60 mm', 'round', 60, 60], ['Round 80 mm', 'round', 80, 80], ['Round 100 mm', 'round', 100, 100],
  ['Oval 60 × 35 mm', 'round', 60, 35], ['Oval 75 × 42 mm', 'round', 75, 42], ['Oval 90 × 52 mm', 'round', 90, 52], ['Square 25 mm', 'rect', 25, 25], ['Square 40 mm', 'rect', 40, 40], ['Rectangle 25 × 50 mm', 'rect', 25, 50], ['Rectangle 50 × 100 mm', 'rect', 50, 100], ['Hexagon 50 mm', 'poly', 50, 50]];
const PROF = {Straight: {taper: 0, topEdge: 'none', botCh: 0, skirt: false}, Sloped: {taper: 2.5, topEdge: 'chamfer', topR: 1, botCh: .4, skirt: false}, Rounded: {taper: 0, topEdge: 'round', topR: 2.5, botCh: 0, skirt: false},
  'Stepped plinth': {taper: 1, topEdge: 'chamfer', topR: .8, botCh: .3, skirt: true, skirtH: 2.5, skirtO: 2.5}, Flared: {taper: -3, topEdge: 'none', botCh: 0, skirt: false}, Bevelled: {taper: 4, topEdge: 'chamfer', topR: 2, botCh: .5, skirt: false}};

/* [label, min, max, step, unit] */
const R = {w: ['Width', 10, 300, .5, 'mm'], d: ['Depth, front to back', 10, 300, .5, 'mm'], h: ['Height', 1.5, 60, .1, 'mm'], soft: ['Round the corners', 0, 60, .5, 'mm'], sides: ['Sides', 3, 12, 1, ''], turn: ['Turn', -180, 180, 1, '°'],
  taper: ['Narrower at the top by', -12, 30, .1, 'mm'], topR: ['Edge size', 0, 10, .1, 'mm'], botCh: ['Bottom chamfer', 0, 3, .1, 'mm'], skirtH: ['Step height', .5, 20, .1, 'mm'], skirtO: ['Step width', .5, 15, .1, 'mm'],
  detail: ['Texture detail, grid size', .3, 2, .05, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm'],
  'socket.w': ['Width', 2, 80, .5, 'mm'], 'socket.d': ['Depth', 2, 80, .5, 'mm'], 'socket.depth': ['Hole depth', .5, 30, .5, 'mm'], 'socket.x': ['Left – right', -150, 150, .5, 'mm'], 'socket.y': ['Front – back', -150, 150, .5, 'mm'],
  'magnet.d': ['Magnet size', 2, 30, .5, 'mm'], 'magnet.depth': ['Magnet thickness', .5, 10, .1, 'mm'], 'magnet.clr': ['Clearance', 0, .6, .05, 'mm'], 'magnet.x': ['Left – right', -150, 150, .5, 'mm'], 'magnet.y': ['Front – back', -150, 150, .5, 'mm'],
  'model.yaw': ['Turn', -180, 180, 1, '°'], 'model.pitch': ['Lean forward or back', -90, 90, 1, '°'], 'model.roll': ['Lean sideways', -90, 90, 1, '°'], 'model.lift': ['Height above the base', -30, 120, .5, 'mm'], 'model.scale': ['Size', 5, 600, 1, '%'], 'model.x': ['Left – right', -200, 200, .5, 'mm'], 'model.y': ['Front – back', -200, 200, .5, 'mm'],
  '#s': ['Size', 1, 120, .5, 'mm'], '#depth': ['Depth', 0, 12, .1, 'mm'], '#rough': ['Roughness', 0, 1, .01, ''], '#gap': ['Joint width', 0, 6, .1, 'mm'], '#ang': ['Turn the pattern', -180, 180, 1, '°'], '#seed': ['Seed', 1, 9999, 1, ''], '#feather': ['Soft edge', 0, 30, .5, 'mm'], '#rag': ['Ragged edge', 0, 15, .5, 'mm'],
  '#cover': ['Covers', 5, 95, 1, '%'], '#msize': ['Patch size', 4, 150, 1, 'mm'], '#soft': ['Blend between patches', 0, 1, .01, ''], '#zx': ['Left – right', -300, 300, .5, 'mm'], '#zy': ['Front – back', -300, 300, .5, 'mm'], '#zw': ['Width', 1, 400, .5, 'mm'], '#zd': ['Depth', 1, 400, .5, 'mm'], '#rot': ['Turn', -180, 180, 1, '°'], '#wob': ['Wobble', 0, 30, .5, 'mm']};
const E = {kind: [['round'], ['rect'], ['poly'], ['shape'], ['svg']], topEdge: [['none'], ['chamfer'], ['round']], 'socket.type': [['none'], ['round'], ['rect']], 'model.up': [['z'], ['y'], ['x'], ['-z']],
  '#tex': Object.keys(INFO).map(k => [k]), '#mask': [['all'], ['patches'], ['circle'], ['rect'], ['edge'], ['path']], '#relief': [['on'], ['off']]};

/* ---------- loading and checking designs ---------- */
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const rk = k => k.replace(/\.\d+/g, '');
const val = (k, v, d, n) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[rk(k)]; if (!Number.isFinite(v)) return d; v = r ? Math.min(r[2], Math.max(r[1], v)) : v; return /^#?(c1|c2)$/.test(k) ? Math.min(n - 1, Math.max(0, Math.round(v))) : v }
  if (typeof d === 'string') { const o = E[rk(k)]; if (o && !o.some(q => q[0] === v)) return d; return v.slice(0, 80) }
  return v };
const drawing = s => { if (!s || !Array.isArray(s.layers)) return null; const all = polys(s.all); return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: s.layers.slice(0, 24).map(l => ({color: hx(l && l.color, '#000000'), polys: polys(l && l.polys)}))} : null };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {};
  const colors = Array.isArray(o.colors) && o.colors.length ? o.colors.slice(0, 8).map((q, i) => ({name: String(q && q.name || 'Colour ' + (i + 1)).slice(0, 24), hex: hx(q && q.hex, '#888888'), finish: Finish.clean(q && q.finish, q && q.name)})) : d.colors;
  const n = colors.length, p = {colors};
  for (const k in d) { if (['colors', 'layers', 'own'].includes(k)) continue;
    if (d[k] && typeof d[k] === 'object') { p[k] = {}; for (const s in d[k]) p[k][s] = s === 'color' ? hx(o[k] && o[k][s], d[k][s]) : val(k + '.' + s, o[k] && o[k][s], d[k][s], n) }
    else p[k] = val(k, o[k], d[k], n) }
  p.own = drawing(o.own); if (p.kind === 'svg' && !p.own) p.kind = 'round'; if (p.kind === 'shape' && !COIN_SHAPES[p.shape]) p.shape = 'Heart';
  const T = BT.layer('smooth'), one = q => { const r = {}; for (const k in T) r[k] = val('#' + k, q && q[k], T[k], n); if (!INFO[r.tex]) r.tex = 'smooth'; r.name = String(q && q.name || INFO[r.tex].name).slice(0, 40); r.seed = Math.round(r.seed); return r };
  p.layers = (Array.isArray(o.layers) && o.layers.length ? o.layers : d.layers).slice(0, 12).map(one); p.layers[0].mask = 'all'; p.layers[0].invert = false; return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), sel = 0, G = null, SG = null, X = null, tm = 0, ht = 0, edTab = 'pattern', colSel = -1, cutAt = 0, cutAxis = 'y', MD = {tris: null, name: ''}, MP = null, mdl = null, tops = '';
const cur = () => P.layers[sel] || null;
const path = k => k[0] === '#' ? [cur(), k.slice(1)] : (a => { let o = P; for (const s of a.slice(0, -1)) o = o && o[s]; return [o, a[a.length - 1]] })(k.split('.'));
const get = k => { const [o, n] = path(k); return o ? o[n] : 0 }, set = (k, v) => { const [o, n] = path(k); if (o) o[n] = v };

/* ---------- panel ---------- */
const span = () => X && !X.empty ? Math.max(X.W0, X.D0) : 100;
const hiOf = (k, b) => ({'#zx': (X ? X.W0 : 100) / 2 + 10, '#zy': (X ? X.D0 : 100) / 2 + 10, '#zw': span() * 1.2, '#zd': span() * 1.2, '#s': Math.max(30, span() / 2), '#msize': Math.max(40, span()), 'socket.x': span() / 2, 'socket.y': span() / 2, 'magnet.x': span() / 2, 'magnet.y': span() / 2, 'model.x': span(), 'model.y': span()}[rk(k)] || b);
const sl = (k, label) => { const [l, a, b, s, u] = R[rk(k)], v = +(+get(k)).toFixed(3), id = 'b-' + k.replace(/[#.]/g, '-'), hi = hiOf(k, b), lo = a < 0 && hi !== b ? -hi : a;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${lo}" max="${hi}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="b-p${k.replace(/\W/g, '_')}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const sw = (k, label) => `<div class="seg"><span>${label}</span><div class="sw" style="background:none;padding:4px">${P.colors.map((c, i) => `<button data-slot="${k}" data-i="${i}" style="background:${c.hex};flex:none" aria-pressed="${get(k) === i}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('')}</div></div>`;
const pathOf = (a, s, y = -1) => a.map(p => 'M' + p.map(q => (q[0] * s).toFixed(2) + ' ' + (q[1] * s * y).toFixed(2)).join('L') + 'z').join('');
const label = (o, v) => (o.find(q => q[0] === v) || ['', ''])[1];
const thumbs = c => `<div class="shp">${Object.keys(COIN_SHAPES).map(n => `<button data-shape="${n}" aria-pressed="${c === n}" aria-label="${n}" title="${n}">${G && G.builtin(n) ? `<svg viewBox="-52 -52 104 104"><path fill-rule="evenodd" d="${pathOf(G.builtin(n).all, 100)}"/></svg>` : ''}</button>`).join('')}</div>`;
const tcache = {}, tthumb = id => { if (tcache[id]) return tcache[id]; const t = BT.thumb(id), c = document.createElement('canvas'); c.width = c.height = t.n; c.getContext('2d').putImageData(new ImageData(t.data, t.n, t.n), 0, 0); return tcache[id] = c.toDataURL() };
const MASKS = [['all', 'Everywhere'], ['patches', 'Random patches'], ['circle', 'Circle'], ['rect', 'Box'], ['edge', 'Along the edge'], ['path', 'Path']];

function editor() {
  const q = cur(); if (!q) return help('Add a texture layer.', 1); const I = INFO[q.tex], k0 = sel === 0;
  const Pt = `<div class="tex">${BT.LIST.map(([id, nm]) => `<button data-tex="${id}" aria-pressed="${q.tex === id}" title="${nm}"><img alt="" src="${tthumb(id)}"><span>${nm}</span></button>`).join('')}</div>`
    + (q.tex === 'smooth' ? help('A flat surface. Put it under other layers, or on top where the base must stay flat, such as under a figure.', 1) : sl('#s', I.size) + (q.relief === 'off' ? '' : sl('#depth')) + sl('#rough') + (I.gap ? sl('#gap') : '') + sl('#ang'))
    + `<div class="r"><label for="b-seed">Seed</label><span class="num"><input type="number" id="b-seed" data-p="#seed" min="1" max="9999" step="1" value="${q.seed}"></span><button class="wide" data-act="reroll">Roll again</button></div>`
    + seg('#relief', 'Surface', [['on', '3D relief'], ['off', 'Colour only']]) + help(q.relief === 'on' ? 'The pattern is cut into the surface, down to the depth you set. The top of the pattern stays level with the base height.' : 'The surface under this layer stays as it is. Only the colour follows the pattern.', 1);
  let W = k0 ? help('The bottom layer covers the whole base. Add layers above it, and say where each one shows.', 1) : seg('#mask', '', MASKS.slice(1)) + (q.mask === 'all' ? help('This layer covers everything below it.') : '');
  if (!k0) { if (q.mask === 'patches') W += sl('#cover') + sl('#msize') + sl('#soft') + help('The seed decides where the patches fall. Roll again for another arrangement.');
    if (q.mask === 'circle' || q.mask === 'rect') W += sl('#zx') + sl('#zy') + sl('#zw', 'Width') + sl('#zd', 'Depth') + (q.mask === 'rect' ? sl('#rot') : sl('#rot', 'Turn the oval')) + sl('#feather') + sl('#rag') + help('Drag the dot in the Top view to move it.');
    if (q.mask === 'edge') W += sl('#zw', 'Band width') + sl('#feather') + sl('#rag');
    if (q.mask === 'path') W += sl('#zx') + sl('#zy') + sl('#zw', 'Path width') + sl('#rot', 'Direction') + sl('#wob') + sl('#msize', 'Length of a wobble') + sl('#feather') + sl('#rag');
    W += chk('#invert', 'Use everywhere except this') }
  const C = sw('#c1', 'Colour') + (I.second ? sw('#c2', I.second) : '');
  const G3 = {pattern: Pt, where: W, look: C}, T = [['pattern', 'Pattern'], ['where', 'Where it shows'], ['look', 'Colours']];
  if (Panels.n > 2) return `<div class="ed">${T.map(([t, l]) => `<h3>${l}</h3>${G3[t]}`).join('')}</div>`;
  return `<div class="ed"><div class="seg"><div>${T.map(([t, l]) => `<button data-ed="${t}" aria-pressed="${edTab === t}">${l}</button>`).join('')}</div></div>${G3[edTab]}</div>` }
const layers = () => { const L = P.layers;
  return `<ul class="lay">${L.map((q, i) => [q, i]).reverse().map(([q, i]) => `<li class="${i === sel ? 'sel' : ''}"><button class="nm ${q.hide ? 'off' : ''}" data-sel="${i}"><i style="background:${P.colors[q.c1].hex}"></i>${esc(q.name)}<small style="margin-left:auto;color:var(--mut)">${i ? label(MASKS, q.mask) : 'Whole base'}</small></button>${i === sel ? `<div class="act"><button data-up="${i + 1}" ${i + 1 < L.length ? '' : 'disabled'} title="Bring forward">↑</button><button data-up="${i}" ${i ? '' : 'disabled'} title="Send back">↓</button><button data-hide="${i}">${q.hide ? 'Show' : 'Hide'}</button><button data-dup="${i}">Copy</button><button data-del="${i}" ${L.length > 1 ? '' : 'disabled'}>Delete</button></div>` : ''}</li>`).join('')}</ul>`
  + (L.length > 1 ? help('The first layer in the list is on top. Each layer covers what is below it, only where its place says.') : '') + `<label class="pick"><span>Add a layer</span><select id="b-add"><option value="">Choose a texture…</option>${BT.LIST.map(([id, nm]) => `<option value="${id}">${nm}</option>`).join('')}</select></label>` + editor() };
const shapeBody = () => seg('kind', '', [['round', 'Round or oval'], ['rect', 'Rectangle'], ['poly', 'Polygon'], ['shape', 'Shape'], ['svg', 'SVG file']]) + sl('w') + sl('d') + sl('h')
  + (P.kind === 'rect' ? sl('soft') : '') + (P.kind === 'poly' ? sl('sides') + sl('turn') + sl('soft', 'Round the corners') : '')
  + (P.kind === 'shape' ? thumbs(P.shape) + sl('turn') : '') + (P.kind === 'svg' ? `<button class="wide full" data-act="svg">${P.own ? 'Replace the SVG file' : 'Choose an SVG file'}</button>` + help(P.own ? `Using ${esc(P.ownName || 'your drawing')}, stretched to the width and depth.` : 'The outline is taken from the filled shapes in the file.', 1) + sl('turn') : '')
  + (P.kind === 'round' ? help('Give it the same width and depth for a circle, or different ones for an oval.', 1) : '');
const profBody = () => `<p class="sub">Profiles</p><div class="add">${Object.keys(PROF).map(k => `<button data-prof="${k}">${k}</button>`).join('')}</div>` + sl('taper') + seg('topEdge', 'Top edge', [['none', 'Sharp'], ['chamfer', 'Chamfer'], ['round', 'Round']]) + (P.topEdge === 'none' ? '' : sl('topR')) + sl('botCh')
  + chk('skirt', 'A step at the bottom') + (P.skirt ? sl('skirtH') + sl('skirtO') : '') + help('A base that is wider at the bottom looks like a plinth and sits steady. A flared base (a negative number) is wider at the top and needs support.', 1);
const fitBody = () => seg('socket.type', 'Hole for the model', [['none', 'None'], ['round', 'Round'], ['rect', 'Box']]) + (P.socket.type === 'none' ? help('A hole or slot in the top, for a peg or a tab under the model.', 1) : sl('socket.w', P.socket.type === 'round' ? 'Peg size' : 'Width') + (P.socket.type === 'rect' ? sl('socket.d') : '') + sl('socket.depth') + sl('socket.x') + sl('socket.y'))
  + `<p class="sub">Magnet</p>` + chk('magnet.on', 'A pocket for a magnet in the bottom') + (P.magnet.on ? sl('magnet.d') + sl('magnet.depth') + sl('magnet.clr') + sl('magnet.x') + sl('magnet.y') + help('Glue the magnet in with its pole the right way round. The pocket is open at the bottom.') : '');
const modelBody = () => { const m = P.model; let h = `<button class="wide full" data-act="model-open">${MD.tris ? 'Choose another model' : 'Open a model (STL, OBJ or 3MF)'}</button>`;
  if (!MD.tris) return h + help('Shows a figurine or model standing on the base, so you can check the size and fit. It is only a preview. It is not printed, and it is not saved with the design.', 1);
  h += help(`${esc(MD.name)}: ${MP ? MP.size.map(v => v.toFixed(0)).join(' × ') + ' mm' : ''}`, 1) + chk('model.show', 'Show the model') + seg('model.up', 'Which way is up in the file', [['z', 'Z'], ['y', 'Y'], ['x', 'X'], ['-z', 'Upside down']]);
  return h + sl('model.yaw') + sl('model.pitch') + sl('model.roll') + sl('model.lift') + sl('model.scale') + sl('model.x') + sl('model.y') + `<label class="pick"><span>Model colour</span><input type="color" data-mcol value="${m.color}"></label>`
    + `<div class="add"><button data-act="model-sit">Sit on the base</button><button data-act="model-fit">Fit to the base</button><button data-act="model-drop">Remove the model</button></div>` };
const FILS = () => `<ul class="fils">${P.colors.map((c, i) => `<li class="${i === colSel ? 'sel' : ''}"><button data-cs="${i}" aria-expanded="${i === colSel}"><i style="background:${c.hex}"></i><b>${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${i === colSel ? `<div class="slot"><input type="color" data-col="${i}" value="${c.hex}" aria-label="Colour ${i + 1}"><input class="txt" data-cname="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of colour ${i + 1}"><select class="txt fin" data-cfin="${i}" aria-label="Finish of colour ${i + 1}">${Finish.options(c.finish)}</select><button class="wide" data-fil="${i}">From my library</button></div>` : ''}</li>`).join('')}</ul><div class="add">${P.colors.length < 8 ? '<button data-act="cadd">+ Colour</button>' : ''}${P.colors.length > 2 ? '<button data-act="cdel">Remove last</button>' : ''}<button data-act="fsave">Save to my library</button></div>`
  + (X && !X.empty ? help(`${X.slots.length} colour${X.slots.length === 1 ? '' : 's'} used. Each one prints as its own part of the same base.`, 1) : '');
const secs = [
  ['start', 'Start', () => `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>` + `<label class="pick"><span>Standard sizes</span><select id="b-size"><option value="">Choose a size…</option>${SIZES.map(([n], i) => `<option value="${i}">${n}</option>`).join('')}</select></label>` + help('Tabletop miniatures stand on round bases of 25 to 50 mm, and on ovals for riders and large creatures.', 1), () => ''],
  ['shape', 'Shape and size', shapeBody, () => X && !X.empty ? `${X.W0.toFixed(0)} × ${X.D0.toFixed(0)} × ${P.h} mm` : ''],
  ['profile', 'Profile and edges', profBody, () => P.skirt ? 'Stepped' : P.taper > .5 ? 'Sloped' : P.taper < -.5 ? 'Flared' : 'Straight'],
  ['textures', 'Textures', layers, () => `${P.layers.length} layer${P.layers.length === 1 ? '' : 's'}`],
  ['colours', 'Colours', FILS, () => P.colors.map(c => `<i style="background:${c.hex}"></i>`).join('')],
  ['fit', 'Hole and magnet', fitBody, () => [P.socket.type !== 'none' ? 'Hole' : '', P.magnet.on ? 'Magnet' : ''].filter(Boolean).join(', ') || 'None'],
  ['model', 'Model preview', modelBody, () => MD.tris ? esc(MD.name).slice(0, 18) : ''],
  ['printer', 'Printer', () => sl('detail') + sl('bedX') + sl('bedY') + help('A finer grid gives sharper brick lines and smoother texture, and takes longer to build and slice. Keep joints at least as wide as the nozzle, 0.4 mm.', 1), () => `${P.detail} mm grid`]];
const COLS = {1: [['start', 'shape', 'profile', 'textures', 'colours', 'fit', 'model', 'printer']], 2: [['start', 'shape', 'profile', 'textures'], ['colours', 'fit', 'model', 'printer']], 3: [['start', 'shape', 'profile'], ['textures', 'colours'], ['fit', 'model', 'printer']]};
const opens = Panels.open('base-maker-open', ['start', 'textures']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('b-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('b-undo').disabled = !hist.length; $('b-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(150, X && X.ms > 300 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); sel = 0; hard() };
// the model moves without rebuilding the base
const live = k => k.startsWith('model.'), after = k => { if (live(k)) modelFix(); else kick() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[t.dataset.col].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[t.dataset.cname].name = t.value || 'Colour'; later(); return }
  if (t.dataset.mcol !== undefined) { P.model.color = t.value; modelFix(); later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[rk(k)]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, k === '#seed' ? Math.round(v) : v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); after(k); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel(); if (t.dataset.mcol !== undefined) return commit();
  if (t.dataset.cfin) { P.colors[t.dataset.cfin].finish = t.value; paint(); commit(); return }
  if (t.id === 'b-add') { if (t.value) { const n = lay(t.value, {seed: 1 + Math.floor(Math.random() * 9000), mask: 'patches', c1: Math.min(P.colors.length - 1, 1 + P.layers.length % 5), c2: 1}); P.layers.push(n); sel = P.layers.length - 1; opens.is('textures'); hard() } return }
  if (t.id === 'b-size') { const s = SIZES[+t.value]; if (s) { P.kind = s[1]; P.w = s[2]; P.d = s[3]; hard() } return }
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else if (t.type === 'checkbox') { set(k, t.checked); hard(); if (live(k)) modelFix() }
  else { const r = R[rk(k)], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number' || ['sides'].some(q => rk(k) === q)) { panel(); after(k) } later() } });
const near = (h, p) => 0;
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.ed) { edTab = d.ed; return panel() }
  if (d.cs) { colSel = +d.cs === colSel ? -1 : +d.cs; return panel() }
  if (d.seg) { set(d.seg, isNaN(+d.val) || /up$/.test(d.seg) ? d.val : +d.val); if (d.seg === 'kind' && d.val === 'svg' && !P.own) { P.kind = 'round'; return $('b-svg').click() } return live(d.seg) ? (panel(), modelFix(), commit()) : hard() }
  if (d.slot) { set(d.slot, +d.i); return hard() }
  if (d.sel) { sel = +d.sel; panel(); return draw2d() }
  if (d.tex !== undefined) { const q = cur(), old = INFO[q.tex]; if (q.name === old.name) q.name = INFO[d.tex].name; q.tex = d.tex; Object.assign(q, INFO[d.tex].def); return hard() }
  if (d.prof) { Object.assign(P, PROF[d.prof]); return hard() }
  if (d.shape) { P.shape = d.shape; return hard() }
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), colors: P.colors, bedX: P.bedX, bedY: P.bedY, model: P.model});
  if (d.fil) return Filaments.pick(f => { P.colors[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  const L = P.layers;
  if (d.up) { const i = +d.up; if (i && i < L.length) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; if (sel === i) sel = i - 1; else if (sel === i - 1) sel = i; L[0].mask = 'all'; L[0].invert = false } return hard() }
  if (d.hide) { L[d.hide].hide = !L[d.hide].hide; return hard() }
  if (d.dup) { const n = {...L[d.dup], seed: 1 + Math.floor(Math.random() * 9000), name: (L[d.dup].name + ' copy').slice(0, 40)}; L.splice(+d.dup + 1, 0, n); sel = +d.dup + 1; return hard() }
  if (d.del) { if (L.length > 1) { L.splice(+d.del, 1); sel = Math.min(sel, L.length - 1); L[0].mask = 'all'; L[0].invert = false } return hard() }
  switch (d.act) {
    case 'reroll': cur().seed = 1 + Math.floor(Math.random() * 9000); return hard();
    case 'fsave': return void Filaments.addAll(P.colors).then(n => say(n ? `Added ${n} to your library` : 'They are already in your library')).catch(x => say(Filaments.why(x)));
    case 'cadd': colSel = P.colors.length; P.colors.push({name: 'Colour ' + (P.colors.length + 1), hex: '#3c6fd1', finish: 'basic'}); return hard();
    case 'cdel': { const n = P.colors.length - 1; P.colors.pop(); P.layers.forEach(q => { q.c1 = Math.min(q.c1, n - 1); q.c2 = Math.min(q.c2, n - 1) }); return hard() }
    case 'svg': return $('b-svg').click();
    case 'model-open': return $('b-model').click();
    case 'model-sit': Object.assign(P.model, {lift: 0, x: 0, y: 0}); panel(); modelFix(); return commit();
    case 'model-fit': return fitModel();
    case 'model-drop': MD = {tris: null, name: ''}; MP = null; clearModel(); panel(); draw2d(); ask(); return say('Removed the model');
    case 'file-save': return save(base() + '.json', strip(P));
    case 'file-open': return $('b-file').click();
  } });
$('b-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!G) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? G.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text into outlines and try again.');
  P.own = s; P.ownName = f.name.replace(/\.svg$/i, '').slice(0, 40); P.kind = 'svg'; say(`Using ${P.ownName} as the outline`); hard() };
ArtLib.target('bases', 'Bases', 'Uses it as the outline of a figurine base', (s, n) => ArtLib.feed($('b-svg'), s, n));
const goto = s => { last = s; P = clean(JSON.parse(s)); if (!cur()) sel = 0; try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- the model ---------- */
$('b-model').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { say('Reading the model…'); MD = {tris: await BaseModel.read(f), name: f.name}; P.model.show = true; mdlBuild();
    const s0 = BaseModel.place(MD.tris, {...P.model, scale: 100, lift: 0, x: 0, y: 0}, 0).size, fit = Math.min(X.W0 / s0[0], X.D0 / s0[1]) * 100;
    if (fit < 25 || fit > 400) { P.model.scale = Math.round(fit * .8); say(`Scaled to fit the base. Set the size to 100 % if the model is already the right size.`) } else say(`Opened ${f.name}`);
    Object.assign(P.model, {lift: 0, x: 0, y: 0}); panel(); modelFix(); commit() } catch (x) { console.error(x); say(x && x.message || 'That model could not be read.') } };
function fitModel() { if (!MD.tris || !X) return; const s0 = BaseModel.place(MD.tris, {...P.model, scale: 100, lift: 0, x: 0, y: 0}, 0).size; P.model.scale = Math.max(5, Math.min(600, Math.round(Math.min(X.W0 / s0[0], X.D0 / s0[1]) * 80))); panel(); modelFix(); commit() }

/* ---------- 3D ---------- */
const host = $('b-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z');
const all = new THREE.Group(); scene.add(all);
let yaw = .35, pit = .95, zoom = 1, raf = 0, an = 0, baseMat = null, baseMesh = null, modelMesh = null, junk = [];
const dump = () => { junk.forEach(j => j.dispose()); junk = [] };
function scene3() {
  if (baseMesh) { all.remove(baseMesh); baseMesh.geometry.dispose(); baseMesh = null }
  if (!baseMat) { baseMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7, metalness: .03, flatShading: true, side: THREE.DoubleSide}); Finish.apply(baseMat, 'basic', [.7, .03, 0]) }
  const {vp, np, tv, G: g, slot} = X, n = tv.length / 3, pos = new Float32Array(n * 9), col = new Float32Array(n * 9), rgbs = P.colors.map(c => { const k = new THREE.Color(c.hex); return [k.r, k.g, k.b] });
  for (let t = 0; t < n; t++) { let cx = 0, cy = 0; for (let v = 0; v < 3; v++) { const i = tv[t * 3 + v] * np; pos[t * 9 + v * 3] = vp[i]; pos[t * 9 + v * 3 + 1] = vp[i + 1]; pos[t * 9 + v * 3 + 2] = vp[i + 2]; cx += vp[i]; cy += vp[i + 1] }
    const ci = Math.min(g.nx - 2, Math.max(0, Math.floor((cx / 3 - g.x0) / g.c))), cj = Math.min(g.ny - 2, Math.max(0, Math.floor((cy / 3 - g.y0) / g.c))), c = rgbs[slot[cj * (g.nx - 1) + ci]] || rgbs[0];
    for (let v = 0; v < 3; v++) { col[t * 9 + v * 3] = c[0]; col[t * 9 + v * 3 + 1] = c[1]; col[t * 9 + v * 3 + 2] = c[2] } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  baseMesh = new THREE.Mesh(geo, baseMat); all.add(baseMesh) }
function clearModel() { if (mdl) { all.remove(mdl); mdl.geometry.dispose(); mdl.material.dispose(); mdl = null } }
function mdlBuild() { clearModel(); if (!MD.tris) return; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(MD.tris, 3)); geo.computeVertexNormals();
  mdl = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: P.model.color, roughness: .55, metalness: .05, side: THREE.DoubleSide})); mdl.matrixAutoUpdate = false; all.add(mdl) }
function modelFix() { if (!MD.tris || !X || X.empty) { MP = null; ask(); return }
  if (!mdl) mdlBuild(); MP = BaseModel.place(MD.tris, P.model, X.h); mdl.matrix.copy(MP.M); mdl.matrixWorldNeedsUpdate = true; mdl.visible = !!P.model.show; mdl.material.color.set(P.model.color); mdl.userData.hull = null;
  const s = root.querySelector('[data-sum="model"]'); if (s) s.textContent = MD.name.slice(0, 18); draw2d(); ask(); later() }
const tint = () => { if (baseMat) Finish.apply(baseMat, 'basic', [.7, .03, 0]) };
Finish.onChange(() => { tint(); ask() });
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const zt = Math.max(X.h, MP && P.model.show ? MP.zTop : 0), r = Math.hypot(X.W0, X.D0, zt) / 2 * 1.05, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom, zc = zt / 2;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, zc + Math.sin(pit) * d); cam.lookAt(0, 0, zc); cam.setViewOffset(w, h, 0, h * .03, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
function turnTo(b) { cancelAnimationFrame(an); const p0 = pit, p1 = (b ? -1 : 1) * Math.max(.6, Math.abs(pit)), t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const go = t => { const k = still ? 1 : Math.min(1, (t - t0) / 700), e = k * k * (3 - 2 * k); pit = p0 + (p1 - p0) * e; ask(); if (k < 1) an = requestAnimationFrame(go) }; an = requestAnimationFrame(go) }
$('b-flip').onclick = () => turnTo(pit > 0);
$('b-showm').onchange = e => { P.model.show = e.target.checked; panel(); modelFix(); commit() };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine,label') || !host.classList.contains('on')) return; cancelAnimationFrame(an); pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }

/* ---------- 2D ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// the colour map seen from above, shaded by the relief, as a picture
function topImage() { const g = X.G, w = g.nx - 1, h = g.ny - 1, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'), im = ctx.createImageData(w, h), cols = P.colors.map(c => rgb(c.hex)), md = Math.max(.5, ...P.layers.filter(l => !l.hide && l.relief !== 'off').map(l => l.depth));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * g.nx + i, ins = g.inside[k] + g.inside[k + 1] + g.inside[k + g.nx] + g.inside[k + g.nx + 1]; if (ins < 3) continue;
    const z = (X.drop[k] + X.drop[k + 1] + X.drop[k + g.nx] + X.drop[k + g.nx + 1]) / 4, gx = (X.drop[k + 1] + X.drop[k + g.nx + 1] - X.drop[k] - X.drop[k + g.nx]) / (2 * g.c), gy = (X.drop[k + g.nx] + X.drop[k + g.nx + 1] - X.drop[k] - X.drop[k + 1]) / (2 * g.c),
      lit = Math.min(1.3, Math.max(.55, .92 + (gx * .6 - gy * .6) * .35 - z / md * .12)), c = cols[X.slot[j * w + i]] || cols[0], q = ((h - 1 - j) * w + i) * 4; im.data[q] = c[0] * lit; im.data[q + 1] = c[1] * lit; im.data[q + 2] = c[2] * lit; im.data[q + 3] = 255 }
  ctx.putImageData(im, 0, 0); return cv.toDataURL() }
function topSvg(w, h, big, el) {
  if (!X || X.empty) return ''; const pad = big ? 46 : 22, ext = Math.max(X.W0, X.D0), mw = MP && P.model.show ? 1 : 0, s = Math.min((w - 2 * pad) / (X.W0 + 8), (h - 2 * pad) / (X.D0 + 8)); el._s = s; const g = X.G; let o = '';
  o += `<image href="${tops}" x="${(g.x0 + g.c / 2) * s}" y="${-(g.y0 + (g.ny - 1) * g.c - g.c / 2) * s}" width="${(g.nx - 1) * g.c * s}" height="${(g.ny - 1) * g.c * s}" preserveAspectRatio="none" style="image-rendering:${g.c * s > 1.6 ? 'pixelated' : 'auto'}"/>`;
  o += `<path fill="none" stroke="var(--edge)" stroke-width="1.2" d="${pathOf(X.outline, s)}"/>`;
  const sh = (c, y) => [c[0] * s, -c[1] * s];
  if (P.socket.type !== 'none') { const t = P.socket, [x, y] = sh([t.x, t.y]); o += t.type === 'round' ? `<circle cx="${x}" cy="${y}" r="${t.w * s / 2}" fill="none" stroke="var(--sel)" stroke-width="1.4" stroke-dasharray="4 3"/>` : `<rect x="${x - t.w * s / 2}" y="${y - t.d * s / 2}" width="${t.w * s}" height="${t.d * s}" fill="none" stroke="var(--sel)" stroke-width="1.4" stroke-dasharray="4 3"/>` }
  if (P.magnet.on) { const t = P.magnet, [x, y] = sh([t.x, t.y]); o += `<circle cx="${x}" cy="${y}" r="${t.d * s / 2}" fill="none" stroke="var(--sel)" stroke-width="1" stroke-dasharray="1 4"/>` }
  const q = cur(); if (big && q && sel > 0 && !q.hide && ['circle', 'rect', 'path'].includes(q.mask)) { const [x, y] = sh([q.zx, q.zy]), a = -q.rot;
    o += `<g transform="translate(${x} ${y}) rotate(${a})" fill="none" stroke="var(--sel)" stroke-width="1.6" stroke-dasharray="6 4">${q.mask === 'circle' ? `<ellipse rx="${q.zw * s / 2}" ry="${q.zd * s / 2}"/>` : q.mask === 'rect' ? `<rect x="${-q.zw * s / 2}" y="${-q.zd * s / 2}" width="${q.zw * s}" height="${q.zd * s}"/>` : `<path d="M${-ext * s} ${-q.zw * s / 2}H${ext * s}M${-ext * s} ${q.zw * s / 2}H${ext * s}"/>`}</g><circle data-drag="zone" class="drag" cx="${x}" cy="${y}" r="9" fill="var(--sel)" fill-opacity=".85" stroke="var(--v1)" stroke-width="2" style="cursor:move"/>` }
  if (mw && MP) { const hl = BaseModel.hull(MD.tris, MP.M, 0, 1); if (hl.length > 2) o += `<path fill="rgba(90,140,230,.22)" stroke="var(--sel)" stroke-width="1.4" stroke-dasharray="3 3" ${big ? 'data-drag="model" style="cursor:move"' : ''} d="M${hl.map(p => (p[0] * s).toFixed(1) + ' ' + (-p[1] * s).toFixed(1)).join('L')}z"/>` }
  if (big) { const y = X.D0 / 2 * s + 18, x = X.W0 / 2 * s; o += `<path stroke="var(--dim)" d="M${-x} ${y}H${x}M${-x} ${y - 4}v8M${x} ${y - 4}v8"/><text y="${y + 14}" text-anchor="middle">${+X.W0.toFixed(1)} × ${+X.D0.toFixed(1)} mm</text>` }
  return o }
function top2d(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X || X.empty) return; el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = topSvg(w, h, el.parentNode.classList.contains('on'), el) }
let secKey = '', secPolys = [];
function profile(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X || X.empty) return; const big = el.parentNode.classList.contains('on'), pad = big ? 46 : 22, wide = cutAxis === 'y' ? X.W0 : X.D0, mx = MP && P.model.show ? MP.zTop : 0, zt = Math.max(X.h, mx) + 4;
  const key = cutAxis + cutAt.toFixed(2) + '|' + X.seq; if (key !== secKey) { secKey = key; try { secPolys = X.section(cutAxis, cutAt) } catch (e) { secPolys = [] } }
  const s = Math.min((w - 2 * pad) / (wide + 10), (h - 2 * pad - 14) / zt), y0 = big ? Math.min(h / 2 - 96, zt * s / 2 + 10) : h / 2 - pad - 10, rect = (a, b) => [a * s, y0 - b * s]; let o = `<path stroke="var(--grid)" d="M${-w / 2 + 8} ${y0}H${w / 2 - 8}"/>`;
  o += `<path fill="var(--art)" fill-rule="evenodd" stroke="var(--edge)" stroke-width="1.2" d="${secPolys.map(p => 'M' + p.map(q => { const [a, b] = rect(q[0], q[1]); return a.toFixed(1) + ' ' + b.toFixed(1) }).join('L') + 'z').join('')}"/>`;
  if (MP && P.model.show) { const hl = BaseModel.hull(MD.tris, MP.M, cutAxis === 'y' ? 0 : 1, 2); if (hl.length > 2) o += `<path fill="rgba(90,140,230,.22)" stroke="var(--sel)" stroke-width="1.4" stroke-dasharray="3 3" d="M${hl.map(p => rect(p[0], p[1]).map(v => v.toFixed(1)).join(' ')).join('L')}z"/>` }
  if (big) { const [x1] = rect(-wide / 2, 0), [x2] = rect(wide / 2, 0), [, yb] = rect(0, X.h); o += `<path stroke="var(--dim)" d="M${x1} ${y0 + 16}H${x2}M${x1} ${y0 + 12}v8M${x2} ${y0 + 12}v8M${x2 + 14} ${y0}V${yb}M${x2 + 10} ${y0}h8M${x2 + 10} ${yb}h8"/><text y="${y0 + 30}" text-anchor="middle">${+wide.toFixed(1)} mm</text><text x="${x2 + 20}" y="${(y0 + yb) / 2 + 4}">${+X.h.toFixed(1)} mm</text>` }
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (!X || X.empty || root.hidden) return; top2d($('b-gtop')); profile($('b-gprof')) }
{ const el = $('b-gtop'); let g = null;
  el.addEventListener('pointerdown', e => { if (!el.parentNode.classList.contains('on')) return; const t = e.target.dataset.drag; if (!t) return; const o = t === 'zone' ? cur() : P.model;
    g = {x: e.clientX, y: e.clientY, kx: t === 'zone' ? 'zx' : 'x', ky: t === 'zone' ? 'zy' : 'y', o, ox: o[t === 'zone' ? 'zx' : 'x'], oy: o[t === 'zone' ? 'zy' : 'y'], t}; el.setPointerCapture(e.pointerId); e.preventDefault() });
  el.addEventListener('pointermove', e => { if (!g) return; const f = v => Math.round(v * 2) / 2, c = (v, k) => Math.min(R[k][2], Math.max(R[k][1], v)), snp = v => Math.abs(v) < .6 ? 0 : v;
    g.o[g.kx] = c(snp(f(g.ox + (e.clientX - g.x) / el._s)), g.t === 'zone' ? '#zx' : 'model.x'); g.o[g.ky] = c(snp(f(g.oy - (e.clientY - g.y) / el._s)), g.t === 'zone' ? '#zy' : 'model.y'); g.m = 1; if (g.t === 'zone') kick(); else modelFix() });
  const end = () => { if (g && g.m) { panel(); commit() } g = null }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end) }
const paint = () => { scene3Safe(); draw2d(); ask() }, scene3Safe = () => { if (X && !X.empty) scene3() };
new ResizeObserver(() => { draw2d(); render() }).observe($('b-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });
const setCut = () => { const c = $('b-cut'), e = (cutAxis === 'y' ? X.D0 : X.W0) / 2; c.min = -e; c.max = e; c.step = .5; cutAt = Math.min(e, Math.max(-e, cutAt)); c.value = cutAt; $('b-axis').textContent = cutAxis === 'y' ? 'Across the width' : 'Across the depth' };
$('b-cut').oninput = e => { cutAt = +e.target.value; profile($('b-gprof')) };
$('b-axis').onclick = () => { cutAxis = cutAxis === 'y' ? 'x' : 'y'; cutAt = 0; setCut(); draw2d() };

/* ---------- build ---------- */
let seq = 0;
function rebuild() { if (!G) return; const t0 = performance.now(); let Y;
  try { Y = G.build(P) } catch (e) { console.error(e); $('b-st').textContent = 'This combination could not be built. Try Undo.'; return }
  Y.ms = performance.now() - t0; Y.seq = ++seq; X = Y; const n = $('b-notes'); n.textContent = ''; Y.notes.forEach(t => { const l = document.createElement('li'); l.textContent = t; n.append(l) });
  if (Y.empty) { if (baseMesh) { all.remove(baseMesh); baseMesh = null } draw2d(); render(); $('b-st').textContent = 'Nothing to show'; Shell.tell('bases'); panel(); return }
  scene3(); tops = topImage(); setCut(); secKey = ''; if (MD.tris) modelFix(); draw2d(); render(); panel();
  $('b-st').textContent = `${X.W0.toFixed(0)} × ${X.D0.toFixed(0)} × ${P.h} mm, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('bases');
  const w = $('b-which'), o = w.value; w.innerHTML = '<option value="-1">All colours</option>' + X.slots.map(i => `<option value="${i}">${esc(P.colors[i].name)}</option>`).join(''); if ([...w.options].some(q => q.value === o)) w.value = o }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('b-mf3').hidden = false;
const say = t => $('b-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `base-${P.kind === 'svg' ? 'svg' : P.kind === 'shape' ? P.shape.toLowerCase() : P.kind}-${Math.round(X && !X.empty ? X.W0 : P.w)}x${Math.round(X && !X.empty ? X.D0 : P.d)}x${Math.round(P.h)}mm`;
function pieces() { const ps = X.parts(), w = +$('b-which').value; return (w < 0 ? ps : ps.filter(p => p.slot === w)).map(p => ({slot: p.slot, name: ascii(P.colors[p.slot].name), rgb: rgb(P.colors[p.slot].hex).map(v => v / 255), tris: p.tris})) }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; let L; try { L = pieces() } catch (e) { console.error(e); return say('The parts could not be cut for export. Try one colour.') } if (!L.length) return say('There is nothing to export.');
  const b = base(), files = [];
  if (ext === 'stl') L.forEach(c => files.push({name: L.length > 1 ? `${b}-${c.name}.stl` : b + '.stl', data: SG.stl([c])}));
  else if (ext === 'step') { const n = L.reduce((s, c) => s + c.tris.length / 9, 0); if (n > 40000) return say(`A STEP file of ${n.toLocaleString()} triangles would be huge. Use STL or 3MF, or raise the grid size under Printer.`); L.forEach(c => files.push({name: L.length > 1 ? `${b}-${c.name}.step` : b + '.step', data: SG.step([{name: c.name, rgb: c.rgb, tris: c.tris}], c.name, .06, .9999999, 2e-4)})) }
  else files.push({name: b + '.3mf', data: SG.mf3(L, [P.bedX, P.bedY])});
  if (files.length === 1) save(files[0].name, files[0].data); else save(`${b}-${ext}.zip`, SG.zip(files)) }
$('b-stl').onclick = () => out('stl'); $('b-step').onclick = () => out('step'); $('b-mf3').onclick = () => out('3mf');
$('b-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || !Array.isArray(o.layers)) throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a base design.') } };

panel();
Shell.add('bases', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('b-file').click(), say, save, vol: () => X && !X.empty ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() }, home() { cancelAnimationFrame(an); yaw = .35; pit = .95; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); const CG = CoinGeom(THREE, w, SG.getTris); G = BaseGeom(THREE, w, CG, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('b-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__base = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), DEF, SIZES, PROF, clean, out: ext => { out(ext) },
  setModel: (tris, name = 'test') => { MD = {tris, name}; mdlBuild(); modelFix(); panel() }, get MP() { return MP }, parts: () => pieces(), get P() { return P }, get X() { return X }, get MD() { return MD }, stl: c => SG.stl([c]), mf3: (L) => SG.mf3(L, [P.bedX, P.bedY]), step: (L) => SG.step(L, 'x', .06, .9999999, 2e-4), zip: f => SG.zip(f)};
}
