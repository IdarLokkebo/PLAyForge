/* Frame maker: controls, profile editor, views and export */
{
const $ = id => document.getElementById(id), root = $('tool-frames'), LS = 'frame-maker-1', LP = 'frame-maker-profiles';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let uid = 1; const nid = () => 'r' + (uid++) + Math.random().toString(36).slice(2, 6);

/* ---------- the design ---------- */
const ITEM = {name: 'Ornament', kind: 'motif', shape: 'Laurel leaf', svg: null, where: 'run', size: 14, at: 50, rot: 0, flip: false, grow: 0, gap: 18, clear: 20, alt: 'middle', line: 1.6, wave: 3, mode: 'raise', h: 1.2, d: .6, dome: 0, slot: 0, hide: false};
const it = o => ({...ITEM, ...o, id: nid()});
const nodesOf = n => FRAME_PROFILES[n].map(([x, y, c]) => ({x, y, c}));
const DEF = () => ({mount: 'rebate', w: 130, h: 180, pw: 28, ph: 22, nodes: nodesOf('Classic'), rabW: 5, rabD: 5, clr: .5, lip: 'slope', gap: 5, ledgeW: 14, ledgeT: 3,
  clips: false, back: false, backT: 3, screws: false, screwD: 3, screwL: 8, fixGap: 150, clipL: 22, clipW: 10, clipT: 2.4,
  make: 'auto', lay: 'back', diag: false, joint: 'keys', keyL: 16, keyW: 8, keyD: 3, jclr: .15, pinD: 4, pinL: 16, hang: 'none', slot: 0, layer: .2, ...Prefs.bed,
  colors: [{name: 'Walnut brown', hex: '#6b4328', finish: 'matte'}, {name: 'Silk gold', hex: '#d9ab3c', finish: 'silk'}, {name: 'Black', hex: '#24262e', finish: 'matte'}, {name: 'White', hex: '#f1f0ea', finish: 'basic'}],
  orn: [it({name: 'Leaf vine', kind: 'vine', size: 12, at: 44, gap: 13, wave: 2.6, line: 1.4, h: 1, slot: 1})]});
const PRE = {
  'Leaf vine': () => ({}),
  'Plain gallery': () => ({w: 210, h: 297, pw: 18, ph: 16, nodes: nodesOf('Flat'), slot: 2, orn: []}),
  'Laurel': () => ({w: 130, h: 180, pw: 30, ph: 20, nodes: nodesOf('Bevel'), slot: 3, orn: [it({name: 'Laurel run', shape: 'Leaf pair', size: 14, at: 48, rot: -90, gap: 15, clear: 24, slot: 1, h: 1, dome: .6}), it({name: 'Corner rosettes', shape: 'Rosette', where: 'corners', size: 21, at: 50, slot: 1, h: 1.4, dome: .6}), it({name: 'Gold edge', kind: 'line', at: 94, line: 2, mode: 'flush', slot: 1})]}),
  'Baroque': () => ({w: 240, h: 300, pw: 46, ph: 28, rabW: 6, rabD: 6, nodes: nodesOf('Scoop'), slot: 1, make: 'sides', hang: 'key', orn: [it({name: 'Corner sprays', shape: 'Corner spray', where: 'corners', size: 105, at: 52, h: 1.8, dome: .8, slot: 1}), it({name: 'Palmettes', shape: 'Palmette', where: 'centres', size: 38, at: 52, h: 1.8, dome: .8, slot: 1})]}),
  'Shadow box': () => ({w: 180, h: 220, pw: 26, ph: 50, rabW: 5, rabD: 34, nodes: nodesOf('Flat'), slot: 0, clips: true, back: true, hang: 'key', joint: 'keys', orn: []}),
  'Canvas floater': () => ({mount: 'float', screws: true, w: 300, h: 400, pw: 10, ph: 26, nodes: nodesOf('Flat'), slot: 2, joint: 'pins', pinD: 3, pinL: 10, orn: []}),
  'Large canvas': () => ({w: 500, h: 700, pw: 44, ph: 34, rabW: 7, rabD: 20, nodes: [{x: 0, y: .85, c: 'line'}, {x: .1, y: .85, c: 's'}, {x: .75, y: 1, c: 'line'}, {x: 1, y: .92, c: 'line'}], lip: 'slope', slot: 0, hang: 'key', orn: [it({name: 'Oak leaves', shape: 'Oak leaf', size: 24, at: 48, gap: 30, clear: 40, slot: 1, h: 1.4, dome: .6}), it({name: 'Corner rosettes', shape: 'Rosette', where: 'corners', size: 32, at: 48, slot: 1, h: 1.8, dome: .8})]})};

/* [label, min, max, step, unit]; "#" keys belong to the selected ornament, "@" keys to the selected profile point */
const R = {w: ['Picture width', 30, 1500, .5, 'mm'], h: ['Picture height', 30, 1500, .5, 'mm'], pw: ['Moulding width', 8, 100, .5, 'mm'], ph: ['Moulding height', 6, 100, .5, 'mm'],
  rabW: ['Lip over the picture', 2, 20, .5, 'mm'], rabD: ['Depth for the picture', 1, 85, .5, 'mm'], backT: ['Back panel thickness', 1.2, 8, .2, 'mm'], clr: ['Room round the picture', 0, 4, .1, 'mm'], gap: ['Gap round the canvas', 1, 20, .5, 'mm'], ledgeW: ['Ledge width', 5, 40, .5, 'mm'], ledgeT: ['Ledge thickness', 1.6, 8, .2, 'mm'],
  screwD: ['Screw thickness', 2, 5, .1, 'mm'], screwL: ['Depth of the screw holes', 4, 25, .5, 'mm'], fixGap: ['Distance between, at most', 40, 400, 5, 'mm'], clipL: ['Clip length', 12, 50, .5, 'mm'], clipW: ['Clip width', 6, 20, .5, 'mm'], clipT: ['Clip thickness', 1.2, 5, .2, 'mm'],
  keyL: ['Key length', 8, 40, .5, 'mm'], keyW: ['Key width', 4, 20, .5, 'mm'], keyD: ['Key depth', 1, 10, .2, 'mm'], jclr: ['Joint clearance', 0, .5, .01, 'mm'], pinD: ['Pin diameter', 1.5, 10, .1, 'mm'], pinL: ['Pin length', 6, 50, 1, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm'], bedZ: ['Print height', 50, 600, 1, 'mm'],
  '#size': ['Size, longest side', 2, 300, .5, 'mm'], '#at': ['Inner edge – outer edge', 0, 100, 1, '%'], '#rot': ['Rotate', -180, 180, 1, '°'], '#grow': ['Fatten or slim', -2, 3, .05, 'mm'], '#gap': ['Spacing', 3, 200, .5, 'mm'], '#clear': ['Keep away from the corners', 0, 300, 1, 'mm'],
  '#line': ['Line width', .4, 40, .1, 'mm'], '#wave': ['Height of the waves', 0, 20, .1, 'mm'], '#h': ['Height', .2, 8, .1, 'mm'], '#d': ['Depth', .2, 8, .1, 'mm'], '#dome': ['Rounded edge', 0, 3, .1, 'mm'],
  '@x': ['Across, from the picture', 0, 100, .1, 'mm'], '@y': ['Height', 0, 70, .1, 'mm']};
const CURVES = [['line', 'Straight'], ['round', 'Rounded'], ['hollow', 'Hollow'], ['s', 'S-curve'], ['bead', 'Bead'], ['flute', 'Groove']];
const MODES = [['raise', 'Raised'], ['flush', 'Colour'], ['engrave', 'Engraved']], WHERE = [['run', 'Along the sides'], ['corners', 'Corners'], ['centres', 'Middle of sides']];
const E = {mount: [['rebate'], ['float']], lip: [['slope'], ['flat']], make: [['auto'], ['whole'], ['sides']], lay: [['back'], ['edge']], joint: [['keys'], ['pins'], ['glue']], hang: [['none'], ['key']], '#kind': [['motif'], ['svg'], ['vine'], ['line']], '#where': WHERE, '#mode': MODES, '#alt': [['none'], ['every'], ['middle']]};
const SIZES = [[100, 150, '10 × 15 cm'], [130, 180, '13 × 18 cm'], [180, 240, '18 × 24 cm'], [200, 300, '20 × 30 cm'], [210, 297, 'A4'], [240, 300, '24 × 30 cm'], [297, 420, 'A3'], [300, 400, '30 × 40 cm'], [400, 500, '40 × 50 cm'], [500, 700, '50 × 70 cm']];

const sizeNow = () => { const i = SIZES.findIndex(([a, b]) => P.w === a && P.h === b || P.w === b && P.h === a); return i < 0 ? '' : String(i) };

/* ---------- loading and checking designs ---------- */
const lim = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const drawing = s => { const all = polys(s && s.all); return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: []} : null };
function cleanNodes(a) { if (!Array.isArray(a) || a.length < 2) return nodesOf('Classic'); let x = 0;
  const n = a.slice(0, 24).map(q => ({x: x = Math.max(x, lim(q && +q.x, 0, 1, 0)), y: lim(q && +q.y, .05, 1.3, .5), c: CURVES.some(c => c[0] === (q && q.c)) ? q.c : 'line'})); n[0].x = 0; n[n.length - 1].x = 1; return n }
const val = (k, v, d) => typeof v !== typeof d ? d : typeof d === 'number' ? R[k] ? lim(v, R[k][1], R[k][2], d) : Number.isFinite(v) ? v : d : typeof d === 'string' ? E[k] && !E[k].some(o => o[0] === v) ? d : v.slice(0, 60) : v;
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {};
  const colors = Array.isArray(o.colors) && o.colors.length ? o.colors.slice(0, 8).map((q, i) => ({name: String(q && q.name || 'Colour ' + (i + 1)).slice(0, 24), hex: hx(q && q.hex, '#888888'), finish: Finish.clean(q && q.finish, q && q.name)})) : d.colors;
  const p = {colors}, slot = v => Math.round(lim(v, 0, colors.length - 1, 0));
  for (const k in d) if (!['orn', 'colors', 'nodes'].includes(k)) p[k] = val(k, o[k], d[k]);
  p.slot = slot(p.slot); p.nodes = cleanNodes(o.nodes || d.nodes);
  p.orn = (Array.isArray(o.orn) ? o.orn : d.orn).slice(0, 24).map(q => { const r = {...ITEM, id: nid()}; for (const k in ITEM) if (k !== 'svg' && q && k in q) r[k] = val('#' + k, q[k], ITEM[k]); r.slot = slot(r.slot); r.svg = drawing(q && q.svg); if (r.kind === 'svg' && !r.svg) r.kind = 'motif'; return r });
  return p }
const strip = p => JSON.stringify(p, (k, v) => k === 'id' ? undefined : v);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let mine = []; try { mine = (JSON.parse(localStorage.getItem(LP)) || []).filter(m => m && m.name).map(m => ({name: String(m.name).slice(0, 40), nodes: cleanNodes(m.nodes), pw: lim(m.pw, 8, 100, 28), ph: lim(m.ph, 6, 70, 22)})) } catch (e) {}
let hist = [], fut = [], last = strip(P), sel = P.orn[0]?.id || null, pt = 0, G = null, SG = null, X = null, tm = 0, ht = 0, colSel = -1, full = 0, apart = false, art = true;
const cur = () => P.orn.find(q => q.id === sel) || null, node = () => P.nodes[pt] || (pt = 0, P.nodes[0]);
const get = k => k[0] === '#' ? (cur() || {})[k.slice(1)] ?? 0 : k === '@x' ? node().x * P.pw : k === '@y' ? node().y * P.ph : k === '@c' ? node().c : P[k];
// a point stays between its neighbours, and the first and last stay on the edges
function movePt(i, x, y) { const n = P.nodes, q = n[i]; if (x != null && i > 0 && i < n.length - 1) q.x = lim(x / P.pw, n[i - 1].x, n[i + 1].x, q.x); if (y != null) q.y = lim(y / P.ph, .05, 1.3, q.y) }
const set = (k, v) => { if (k[0] === '#') { const q = cur(); if (q) q[k.slice(1)] = v } else if (k === '@x') movePt(pt, v, null); else if (k === '@y') movePt(pt, null, v); else if (k === '@c') node().c = v; else P[k] = v };

/* ---------- panel ---------- */
const hiOf = k => ({w: 800, h: 800, '#size': Math.max(60, get('#size')), '#gap': 100, '#clear': 150, '@x': P.pw, '@y': +(P.ph * 1.3).toFixed(1), '#line': P.pw, pw: 80, ph: 60}[k] || R[k][2]);
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(2), id = 'fr-' + k.replace('#', 'o-').replace('@', 'n-');
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${Math.max(hiOf(k), v)}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const sw = (k, label) => `<div class="seg"><span>${label}</span><div class="sw" style="background:none;padding:4px">${P.colors.map((c, i) => `<button data-slot="${k}" data-i="${i}" style="background:${c.hex};flex:none" aria-pressed="${get(k) === i}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('')}</div></div>`;
const label = (o, v) => (o.find(q => q[0] === v) || ['', ''])[1];
const pathOf = (a, s, y = -1) => a.map(p => 'M' + p.map(q => (q[0] * s).toFixed(2) + ' ' + (q[1] * s * y).toFixed(2)).join('L') + 'z').join('');
const thumb = n => G ? `<svg viewBox="-56 -56 112 112"><path fill-rule="evenodd" d="${THUMB[n] || (THUMB[n] = (() => { const m = G.motif(n), b = m.all.flat(), cx = (Math.min(...b.map(q => q[0])) + Math.max(...b.map(q => q[0]))) / 2, cy = (Math.min(...b.map(q => q[1])) + Math.max(...b.map(q => q[1]))) / 2; return pathOf(m.all.map(p => p.map(([x, y]) => [x - cx, y - cy])), 100) })())}"/></svg>` : '', THUMB = {};
const profSvg = n => { const c = frameCurve(n, 40, 26); return `<svg viewBox="-2 -36 44 38" aria-hidden="true"><path fill="currentColor" d="M0 0L${c.map(q => q[0].toFixed(1) + ' ' + (-q[1]).toFixed(1)).join('L')}L40 0z"/></svg>` };
const same = a => JSON.stringify(a) === JSON.stringify(P.nodes);

function editor() {
  const q = cur(); if (!q) return help('Pick an ornament, or add one.', 1);
  const all = [...FRAME_MOTIFS, ...Object.keys(COIN_SHAPES).filter(n => !['Leaf'].includes(n))]; let h = '';
  if (q.kind === 'motif') h += `<div class="shp">${all.map(n => `<button data-shape="${n}" aria-pressed="${q.shape === n}" aria-label="${n}" title="${n}">${thumb(n)}</button>`).join('')}</div>`;
  if (q.kind === 'svg') h += `<button class="wide full" data-act="svg-replace">Replace SVG file</button>`;
  if (['motif', 'svg'].includes(q.kind)) { h += seg('#where', 'Where', WHERE) + sl('#size') + sl('#at');
    if (q.where === 'run') h += sl('#gap') + help('The spacing is adjusted a little so the row always ends evenly at both corners.') + sl('#clear') + seg('#alt', 'Mirror', [['none', 'None'], ['every', 'Every other'], ['middle', 'From the middle']]);
    h += sl('#rot') + chk('#flip', 'Mirror') + sl('#grow') }
  if (q.kind === 'vine') h += sl('#size', 'Leaf length') + sl('#at') + sl('#gap', 'Between leaves') + sl('#wave') + sl('#line', 'Stem width') + sl('#rot', 'Turn the leaves') + help('A stem that runs right round the frame, with a leaf in every curve.');
  if (q.kind === 'line') h += sl('#at') + sl('#line');
  h += seg('#mode', 'How it is made', MODES) + (q.mode === 'raise' ? sl('#h') + (q.kind === 'line' ? '' : sl('#dome') + help('Steps the edge inwards, so the ornament looks carved instead of cut out.')) : sl('#d')) + (q.mode === 'engrave' ? '' : sw('#slot', 'Colour'));
  return `<div class="ed">${h}</div>` }
const ornList = () => `<ul class="lay">${P.orn.map((q, i) => [q, i]).reverse().map(([q, i]) => `<li class="${q.id === sel ? 'sel' : ''}"><button class="nm ${q.hide ? 'off' : ''}" data-sel="${q.id}"><i style="background:${q.mode === 'engrave' ? 'transparent' : P.colors[q.slot].hex}"></i>${esc(q.name)}<small style="margin-left:auto;color:var(--mut)">${label(MODES, q.mode)}</small></button>${q.id === sel ? `<div class="act"><button data-up="${i + 1}" ${i + 1 < P.orn.length ? '' : 'disabled'} title="Bring forward">↑</button><button data-up="${i}" ${i ? '' : 'disabled'} title="Send back">↓</button><button data-hide="${i}">${q.hide ? 'Show' : 'Hide'}</button><button data-dup="${i}">Copy</button><button data-del="${i}">Delete</button></div>` : ''}</li>`).join('')}</ul><div class="add"><button data-add="motif">+ Motif</button><button data-add="vine">+ Leaf vine</button><button data-add="line">+ Line</button><button data-add="svg">+ SVG file</button></div>` + editor();
function profilePanel() { const n = P.nodes, end = pt === n.length - 1;
  return `<div class="pre">${Object.keys(FRAME_PROFILES).map(k => `<button data-prof="${k}" aria-pressed="${same(nodesOf(k))}">${profSvg(nodesOf(k))}${k}</button>`).join('')}</div>`
    + (mine.length ? `<p class="sub">My profiles</p><div class="mine">${mine.map((m, i) => `<span><button data-mine="${i}">${esc(m.name)}</button><button data-mdel="${i}" aria-label="Delete ${esc(m.name)}">×</button></span>`).join('')}</div>` : '')
    + sl('pw') + sl('ph') + `<div class="ed"><h3>Point ${pt + 1} of ${n.length}</h3><div class="add"><button data-act="pt-prev" ${pt ? '' : 'disabled'}>← Previous</button><button data-act="pt-next" ${end ? 'disabled' : ''}>Next →</button><button data-act="pt-view">Drag them</button></div>`
    + (pt && !end ? sl('@x') : '') + sl('@y') + (end ? '' : seg('@c', 'Curve to the next point', CURVES)) + `<div class="add">${n.length < 24 ? `<button data-act="pt-add">+ Point ${end ? 'before' : 'after'}</button>` : ''}${pt && !end ? '<button data-act="pt-del">Delete point</button>' : ''}</div></div>`
    + help('Points run from the picture to the outer edge. In the Profile view you can drag them, and double-click to add one.')
    + `<div class="two"><input class="txt" id="fr-pname" maxlength="40" placeholder="Name this profile" aria-label="Profile name"><button class="wide" data-act="prof-save">Save profile</button></div>` }
const MAKE = [['auto', 'Fit the bed'], ['whole', 'Whole'], ['sides', 'Four sides']], MAKE_HELP = {auto: 'In one piece when it fits the bed, otherwise as four mitred sides. Sides longer than the bed are cut into equal pieces.', whole: 'Always one piece.', sides: 'Four sides with 45 degree corners. Sides longer than the bed are cut into equal pieces.'};
const secs = [
  ['start', 'Start', () => `<div class="pre">${Object.keys(PRE).map((k, i) => `<button data-pre="${k}"><span id="fr-ic${i}">${ICON[k] || ''}</span>${k}</button>`).join('')}</div>`, () => ''],
  ['picture', 'Picture', () => seg('mount', 'Holds the picture', [['rebate', 'Behind a lip'], ['float', 'Floating canvas']]) + help(P.mount === 'float' ? 'The canvas sits on a ledge at the back with a gap all round, and is fixed to the ledge from behind.' : 'For photographs, prints and canvases. The picture goes in from the back and rests against a lip.', 1)
    + `<label class="pick"><span>Size</span><select id="fr-size"><option value="">Own size</option>${SIZES.map(([a, b, l], i) => `<option value="${i}" ${sizeNow() === String(i) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` + sl('w') + sl('h') + `<button class="wide full" data-act="swap">Turn ${P.w > P.h ? 'upright' : 'on its side'}</button>`
    + (P.mount === 'float' ? sl('gap') + sl('ledgeW') + sl('ledgeT') + chk('screws', 'Screw holes in the ledge') + (P.screws ? sl('screwD') + sl('fixGap') : '') + help('The moulding height counts from the back of the ledge, so make it the canvas depth plus the ledge.') : sl('rabW') + sl('rabD') + help('Everything that goes in the frame together: glass, picture and backing board, or the depth of the canvas stretcher.') + sl('clr') + seg('lip', 'Underside of the lip', [['slope', 'Sloped'], ['flat', 'Flat']]) + help('Sloped prints without supports. The picture then rests on the outer edge of the slope.')
      + chk('clips', 'Turn-clips on the back') + chk('back', 'Loose back panel (for a shadow box)') + (P.back ? sl('backT') + help('A flat plate that sits in the back of the frame behind the glass, the picture or the objects, and is held by the turn-clips. It takes up its thickness of the depth, so add it to the depth for the picture. Turn the clips aside to open the box. Turn-clips are needed to hold it.') : '') + (P.clips ? sl('clipL') + sl('clipW') + sl('clipT') + sl('screwD') + sl('screwL') + sl('fixGap') + help('Printed clips, each held by one screw. Turn them aside to change the picture. They press best when everything in the frame is level with the back, so fill any space with card.') : '')), () => `${+P.w.toFixed(1)} × ${+P.h.toFixed(1)} mm`],
  ['profile', 'Profile', profilePanel, () => `${P.pw} × ${P.ph} mm`],
  ['orn', 'Ornaments', ornList, () => P.orn.length ? `${P.orn.length} ornament${P.orn.length === 1 ? '' : 's'}` : 'None'],
  ['parts', 'Pieces and joints', () => seg('make', 'Print as', MAKE) + help(MAKE_HELP[P.make], 1) + (X && X.whole ? help('This frame prints in one piece, so it has no joints.', 1) : seg('lay', 'Pieces lie on', [['back', 'Their back'], ['edge', 'Their outer edge']]) + help('On the back uses fewer colour changes. On the outer edge gives smoother curves and needs no supports under the lip.') + chk('diag', 'Use the diagonal of the bed') + help('Allows longer pieces, so fewer joints.')
    + seg('joint', 'Join with', [['keys', 'Butterfly keys'], ['pins', 'Pins'], ['glue', 'Glue only']]) + (P.joint === 'keys' ? sl('keyL') + sl('keyW') + sl('keyD') + sl('jclr') + help('Loose keys pressed into the back across each joint. They hold the frame together while glue dries. Smaller when the moulding is narrow.') : P.joint === 'pins' ? sl('pinD') + sl('pinL') + sl('jclr') + help('Loose pins inside each joint. You can also use metal rod or dowels of the same size.') : help('Flat joints. Clamp the frame while the glue dries.')))
    + seg('hang', 'Hanging', [['none', 'None'], ['key', 'Keyholes']]), () => X ? X.whole ? 'One piece' : `${X.pieces.length - X.loose} pieces` : ''],
  ['colours', 'Colours', () => sw('slot', 'Frame') + `<p class="sub">Filaments in this frame</p><ul class="fils">${P.colors.map((c, i) => `<li class="${i === colSel ? 'sel' : ''}"><button data-cs="${i}" aria-expanded="${i === colSel}"><i style="background:${c.hex}"></i><b>${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${i === colSel ? `<div class="slot"><input type="color" data-col="${i}" value="${c.hex}" aria-label="Colour ${i + 1}"><input class="txt" data-cname="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of colour ${i + 1}"><select class="txt fin" data-cfin="${i}" aria-label="Finish of colour ${i + 1}">${Finish.options(c.finish)}</select><button class="wide" data-fil="${i}">From my library</button></div>` : ''}</li>`).join('')}</ul><div class="add">${P.colors.length < 8 ? '<button data-act="cadd">+ Colour</button>' : ''}${P.colors.length > 1 ? '<button data-act="cdel">Remove last</button>' : ''}<button data-act="fsave">Save to my library</button></div>`, () => P.colors.map(c => `<i style="background:${c.hex}"></i>`).join('')],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY') + sl('bedZ') + help('Pieces keep 3 mm away from the edge of the bed.'), () => `${P.bedX} × ${P.bedY} mm`]];
const COLS = {1: [['start', 'picture', 'profile', 'orn', 'parts', 'colours', 'printer']], 2: [['start', 'picture', 'profile'], ['orn', 'parts', 'colours', 'printer']], 3: [['start', 'picture', 'colours'], ['profile', 'printer'], ['orn', 'parts']]};
const opens = Panels.open('frame-maker-open', ['start', 'picture', 'profile', 'orn', 'parts']); opens.watch(root);
const ICON = {};
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('fr-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null, nm = $('fr-pname')?.value || '';
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); $('fr-pname').value = nm; [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('fr-undo').disabled = !hist.length; $('fr-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, slow = () => full > 900 && P.orn.some(q => !q.hide && q.mode === 'raise' && q.dome > 0),
  // a slow frame is first shown without its carved edges, and finished when you pause
  kick = now => { clearTimeout(tm); tm = setTimeout(() => { if (now || !slow()) return rebuild(); rebuild(true); tm = setTimeout(rebuild, 900) }, now ? 0 : Math.max(120, X && X.ms > 300 ? Math.min(600, X.ms * .5) : 0)) }, hard = () => { panel(); profile(); kick(1); commit() };
const load = o => { P = clean(o); sel = P.orn[0]?.id || null; pt = 0; hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[t.dataset.col].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[t.dataset.cname].name = t.value || 'Colour'; later(); return }
  if (!k || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); if (/^@|^p[wh]$|^rab|^ledge|^gap$/.test(k)) profile(); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel();
  if (t.dataset.cfin) { P.colors[t.dataset.cfin].finish = t.value; paint(); commit(); return }
  if (t.id === 'fr-size') { const s = SIZES[t.value]; if (s) { const wide = P.w > P.h; [P.w, P.h] = wide ? [s[1], s[0]] : [s[0], s[1]]; hard() } return }
  if (!k) return;
  if (t.type === 'checkbox') { set(k, t.checked); return hard() }
  const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, lim(v, r[1], r[2], v)); if (t.type === 'range') { if (['pw', 'ph', 'w', 'h'].includes(k)) panel(); return later() }
  // typed numbers: only refresh the fields, because redrawing the panel here would swallow the click that left the field
  root.querySelectorAll(`[data-p="${k}"]`).forEach(x => x.value = +(+get(k)).toFixed(2)); const z = $('fr-size'); if (z) z.value = sizeNow(); sums(); profile(); kick(); later() });
let svgFor = 'add';
const keepMine = () => { try { localStorage.setItem(LP, JSON.stringify(mine)); return true } catch (e) { say('This browser would not keep the profile. Use Save to a file instead.'); return false } };
function addPt(i, x, y) { P.nodes.splice(i, 0, {x, y, c: 'line'}); pt = i }
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, L = P.orn;
  if (d.v) return focusView(d.v);
  if (d.cs) { colSel = +d.cs === colSel ? -1 : +d.cs; return panel() }
  if (d.seg) { set(d.seg, d.val); return hard() }
  if (d.slot) { set(d.slot, +d.i); return hard() }
  if (d.sel) { sel = d.sel; panel(); return draw2d() }
  if (d.prof) { P.nodes = nodesOf(d.prof); pt = 0; return hard() }
  if (d.mine) { const m = mine[d.mine]; P.nodes = cleanNodes(m.nodes); P.pw = m.pw; P.ph = m.ph; pt = 0; say(`Using ${m.name}`); return hard() }
  if (d.mdel) { const m = mine.splice(+d.mdel, 1)[0]; keepMine(); say(`Deleted profile ${m.name}`); return panel() }
  if (d.shape) { const q = cur(); if (FRAME_MOTIFS.includes(q.name) || COIN_SHAPES[q.name]) q.name = d.shape; q.shape = d.shape; return hard() }
  if (d.up) { const i = +d.up; if (i) [L[i - 1], L[i]] = [L[i], L[i - 1]]; return hard() }
  if (d.hide) { L[d.hide].hide = !L[d.hide].hide; return hard() }
  if (d.dup) { const n = it({...L[d.dup]}); L.splice(+d.dup + 1, 0, n); sel = n.id; return hard() }
  if (d.del) { L.splice(+d.del, 1); if (!cur()) sel = L[0]?.id || null; return hard() }
  if (d.add) { if (d.add === 'svg') { svgFor = 'add'; return $('fr-svg').click() } const s = +(P.pw * .5).toFixed(1), slot = P.colors.length > 1 ? (P.slot + 1) % P.colors.length : 0;
    const n = it({slot, ...{motif: {name: 'Laurel leaf', size: s, gap: +(s * 1.3).toFixed(1), clear: Math.round(P.pw * .8)}, vine: {name: 'Leaf vine', kind: 'vine', size: +(P.pw * .42).toFixed(1), gap: +(P.pw * .46).toFixed(1), wave: +(P.pw * .09).toFixed(1), line: 1.4, h: 1}, line: {name: 'Line', kind: 'line', mode: 'flush', line: 2}}[d.add]}); L.push(n); sel = n.id; return hard() }
  if (d.fil) return Filaments.pick(f => { P.colors[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), colors: P.colors.length >= 4 ? P.colors : DEF().colors, bedX: P.bedX, bedY: P.bedY, bedZ: P.bedZ, layer: P.layer});
  switch (d.act) {
    case 'swap': [P.w, P.h] = [P.h, P.w]; return hard();
    case 'pt-prev': pt--; panel(); return profile();
    case 'pt-next': pt++; panel(); return profile();
    case 'pt-view': return focusView('fr-vprof');
    case 'pt-add': { const i = pt === P.nodes.length - 1 ? pt : pt + 1, a = P.nodes[i - 1], c = P.nodes[i]; addPt(i, (a.x + c.x) / 2, (a.y + c.y) / 2); return hard() }
    case 'pt-del': P.nodes.splice(pt, 1); pt--; return hard();
    case 'prof-save': { const name = $('fr-pname').value.trim(); if (!name) return say('Give the profile a name first.'); const m = {name, nodes: P.nodes.map(q => ({...q})), pw: P.pw, ph: P.ph}, i = mine.findIndex(q => q.name === name); i < 0 ? mine.push(m) : mine[i] = m; if (keepMine()) { $('fr-pname').value = ''; say(`Saved profile ${name}`) } return panel() }
    case 'fsave': return void Filaments.addAll(P.colors).then(n => say(n ? `Added ${n} to your library` : 'They are already in your library')).catch(x => say(Filaments.why(x)));
    case 'cadd': colSel = P.colors.length; P.colors.push({name: 'Colour ' + (P.colors.length + 1), hex: '#3c6fd1', finish: 'basic'}); return hard();
    case 'cdel': { P.colors.pop(); const f = v => Math.min(v, P.colors.length - 1); P.slot = f(P.slot); L.forEach(q => q.slot = f(q.slot)); return hard() }
    case 'svg-replace': svgFor = 'replace'; return $('fr-svg').click();
    case 'file-save': return save(base() + '.json', strip(P));
    case 'file-open': return $('fr-file').click();
  } });
$('fr-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!G) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? G.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text into outlines and try again.');
  const nm = f.name.replace(/\.svg$/i, '').slice(0, 40) || 'Drawing', svg = drawing(s);
  if (svgFor === 'replace' && cur()) Object.assign(cur(), {svg, name: nm}); else { const z = +(P.pw * .6).toFixed(1), n = it({kind: 'svg', svg, name: nm, size: z, gap: +(z * 1.3).toFixed(1), clear: Math.round(P.pw * .8), slot: P.colors.length > 1 ? (P.slot + 1) % P.colors.length : 0}); P.orn.push(n); sel = n.id }
  say(`Added ${nm}`); hard() };
ArtLib.target('frames', 'Frames', 'Adds it as an ornament on the frame', (s, n) => { svgFor = 'add'; ArtLib.feed($('fr-svg'), s, n) });
const goto = s => { last = s; const i = P.orn.findIndex(q => q.id === sel); P = clean(JSON.parse(s)); sel = (P.orn[i] || P.orn[0])?.id || null; pt = Math.min(pt, P.nodes.length - 1); try { localStorage.setItem(LS, last) } catch (e) {} panel(); profile(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('fr-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 5, 20000); cam.up.set(0, 0, 1);
scene.add(cam, new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.1));
{ const a = new THREE.DirectionalLight(0xffffff, 2.6); a.position.set(-1, 1.1, .5); cam.add(a); const b = new THREE.DirectionalLight(0xffe2c8, .8); b.position.set(1, -.3, .6); cam.add(b) }
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
const pic = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({color: 0xdfe2e6, roughness: .9})); all.add(pic);
let yaw = .3, pit = 1.0, zoom = 1, raf = 0, an = 0, junk = [], mats = [], parts3 = [], clips3 = null;
function scene3() {
  parts3.forEach(g => all.remove(g)); parts3 = []; junk.forEach(j => j.dispose()); junk = []; mats = [];
  for (const p of X.pieces) { if (p.loose) continue; const grp = new THREE.Group(); grp.userData = p.off;
    for (const b of p.bodies) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.tris, 3)); g.computeVertexNormals(); const l = new THREE.EdgesGeometry(g, 32);
      const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .1, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}), k = new THREE.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .18});
      mats.push([b.slot, m]); junk.push(g, l, m, k); grp.add(new THREE.Mesh(g, m), new THREE.LineSegments(l, k)) }
    parts3.push(grp); all.add(grp) }
  clips3 = new THREE.Group(); parts3.push(clips3); clips3.userData = [0, 0]; all.add(clips3);
  for (const t of X.clips) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(t, 3)); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .1, flatShading: true}); mats.push([P.slot, m]); junk.push(g, m); clips3.add(new THREE.Mesh(g, m)) }
  place3(); tint() }
function place3() { parts3.forEach(g => g.position.set(apart ? g.userData[0] : 0, apart ? g.userData[1] : 0, 0)); clips3.visible = !apart; all.position.z = -X.hi / 2;
  const t = X.M.float ? Math.max(1, P.ph - P.ledgeT - 1) : Math.max(.6, X.M.rd - .2); pic.visible = art; pic.scale.set(P.w, P.h, t); pic.position.z = X.M.float ? P.ledgeT + t / 2 : t / 2 }
const tint = () => mats.forEach(([s, m]) => { const c = P.colors[s] || P.colors[0]; m.color.set(c.hex); Finish.apply(m, c.finish, [.5, .1, 0]) });
function render() { raf = 0; if (!ren || !X) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(X.W, X.H) / 2 * (apart && !X.whole ? 1.16 : 1), f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
function turnTo(b) { cancelAnimationFrame(an); const p0 = pit, p1 = (b ? -1 : 1) * Math.max(.6, Math.abs(pit)), t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const go = t => { const k = still ? 1 : Math.min(1, (t - t0) / 700), e = k * k * (3 - 2 * k); pit = p0 + (p1 - p0) * e; ask(); if (k < 1) an = requestAnimationFrame(go) }; an = requestAnimationFrame(go) }
$('fr-flip').onclick = () => turnTo(pit > 0);
$('fr-apart').onclick = () => { apart = !apart; $('fr-apart').textContent = apart ? 'Put together' : 'Take apart'; if (X) { place3(); ask() } };
$('fr-art').onchange = e => { art = e.target.checked; if (X) { place3(); ask() } };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('button,.shine') || !host.classList.contains('on')) return; cancelAnimationFrame(an); pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.1, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.1, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }

/* ---------- 2D ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), col = i => (P.colors[i] || P.colors[0]).hex, shade = (h, k) => `rgb(${rgb(h).map(v => Math.round(Math.min(255, v * k)))})`;
// the moulding as mitred bands, lit from the top left
function faceSvg(D, w, h, mini, big) {
  const pad = mini ? 2 : big ? 44 : 28, s = Math.min((w - 2 * pad) / D.W, (h - 2 * pad) / D.H), A = D.A, B = D.B, f = (x, y) => (x * s).toFixed(2) + ' ' + (-y * s).toFixed(2); let o = `<path fill="var(--art)" d="M${f(-A, -B)}L${f(A, -B)}L${f(A, B)}L${f(-A, B)}z"/>`;
  for (let i = 1; i < D.curve.length; i++) { const [a, y0] = D.curve[i - 1], [b, y1] = D.curve[i], n = Math.atan2(y1 - y0, Math.max(1e-6, b - a)), c = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; if (b - a < .02) continue;
    [0, 1, 2, 3].forEach(k => { const p = c[(k + 1) % 4], q = c[k], e = [[q[0] * (A + a), q[1] * (B + a)], [p[0] * (A + a), p[1] * (B + a)], [p[0] * (A + b), p[1] * (B + b)], [q[0] * (A + b), q[1] * (B + b)]], lit = 1 - Math.sin(n) * [.55, -.35, -.55, .35][k]; const F = shade(col(P.slot), .92 * lit + .05); o += `<path fill="${F}" stroke="${F}" stroke-width=".4" d="M${e.map(v => f(...v)).join('L')}z"/>` }) }
  for (const v of D.vis) o += `<path fill="${v.mode === 'engrave' ? shade(col(P.slot), .6) : col(v.slot)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width="${mini ? 0 : big ? .7 : .15}" d="${pathOf(v.polys, s)}"/>`;
  if (!mini) { for (const [a, b] of D.cuts) o += `<path stroke="#fff" stroke-width="1.4" stroke-dasharray="5 3" d="M${f(...a)}L${f(...b)}"/>`; const y = D.H / 2 * s + (big ? 18 : 9), x = D.W / 2 * s; o += `<path stroke="var(--dim)" d="M${-x} ${y}H${x}M${-x} ${y - 4}v8M${x} ${y - 4}v8"/><text y="${y + 14}" text-anchor="middle">${+D.W.toFixed(1)} × ${+D.H.toFixed(1)} mm outside</text>` }
  return o }
function face(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = faceSvg(X, w, h, false, el.parentNode.classList.contains('on')) }

/* the profile, drawn as a slice through the moulding, with points to drag */
function profile() { const el = $('fr-gprof'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const big = el.parentNode.classList.contains('on'), fl = P.mount === 'float', x0 = -(fl ? P.ledgeW : 8), top = Math.max(P.ph * 1.15, ...frameCurve(P.nodes, P.pw, P.ph).map(q => q[1]));
  const pad = big ? 56 : 16, s = Math.min((w - 2 * pad) / (P.pw - x0), (h - 2 * pad - (big ? 0 : 10)) / top), ox = (w - (P.pw - x0) * s) / 2 - x0 * s, oy = (h + top * s) / 2 + (big ? 0 : 6), f = (x, y) => (ox + x * s).toFixed(1) + ' ' + (oy - y * s).toFixed(1), path = p => 'M' + p.map(q => f(...q)).join('L') + 'z'; el._m = {ox, oy, s}; let o = '';
  if (big) { for (let g = 0; g <= P.pw + .01; g += 5) o += `<path stroke="var(--grid)" d="M${f(g, 0)}L${f(g, top)}"/>`; for (let g = 0; g <= top; g += 5) o += `<path stroke="var(--grid)" d="M${f(0, g)}L${f(P.pw, g)}"/>` }
  o += fl ? `<path fill="var(--art)" opacity=".8" d="${path([[x0 - 4, P.ledgeT], [-P.gap, P.ledgeT], [-P.gap, P.ph - 1], [x0 - 4, P.ph - 1]])}"/>` : `<path fill="var(--art)" opacity=".8" d="${path([[x0, .2], [P.rabW - P.clr, .2], [P.rabW - P.clr, P.rabD], [x0, P.rabD]])}"/>`;
  if (X) o += `<path fill="${col(P.slot)}" stroke="var(--vt)" stroke-width="1" d="${path(X.sec)}"/>`;
  if (X && X.fix) { const q = X.fix; o += `<path fill="var(--edge)" d="${path([[q.x - q.r, 0], [q.x + q.r, 0], [q.x + q.r, q.d], [q.x - q.r, q.d]])}"/>` }
  const c = frameCurve(P.nodes, P.pw, P.ph); o += `<path fill="none" stroke="#ffb454" stroke-width="2" d="M${c.map(q => f(...q)).join('L')}"/>`;
  if (big) { o += P.nodes.map((n, i) => `<circle cx="${ox + n.x * P.pw * s}" cy="${oy - n.y * P.ph * s}" r="${i === pt ? 10 : 8}" fill="${i === pt ? '#ffb454' : '#fff'}" stroke="var(--edge)" stroke-width="2" data-n="${i}" style="cursor:move"/>`).join('');
    o += `<text x="${w / 2}" y="24" text-anchor="middle">Drag the points. Double-click to add one.</text><text x="${ox - 8}" y="${oy + 22}" text-anchor="end">Picture</text><text x="${ox + P.pw * s}" y="${oy + 22}" text-anchor="end">Outer edge</text><text x="${ox + P.pw * s / 2}" y="${oy + 40}" text-anchor="middle">${P.pw} mm wide, ${P.ph} mm high. Squares are 5 mm.</text>` }
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = o }
{ const el = $('fr-gprof'); let g = false; const pos = e => { const r = el.getBoundingClientRect(), m = el._m; return [(e.clientX - r.left - m.ox) / m.s, (m.oy - e.clientY + r.top) / m.s] };
  const on = () => el.parentNode.classList.contains('on');
  el.addEventListener('pointerdown', e => { const n = e.target.dataset.n; if (!on() || n == null) return; pt = +n; g = true; el.setPointerCapture(e.pointerId); panel(); profile() });
  el.addEventListener('pointermove', e => { if (!g) return; const [x, y] = pos(e), r = v => Math.round(v * 2) / 2; movePt(pt, r(x), r(y)); profile(); kick() });
  const end = () => { if (g) { g = false; panel(); commit() } }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('dblclick', e => { if (!on() || e.target.dataset.n != null || P.nodes.length >= 24) return; const [x, y] = pos(e), u = x / P.pw; if (u <= 0 || u >= 1) return; const i = P.nodes.findIndex(n => n.x > u); addPt(i, u, lim(y / P.ph, .05, 1.3, .5)); hard() }) }
function plates(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const n = X.plates, g = 10; let best = [0, 1];
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min((w - g * (c + 1)) / (c * P.bedX), (h - 28 - (g + 16) * r) / (r * P.bedY)); if (s > best[0]) best = [s, c] }
  const [s, c] = best, ox = (w - c * P.bedX * s - (c - 1) * g) / 2; let o = '';
  for (let i = 0; i < n; i++) { const bx = ox + (i % c) * (P.bedX * s + g) + P.bedX * s / 2, by = 28 + Math.floor(i / c) * (P.bedY * s + g + 16) + P.bedY * s / 2;
    o += `<rect x="${bx - P.bedX * s / 2}" y="${by - P.bedY * s / 2}" width="${P.bedX * s}" height="${P.bedY * s}" rx="4" fill="var(--plate)"/><text x="${bx - P.bedX * s / 2}" y="${by + P.bedY * s / 2 + 14}">Plate ${i + 1}</text><g transform="translate(${bx} ${by})">`;
    for (const p of X.pieces) if (p.plate === i) { if (!p.flat) { const v = []; for (const b of p.print) for (let j = 0; j < b.tris.length; j += 9) { const t = b.tris, a = (t[j + 3] - t[j]) * (t[j + 7] - t[j + 1]) - (t[j + 4] - t[j + 1]) * (t[j + 6] - t[j]); if (a < .02) continue; v.push([b.slot, `M${t[j].toFixed(1)} ${(-t[j + 1]).toFixed(1)}L${t[j + 3].toFixed(1)} ${(-t[j + 4]).toFixed(1)}L${t[j + 6].toFixed(1)} ${(-t[j + 7]).toFixed(1)}z`]) } p.flat = [...new Set(v.map(q => q[0]))].map(k => [k, v.filter(q => q[0] === k).map(q => q[1]).join('')]) }
      o += `<g transform="scale(${s})"><title>${p.name}</title>${p.flat.map(([k, d]) => `<path fill="${col(k)}" stroke="${col(k)}" stroke-width=".3" d="${d}"/>`).join('')}</g>` }
    o += '</g>' }
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (root.hidden) return; profile(); if (!X) return; face($('fr-gface')); plates($('fr-gplate')) }
const paint = () => { tint(); draw2d(); ask() }; new ResizeObserver(() => { draw2d(); render() }).observe(host.parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { if (!X && G) { panel(); rebuild(); presetIcons() } draw2d(); ask() } });

/* ---------- build ---------- */
function rebuild(draft) { if (!G) return; draft = draft === true; const t0 = performance.now(), w0 = X && X.whole;
  try { X = G.build(draft ? {...P, orn: P.orn.map(q => ({...q, dome: 0}))} : P) } catch (e) { console.error(e); $('fr-st').textContent = /too small/.test(e.message) ? e.message : 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0; if (!draft) full = X.ms; scene3(); draw2d(); render(); if (X.whole !== w0) panel();
  const n = X.pieces.length - X.loose; $('fr-st').textContent = `${[X.whole ? 'One piece' : `${n} pieces`, ...Object.entries(X.count).map(([k, v]) => `${v} ${k.toLowerCase()}${v > 1 ? 's' : ''}`)].join(' + ')} on ${X.plates} plate${X.plates > 1 ? 's' : ''}, about ${(X.vol * .00124).toFixed(0)} g if solid`; Shell.tell('frames');
  sums(); const l = $('fr-notes'); l.textContent = ''; X.notes.forEach(t => { const q = document.createElement('li'); q.textContent = t; l.append(q) });
  const s = $('fr-which'), o = s.value; s.innerHTML = (X.plates > 1 ? '<option value="-1">All plates</option>' : '') + [...Array(X.plates)].map((_, i) => `<option value="${i}">Plate ${i + 1}</option>`).join(''); if ([...s.options].some(q => q.value === o)) s.value = o }
let icons = false;
function presetIcons() { if (icons) return; icons = true; const keys = Object.keys(PRE); let i = 0;
  const next = () => { if (i >= keys.length) return; const p = P; try { P = clean({...DEF(), ...PRE[keys[i]]()}); ICON[keys[i]] = `<svg viewBox="-46 -46 92 92" aria-hidden="true">${faceSvg(G.sketch(P), 92, 92, true)}</svg>`; const e = $('fr-ic' + i); if (e) e.innerHTML = ICON[keys[i]] } catch (e) { console.error(e) } P = p; i++; setTimeout(next, 20) }; next() }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('fr-mf3').hidden = false;
const say = t => $('fr-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `frame-${Math.round(P.w)}x${Math.round(P.h)}mm`;
// every piece on a plate, one entry per colour
const onPlate = i => X.pieces.filter(p => p.plate === i).flatMap(p => p.print.map(b => ({slot: b.slot, name: `${p.name} ${ascii(P.colors[b.slot].name)}`, rgb: rgb(P.colors[b.slot].hex).map(v => v / 255), tris: b.tris})));
function out(ext) { clearTimeout(tm); rebuild(); if (!X) return; const i = +$('fr-which').value, ps = i < 0 ? [...Array(X.plates).keys()] : [i], files = [];
  for (const j of ps) { const L = onPlate(j), b = base() + (X.plates > 1 ? `-plate${j + 1}` : ''), slots = [...new Set(L.map(c => c.slot))].sort((a, c) => (a !== P.slot) - (c !== P.slot) || a - c);
    if (ext === 'stl') slots.forEach((s, k) => files.push({name: `${b}${slots.length > 1 ? `-${String(k + 1).padStart(2, '0')}-${ascii(P.colors[s].name)}` : ''}.stl`, data: SG.stl(L.filter(c => c.slot === s))}));
    else if (ext === 'step') files.push({name: b + '.step', data: SG.step(L, 'Frame plate ' + (j + 1), .06, .9999999, 2e-4)});
    else files.push({name: b + '.3mf', data: SG.mf3(L, [P.bedX, P.bedY])}) }
  if (files.length === 1) save(files[0].name, files[0].data); else save(`${base()}-${ext}.zip`, SG.zip(files)) }
$('fr-stl').onclick = () => out('stl'); $('fr-step').onclick = () => out('step'); $('fr-mf3').onclick = () => out('3mf');
$('fr-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || !Array.isArray(o.nodes)) throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a frame design.') } };

panel();
// built the first time the tab is opened, so the other tools start as fast as before
Shell.add('frames', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('fr-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { Object.assign(P, o); panel(); commit(); if (X) kick(1) }, home() { cancelAnimationFrame(an); yaw = .3; pit = 1; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); G = FrameGeom(THREE, w, CoinGeom(THREE, w, SG.getTris), SG.getTris); if (!root.hidden) { panel(); rebuild(); presetIcons() } })
  .catch(e => { console.error(e); $('fr-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__frame = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); sel = P.orn[0]?.id || null; hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), stl: i => [...SG.stl(onPlate(i))],
  get X() { return X }, get P() { return P }, get mine() { return mine }, view: focusView};
}
