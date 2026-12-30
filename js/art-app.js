/* Art maker: controls, views and export. Wall, corner, hanging and standing art share one design. */
{
const $ = id => document.getElementById(id), root = $('tool-art'), LS = 'art-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let uid = 1; const nid = () => 'a' + (uid++) + Math.random().toString(36).slice(2, 6);

/* ---------- the design ---------- */
const ITEM = ART_ITEM, it = o => ({...ITEM, ...o, id: nid()});
const DEF = () => { const d = ART_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; d.art = [it({name: 'Sun'})]; return d };
const PRE = {
  'Sun on a wall': () => ({}),
  'Wall stencil': () => ({style: 'stencil', plate: 'fit', margin: 10, soft: 8, art: [it({name: 'Home', kind: 'text', text: 'HOME', font: 'Cinzel', size: 46}), it({name: 'Heart', shape: 'Heart', size: 22, y: -44})],
    edges: [{...ART_EDGE(), side: 'top', place: 'inside', w: 8, d: 0, screws: 2, sd: 4}]}),
  'Corner leaf': () => ({mode: 'corner', fold: {...ART_DEFAULTS().fold, kind: 'one', a: 90, n: 3, R: 6}, art: [it({name: 'Leaf', shape: 'Leaf', size: 110, rot: -35}), it({name: 'Leaf', shape: 'Leaf', size: 70, x: 35, y: -25, rot: 35})]}),
  'Round a beam': () => ({mode: 'corner', fold: {...ART_DEFAULTS().fold, kind: 'two', span: 80, a: 90, n: 3, R: 5}, art: [it({name: 'Crown', shape: 'Crown', size: 150, y: 0}), it({name: 'Star', shape: 'Star', size: 22, x: -70, y: 10}), it({name: 'Star', shape: 'Star', size: 22, x: 70, y: 10})]}),
  'Hanging sign': () => ({mode: 'hanging', art: [it({name: 'Welcome', kind: 'text', text: 'WELCOME', font: 'Pirata', size: 38}), it({name: 'Moon', shape: 'Moon', size: 34, y: -40})]}),
  'Standing moon': () => ({mode: 'standing', stand: {...ART_DEFAULTS().stand, type: 'leg'}, art: [it({name: 'Moon', shape: 'Moon', size: 120}), it({name: 'Star', shape: 'Star', size: 30, x: 36, y: 30, slot: 3})]}),
  'Folding foot': () => ({mode: 'standing', stand: {...ART_DEFAULTS().stand, type: 'L', foot: 36}, fold: {...ART_DEFAULTS().fold, a: 90, n: 3, R: 3}, art: [it({name: 'Heart', shape: 'Heart', size: 100})]})};

/* [label, min, max, step, unit]; "#" keys belong to the selected layer */
const R = {t: ['Thickness', 1.2, 12, .2, 'mm'], scale: ['Scale of the art', .1, 6, .01, '×'], margin: ['Border round the art', 2, 60, .5, 'mm'], pw: ['Width', 30, 400, .5, 'mm'], ph: ['Height', 30, 400, .5, 'mm'], soft: ['Round the corners', 0, 60, .5, 'mm'],
  bw: ['Bridge width', .8, 8, .1, 'mm'], bridgeT: ['Bridge thickness (0 = same as the art)', 0, 12, .2, 'mm'], bridgesPer: ['Bridges per piece', 1, 3, 1, ''], bridgeMax: ['Longest bridge', 2, 120, 1, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm'],
  'edges.len': ['Length (0 = all the way)', 0, 400, 1, 'mm'], 'edges.off': ['Slide along', -200, 200, .5, 'mm'], 'edges.w': ['Rail width', 3, 60, .5, 'mm'], 'edges.d': ['Depth behind the art', 0, 40, .2, 'mm'], 'edges.screws': ['Screw holes', 0, 12, 1, ''], 'edges.sd': ['Hole size', 2, 9, .5, 'mm'],
  'hang.n': ['Holes', 1, 3, 1, ''], 'hang.span': ['Distance between holes', 10, 400, 1, 'mm'], 'hang.holeD': ['Hole size', 2, 14, .5, 'mm'], 'hang.wall': ['Ring round the hole', 1.5, 12, .5, 'mm'], 'hang.offx': ['Left – right', -150, 150, .5, 'mm'], 'hang.lift': ['Up – down', -40, 40, .5, 'mm'],
  'fold.pos': ['Position', -200, 200, .5, 'mm'], 'fold.span': ['Distance between folds', 10, 400, 1, 'mm'], 'fold.a': ['Bend angle', 5, 170, 1, '°'], 'fold.n': ['Grooves in each fold', 1, 8, 1, ''], 'fold.R': ['Soft corner, bend radius', 0, 40, .5, 'mm'], 'fold.hinge': ['Hinge thickness', .2, 1.2, .2, 'mm'],
  'stand.foot': ['Foot depth', 10, 120, 1, 'mm'], 'stand.pivot': ['Mount height', .2, .9, .01, 'of the art'], 'stand.offx': ['Mount: left – right', -150, 150, .5, 'mm'], 'stand.legW': ['Leg width', 6, 30, .5, 'mm'], 'stand.legT': ['Leg thickness', 3, 12, .2, 'mm'],
  'stand.psi': ['Leg angle from the back', 10, 70, 1, '°'], 'stand.lean': ['Art leans back', 0, 30, 1, '°'], 'stand.pinD': ['Pin size', 2, 8, .5, 'mm'], 'stand.clr': ['Clearance', 0, .6, .05, 'mm'],
  '#size': ['Size, longest side', 1, 400, .5, 'mm'], '#x': ['Left – right', -300, 300, .5, 'mm'], '#y': ['Down – up', -300, 300, .5, 'mm'], '#rot': ['Rotate', -180, 180, 1, '°'], '#grow': ['Fatten or slim', -5, 5, .05, 'mm'], '#rep': ['Repeat around', 1, 48, 1, ''],
  '#repR': ['Distance from centre', 0, 300, .5, 'mm'], '#h': ['Height', .2, 10, .2, 'mm'], '#arcR': ['Curve radius', 5, 300, .5, 'mm'], '#space': ['Letter spacing', -2, 10, .1, 'mm']};
const MODES = [['wall', 'Wall'], ['corner', 'Corner'], ['hanging', 'Hanging'], ['standing', 'Standing']];
const MODE_HELP = {wall: 'Flat art that goes on a wall, a ceiling or along an edge. Add rails to give it an anchor to glue or screw.',
  corner: 'Art that wraps round a corner, an edge or a beam. Grooves on the back let the print bend, one groove for a sharp edge or several for a soft one.',
  hanging: 'Art that hangs from holes, with a ring of plastic round each hole so it will not tear.',
  standing: 'Art that stands up on a table: on a leg like a picture frame, or with a foot or wings folded back.'};
const E = {mode: MODES, style: [['cutout'], ['stencil']], connect: [['auto'], ['off']], plate: [['fit'], ['round'], ['square'], ['diamond'], ['hex'], ['oct']], 'edges.side': [['bottom'], ['top'], ['left'], ['right']], 'edges.place': [['inside'], ['outside']], 'edges.prof': [['square'], ['chamfer'], ['round']],
  'hang.where': [['above'], ['on']], 'fold.kind': [['none'], ['one'], ['two']], 'fold.axis': [['x'], ['y']], 'fold.dir': [['back'], ['front']], 'stand.type': [['leg'], ['L'], ['U'], ['none']], 'env.mood': [['calm'], ['balanced'], ['bold']],
  '#kind': [['shape'], ['svg'], ['text']], '#mode': [['solid'], ['raise'], ['hole']], '#font': [['Grotesk'], ['Cinzel'], ['Pirata']], '#arc': [['none'], ['top'], ['bottom']]};

/* ---------- loading and checking designs ---------- */
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const drawing = s => { if (!s || !Array.isArray(s.layers)) return null; const all = polys(s.all);
  return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: s.layers.slice(0, 24).map(l => ({color: hx(l && l.color, '#000000'), polys: polys(l && l.polys)}))} : null };
const rk = k => k.replace(/\.\d+/g, '');
const val = (k, v, d, n) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[rk(k)]; if (!Number.isFinite(v)) return d; v = r ? Math.min(r[2], Math.max(r[1], v)) : v; return /slot/i.test(k) ? Math.min(n - 1, Math.max(0, Math.round(v))) : v }
  if (typeof d === 'string') { const o = E[rk(k)]; if (o && !o.some(q => q[0] === v)) return d; return v.slice(0, 80) }
  return v };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {};
  const colors = Array.isArray(o.colors) && o.colors.length ? o.colors.slice(0, 8).map((q, i) => ({name: String(q && q.name || 'Colour ' + (i + 1)).slice(0, 24), hex: hx(q && q.hex, '#888888'), finish: Finish.clean(q && q.finish, q && q.name)})) : d.colors;
  const n = colors.length, p = {colors};
  for (const k in d) { if (['colors', 'art', 'edges'].includes(k)) continue;
    if (d[k] && typeof d[k] === 'object') { p[k] = {}; for (const s in d[k]) p[k][s] = k === 'env' && ['on', 'fore', 'back'].includes(s) ? hx(o[k] && o[k][s], d[k][s]) : val(k + '.' + s, o[k] && o[k][s], d[k][s], n) }
    else p[k] = val(k, o[k], d[k], n) }
  const item = q => { const r = {...ITEM, id: nid()}; for (const k in ITEM) if (!['svg', 'id'].includes(k) && q && k in q) r[k] = val('#' + k, q[k], ITEM[k], n);
    r.slot = Math.min(n - 1, Math.max(0, Math.round(r.slot))); r.svg = drawing(q && q.svg); if (r.kind === 'svg' && !r.svg) r.kind = 'shape'; if (r.kind === 'shape' && !COIN_SHAPES[r.shape]) r.shape = 'Star'; return r };
  p.art = (Array.isArray(o.art) ? o.art : d.art).slice(0, 40).map(item);
  const edge = q => { const e = ART_EDGE(), r = {}; for (const k in e) r[k] = val('edges.' + k, q && q[k], e[k], n); return r };
  p.edges = (Array.isArray(o.edges) ? o.edges : []).slice(0, 6).map(edge);
  return p }
const strip = p => JSON.stringify(p, (k, v) => k === 'id' ? undefined : v);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), sel = P.art[0]?.id || null, G = null, SG = null, X = null, tm = 0, ht = 0, edTab = 'design', colSel = -1, foldAmt = 1, room = false, pickN = 0;
const cur = () => P.art.find(q => q.id === sel) || null;
const path = k => k[0] === '#' ? [cur(), k.slice(1)] : (a => { let o = P; for (const s of a.slice(0, -1)) o = o && o[s]; return [o, a[a.length - 1]] })(k.split('.'));
const get = k => { const [o, n] = path(k); return o ? o[n] : 0 }, set = (k, v) => { const [o, n] = path(k); if (o) o[n] = v };

/* ---------- panel ---------- */
const hiOf = (k, b) => ({'#size': Math.max(X ? Math.max(X.W0, X.H0) : 100, get('#size') || 0, 100), '#x': (X ? X.W0 : 100), '#y': (X ? X.H0 : 100), '#repR': 150, '#arcR': 150, 'fold.pos': (X ? X.W0 : 100) / 2, 'stand.offx': (X ? X.W0 : 100) / 2, 'hang.offx': (X ? X.W0 : 100) / 2, 'edges.off': (X ? Math.max(X.W0, X.H0) : 100) / 2, 'edges.len': Math.max(X ? Math.max(X.W0, X.H0) : 100, 50)}[rk(k)] || b);
const sl = (k, label) => { const [l, a, b, s, u] = R[rk(k)], v = +(+get(k)).toFixed(3), id = 'a-' + k.replace(/[#.]/g, '-'), hi = hiOf(k, b), lo = a < 0 ? -hi : a;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${lo}" max="${hi}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="a-p${k.replace(/\W/g, '_')}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const sw = (k, label) => `<div class="seg"><span>${label}</span><div class="sw" style="background:none;padding:4px">${P.colors.map((c, i) => `<button data-slot="${k}" data-i="${i}" style="background:${c.hex};flex:none" aria-pressed="${get(k) === i}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('')}</div></div>`;
const pathOf = (a, s, y = -1) => a.map(p => 'M' + p.map(q => (q[0] * s).toFixed(2) + ' ' + (q[1] * s * y).toFixed(2)).join('L') + 'z').join('');
const thumbs = c => `<div class="shp">${Object.keys(COIN_SHAPES).map(n => `<button data-shape="${n}" aria-pressed="${c === n}" aria-label="${n}" title="${n}">${G ? `<svg viewBox="-52 -52 104 104"><path fill-rule="evenodd" d="${pathOf(G.builtin(n).all, 100)}"/></svg>` : ''}</button>`).join('')}</div>`;
const label = (o, v) => (o.find(q => q[0] === v) || ['', ''])[1];
const LMODES = [['solid', 'Solid'], ['raise', 'Raised'], ['hole', 'Cut out']];
const LHELP = {solid: 'Part of the art, as thick as the plate.', raise: 'Stands out from the front of the art. The print needs the back down.', hole: 'Cuts a hole right through the art, for example an eye or a window.'};

function editor() {
  const q = cur(); if (!q) return help('Pick a layer, or add one. You can also drag layers in the Front view.', 1);
  const k = q.kind; let h = '';
  if (k === 'shape') h += thumbs(q.shape);
  if (k === 'svg') { h += `<button class="wide full" data-act="svg-replace">Replace SVG file</button>`;
    if (q.svg && q.svg.layers.length > 1) h += `<label class="pick"><span>Colours of the drawing</span><select id="a-only"><option value="-1">All of it</option>${q.svg.layers.map((l, i) => `<option value="${i}" ${q.only === i ? 'selected' : ''}>Only colour ${i + 1} (${l.color})</option>`).join('')}</select></label><button class="wide full" data-act="split">One layer for each colour</button>`; }
  if (k === 'text') h += `<label class="pick"><span>Text</span><input class="txt" id="a-text" data-p="#text" maxlength="60" value="${esc(q.text)}"></label>` + pick('#font', 'Font', [['Grotesk', 'Familjen Grotesk'], ['Cinzel', 'Cinzel'], ['Pirata', 'Pirata One']])
    + seg('#arc', 'Curve', [['none', 'Straight'], ['top', 'Over the top'], ['bottom', 'Under the bottom']]) + (q.arc === 'none' ? '' : sl('#arcR')) + sl('#space');
  const D = h + sl('#size', k === 'text' ? 'Letter height' : '') + sl('#grow'), Pl = sl('#x') + sl('#y') + sl('#rot') + chk('#flip', 'Mirror') + sl('#rep') + (q.rep > 1 ? sl('#repR') : '');
  let C = seg('#mode', 'How it is made', LMODES) + help(LHELP[q.mode]);
  if (P.style === 'cutout' && q.mode !== 'hole') C += sw('#slot', 'Colour'); if (q.mode === 'raise') C += sl('#h');
  C += chk('#float', 'Allowed to float') + help('Tick this for details that are meant to be separate, such as a dot or a separate figure. They will not get a bridge.');
  const G3 = {design: D, place: Pl, depth: C}, T = [['design', 'Design'], ['place', 'Place'], ['depth', 'How it is made']];
  if (Panels.n > 2) return `<div class="ed">${T.map(([t, l]) => `<h3>${l}</h3>${G3[t]}`).join('')}</div>`;
  return `<div class="ed"><div class="seg"><div>${T.map(([t, l]) => `<button data-ed="${t}" aria-pressed="${edTab === t}">${l}</button>`).join('')}</div></div>${G3[edTab]}</div>` }
const layers = () => { const L = P.art, adds = [['shape', 'Shape'], ['svg', 'SVG file'], ['text', 'Text']];
  return `<ul class="lay">${L.map((q, i) => [q, i]).reverse().map(([q, i]) => `<li class="${q.id === sel ? 'sel' : ''}"><button class="nm ${q.hide ? 'off' : ''}" data-sel="${q.id}"><i style="background:${q.mode === 'hole' || P.style === 'stencil' ? 'transparent' : P.colors[q.slot].hex}"></i>${esc(q.name)}<small style="margin-left:auto;color:var(--mut)">${label(LMODES, q.mode)}</small></button>${q.id === sel ? `<div class="act"><button data-up="${i + 1}" ${i + 1 < L.length ? '' : 'disabled'} title="Bring forward">↑</button><button data-up="${i}" ${i ? '' : 'disabled'} title="Send back">↓</button><button data-hide="${i}">${q.hide ? 'Show' : 'Hide'}</button><button data-dup="${i}">Copy</button><button data-del="${i}">Delete</button></div>` : ''}</li>`).join('')}</ul>`
  + (L.length > 1 ? help('The first layer in the list is on top. Later colours cover earlier ones.') : '') + `<div class="add">${adds.map(([k, l]) => `<button data-add="${k}">+ ${l}</button>`).join('')}</div>` + editor() };
const edgeCard = (e, i) => `<div class="ed"><h3>Anchor ${i + 1}</h3>${seg(`edges.${i}.side`, 'Edge', [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right']])}${seg(`edges.${i}.place`, 'Rail sits', [['inside', 'Inside the art'], ['outside', 'Outside the art']])}${sl(`edges.${i}.w`)}${sl(`edges.${i}.len`)}${sl(`edges.${i}.off`)}${sl(`edges.${i}.d`)}${e.d > 0 ? seg(`edges.${i}.prof`, 'Profile', [['square', 'Square'], ['chamfer', 'Chamfered'], ['round', 'Round']]) : ''}${sl(`edges.${i}.screws`)}${e.screws > 0 ? sl(`edges.${i}.sd`) : ''}<div class="add"><button data-edel="${i}">Remove this anchor</button></div></div>`;
const edges = () => (P.edges.length ? P.edges.map(edgeCard).join('') : help('No anchors. The art is only held up by whatever you stick it with.', 1))
  + `<div class="add">${[['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right']].map(([s, l]) => `<button data-eadd="${s}">+ ${l} rail</button>`).join('')}</div>` + help('A rail is a bar joined to the art along one edge. Give it depth and it becomes a lip that sits on a ledge or hooks over a beam. Screw holes make an easy fixing point.');
const grooveText = () => { if (!X || !X.groove) return ''; const g = X.groove; return help(`Each groove bends ${g.a1.toFixed(0)}°, and is ${g.w0.toFixed(1)} mm wide on the surface. They are ${g.sp.toFixed(1)} mm apart, so a fold takes up ${g.width.toFixed(1)} mm.`, 1) };
const foldBody = () => { let h = '';
  if (P.mode !== 'standing') { h += P.mode === 'corner' ? seg('fold.kind', '', [['one', 'Edge or corner'], ['two', 'Round a beam'], ['none', 'No fold']]) : seg('fold.kind', '', [['none', 'No fold'], ['one', 'One fold'], ['two', 'Two folds']]);
    if (P.fold.kind !== 'none') h += seg('fold.axis', 'Fold line runs', [['x', 'Up and down'], ['y', 'Left to right']]) + sl('fold.pos') + (P.fold.kind === 'two' ? sl('fold.span', P.mode === 'corner' ? 'Beam width' : 'Distance between folds') : '') + seg('fold.dir', 'Folds towards the', [['back', 'Back, for an outside corner'], ['front', 'Front, for an inside corner']]) }
  if (P.mode === 'standing' || P.fold.kind !== 'none') h += sl('fold.a') + sl('fold.n') + sl('fold.R') + sl('fold.hinge') + grooveText()
    + help('The grooves are V cuts that stop short of the front by the hinge thickness. 0.4 mm (two layers) is as bendable as the star hinges. More grooves with a larger radius give a rounder corner.');
  else h += help('Grooves let the print bend. Choose a fold to add them.', 1);
  return h };
const standBody = () => { const s = P.stand; let h = seg('stand.type', '', [['leg', 'Leg'], ['L', 'L foot'], ['U', 'U wings'], ['none', 'Flat']]);
  if (s.type === 'leg') h += help('A leg on a pin at the back, like a picture frame. The leg and the pin print separately.') + sl('stand.pivot') + sl('stand.offx') + sl('stand.psi') + sl('stand.lean') + sl('stand.legW') + sl('stand.legT') + sl('stand.pinD') + sl('stand.clr')
    + (X && X.leg ? help(`Leg ${X.leg.L.toFixed(0)} mm long. The foot is ${X.stand.foot.toFixed(0)} mm behind the art's bottom edge. ${X.stand.hold ? 'It stands.' : 'It would tip over.'}`, 1) : '');
  else if (s.type === 'none') h += help('No stand. Use it for art you lean against something.', 1);
  else h += help(s.type === 'L' ? 'The bottom is folded back to make a foot. The art stands on it.' : 'The sides are folded back like a screen, so the art stands on its wings.') + sl('stand.foot', s.type === 'L' ? 'Foot depth' : 'Wing width') + chk('stand.strip', 'Add a solid strip for the fold') + sl('fold.a') + sl('fold.n') + sl('fold.R') + sl('fold.hinge') + grooveText();
  return h };
const SURF = {on: ['It sits on', 'A beam, wall or shelf directly behind the art'], fore: ['Round it, in front', 'The ceiling or near walls, mostly in view'], back: ['Far behind', 'Walls further back']};
const ONS = [['Light wood', '#c9a46b'], ['Mid wood', '#8a5a34'], ['Dark wood', '#3b2618'], ['White paint', '#f4f2ec'], ['Grey', '#8c9094'], ['Black', '#1b1c20'], ['Blue-grey wall', '#b7c3cf']];
const matchBody = () => { const env = P.env; let h = Object.keys(SURF).map(k => `<label class="pick"><span>${SURF[k][0]}</span><span style="display:flex;gap:8px;align-items:center"><input type="color" data-env="${k}" value="${env[k]}" aria-label="${SURF[k][0]}"><small style="color:var(--mut)">${ArtColour.name(env[k])}. ${SURF[k][1]}.</small></span></label>`).join('')
  + `<p class="sub">Quick colours for what it sits on</p><div class="sw" style="background:none;padding:4px;flex-wrap:wrap">${ONS.map(([n, c]) => `<button data-on="${c}" style="background:${c};flex:none" aria-pressed="${env.on.toLowerCase() === c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>`
  + seg('env.mood', 'Mood', [['calm', 'Calm'], ['balanced', 'Balanced'], ['bold', 'Bold']]) + `<div class="seg"><span>Colours in a scheme</span><div>${[1, 2, 3, 4].map(n => `<button data-nc="${n}" aria-pressed="${env.n === n}">${n}</button>`).join('')}</div></div>` + `<label class="chk"><input type="checkbox" id="a-room" ${room ? 'checked' : ''}>Show the room behind the art in the Front view</label>`;
  const S = ArtColour.suggest(env, env.mood, env.n);
  h += `<ul class="fils">${S.map((s, i) => `<li><div style="display:flex;align-items:center;gap:8px;padding:6px 4px"><span style="display:flex;gap:2px;flex:none">${s.colors.map(c => `<i style="width:26px;height:26px;border-radius:6px;background:${c.hex};border:1px solid var(--edge)" title="${esc(c.name)} ${c.hex}"></i>`).join('')}</span><b style="flex:1">${s.title}${s.best ? ' · strongest' : ''}</b><button data-use="${i}">Use</button></div><small style="display:block;padding:0 4px 8px;color:var(--mut)">${s.why} Against what it sits on: ${s.on.toFixed(1)}:1, ${ArtColour.fmt(s.on)}. ${s.colors.map(c => c.name).join(', ')}.</small></li>`).join('')}</ul>`;
  return h + help('Contrast is measured against what the art sits on, since that is what you see right behind it. Hold a sample of the filament against the real beam before printing a big piece.') };
const FILS = () => sw('slot', 'Plate colour') + `<p class="sub">Filaments in this design</p><ul class="fils">${P.colors.map((c, i) => `<li class="${i === colSel ? 'sel' : ''}"><button data-cs="${i}" aria-expanded="${i === colSel}"><i style="background:${c.hex}"></i><b>${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${i === colSel ? `<div class="slot"><input type="color" data-col="${i}" value="${c.hex}" aria-label="Colour ${i + 1}"><input class="txt" data-cname="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of colour ${i + 1}"><select class="txt fin" data-cfin="${i}" aria-label="Finish of colour ${i + 1}">${Finish.options(c.finish)}</select><button class="wide" data-fil="${i}">From my library</button></div>` : ''}</li>`).join('')}</ul><div class="add">${P.colors.length < 8 ? '<button data-act="cadd">+ Colour</button>' : ''}${P.colors.length > 2 ? '<button data-act="cdel">Remove last</button>' : ''}<button data-act="fsave">Save to my library</button></div>` + sw('supSlot', 'Rails, bridges and stand');
const looseBody = () => seg('connect', '', [['auto', 'Join loose pieces'], ['off', 'Leave them']]) + (P.connect === 'auto' ? help('Art that hangs needs every piece joined, or the loose bits fall off. Thin bridges join each loose piece to the nearest part.') + sl('bw') + sl('bridgesPer') + sl('bridgeT') + sl('bridgeMax') : help('Loose pieces are shown in red in the Front view.'))
  + (X && !X.empty ? help(X.comps > 1 ? `${X.comps} separate pieces, ${X.joined} joined by bridges, ${X.loose} still loose.` : 'The art is in one piece.', 1) : '');
const secs = [
  ['start', 'Kind of art', () => seg('mode', '', MODES) + help(MODE_HELP[P.mode], 1) + `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>`, () => label(MODES, P.mode)],
  ['artwork', 'Art layers', layers, () => `${P.art.length} layer${P.art.length === 1 ? '' : 's'}`],
  ['style', 'Shape and size', () => seg('style', '', [['cutout', 'Cut-out art'], ['stencil', 'Stencil plate']]) + help(P.style === 'cutout' ? 'The art itself is the plate: every layer is solid, in its own colour.' : 'A plate with the art cut out of it, to hold paint or to let the wall show through. Islands inside letters get bridges.', 1)
    + (P.style === 'stencil' ? pick('plate', 'Plate', [['fit', 'Fits the art'], ['round', 'Round'], ['square', 'Square'], ['diamond', 'Diamond'], ['hex', 'Hexagon'], ['oct', 'Octagon']]) + (P.plate === 'fit' ? sl('margin') : sl('pw') + (P.plate === 'round' ? '' : sl('ph'))) + (P.plate === 'round' ? '' : sl('soft')) : '') + sl('t') + sl('scale'),
    () => X && !X.empty ? `${X.W0.toFixed(0)} × ${X.H0.toFixed(0)} mm, ${P.t} thick` : ''],
  ['loose', 'Loose pieces', looseBody, () => X && X.loose ? `${X.loose} loose` : X && X.joined ? `${X.joined} joined` : 'None'],
  ['edges', 'Edges and anchors', edges, () => P.edges.length ? `${P.edges.length} rail${P.edges.length === 1 ? '' : 's'}` : 'None'],
  ['fold', 'Folds and grooves', foldBody, () => P.mode === 'standing' ? (P.stand.type === 'L' ? 'Foot' : 'Wings') : P.fold.kind === 'none' ? 'None' : `${P.fold.kind === 'one' ? 1 : 2} × ${P.fold.n} grooves`, () => P.mode !== 'standing' || ['L', 'U'].includes(P.stand.type) ? true : false],
  ['hang', 'Hanging holes', () => sl('hang.n') + sl('hang.holeD') + sl('hang.wall') + (P.hang.n > 1 ? sl('hang.span') : '') + seg('hang.where', 'Holes sit', [['above', 'Above the art'], ['on', 'On the art']]) + chk('hang.keyhole', 'Keyhole slot') + sl('hang.offx') + sl('hang.lift')
    + help('Each hole gets a ring of plastic that joins the art. Keyholes hang on a screw head.'), () => `${P.hang.n} × ${P.hang.holeD} mm`, () => P.mode === 'hanging'],
  ['stand', 'Stand', standBody, () => label([['leg', 'Leg'], ['L', 'L foot'], ['U', 'U wings'], ['none', 'Flat']], P.stand.type), () => P.mode === 'standing'],
  ['colours', 'Colours', FILS, () => P.colors.map(c => `<i style="background:${c.hex}"></i>`).join('')],
  ['match', 'Match the room', matchBody, () => ''],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY') + help('Art that is folded prints flat. Anything behind the art makes it print front down, with the best surface on top of the plate.'), () => `${P.layer} mm layers`]];
const COLS = {1: [['start', 'artwork', 'style', 'loose', 'edges', 'fold', 'hang', 'stand', 'colours', 'match', 'printer']], 2: [['start', 'artwork', 'style', 'loose'], ['edges', 'fold', 'hang', 'stand', 'colours', 'match', 'printer']],
  3: [['start', 'artwork', 'style'], ['loose', 'edges', 'fold', 'hang', 'stand'], ['colours', 'match', 'printer']]};
const opens = Panels.open('art-maker-open', ['start', 'artwork']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('a-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).filter(s => !s[4] || s[4]()).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('a-undo').disabled = !hist.length; $('a-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(120, X && X.ms > 300 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); sel = P.art[0]?.id || null; hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[t.dataset.col].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[t.dataset.cname].name = t.value || 'Colour'; later(); return }
  if (t.dataset.env) { P.env[t.dataset.env] = t.value; paintEnv(); later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  if (k === '#text') { set(k, t.value); kick(); later(); return }
  const v = parseFloat(t.value), r = R[rk(k)]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel(); if (t.dataset.env) { panel(); return commit() }
  if (t.dataset.cfin) { P.colors[t.dataset.cfin].finish = t.value; paint(); commit(); return }
  if (t.id === 'a-only') { cur().only = +t.value; return hard() }
  if (t.id === 'a-room') { room = t.checked; return draw2d() }
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else if (t.type === 'checkbox') { set(k, t.checked); hard() }
  else { const r = R[rk(k)], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number' || ['edges.d', 'edges.screws', 'hang.n', 'fold.n'].some(q => rk(k) === q)) { panel(); kick() } later() } });
let svgFor = 'add';
const near = h => { const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), a = rgb(h); let b = 0, m = 1e9; P.colors.forEach((c, i) => { const d = rgb(c.hex).reduce((s, v, j) => s + (v - a[j]) ** 2, 0); if (d < m) { m = d; b = i } }); return b };
const setMode = m => { P.mode = m; if (m === 'corner' && P.fold.kind === 'none') P.fold.kind = 'one'; if (m === 'hanging' && P.edges.length === 0 && P.hang.where === 'above') P.hang.n = Math.max(1, P.hang.n) };
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.ed) { edTab = d.ed; return panel() }
  if (d.cs) { colSel = +d.cs === colSel ? -1 : +d.cs; return panel() }
  if (d.seg) { if (d.seg === 'mode') setMode(d.val); else set(d.seg, isNaN(+d.val) || d.seg.endsWith('side') ? d.val : +d.val); return hard() }
  if (d.slot) { set(d.slot, +d.i); return hard() }
  if (d.sel) { sel = d.sel; panel(); return draw2d() }
  if (d.on) { P.env.on = d.on; return hard() }
  if (d.nc) { P.env.n = +d.nc; return panel() }
  if (d.use !== undefined) { const s = ArtColour.suggest(P.env, P.env.mood, P.env.n)[+d.use]; s.colors.forEach((c, i) => { P.colors[i] = {name: c.name.slice(0, 24), hex: c.hex, finish: P.colors[i] ? P.colors[i].finish : 'basic'}; if (i >= P.colors.length) P.colors.push({name: c.name, hex: c.hex, finish: 'basic'}) }); say(`Using ${s.title}`); return hard() }
  const L = P.art;
  if (d.shape) { const q = cur(); if (COIN_SHAPES[q.name] || q.name === 'Shape') q.name = d.shape; q.shape = d.shape; return hard() }
  if (d.up) { const i = +d.up; if (i) [L[i - 1], L[i]] = [L[i], L[i - 1]]; return hard() }
  if (d.hide) { L[d.hide].hide = !L[d.hide].hide; return hard() }
  if (d.dup) { const n = it({...L[d.dup]}); L.splice(+d.dup + 1, 0, n); sel = n.id; return hard() }
  if (d.del) { L.splice(+d.del, 1); if (!cur()) sel = L[0]?.id || null; return hard() }
  if (d.edel) { P.edges.splice(+d.edel, 1); return hard() }
  if (d.eadd) { P.edges.push({...ART_EDGE(), side: d.eadd, place: 'inside'}); return hard() }
  if (d.add) { if (d.add === 'svg') { svgFor = 'add'; return $('a-svg').click() }
    const m = X && !X.empty ? Math.max(X.W0, X.H0) : 100, n = it({shape: {name: 'Star', size: +(m * .4).toFixed(1)}, text: {kind: 'text', name: 'Text', size: +(m * .15).toFixed(1)}}[d.add]); L.push(n); sel = n.id; return hard() }
  if (d.fil) return Filaments.pick(f => { P.colors[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), colors: P.colors, bedX: P.bedX, bedY: P.bedY, layer: P.layer, env: P.env});
  switch (d.act) {
    case 'fsave': return void Filaments.addAll(P.colors).then(n => say(n ? `Added ${n} to your library` : 'They are already in your library')).catch(x => say(Filaments.why(x)));
    case 'cadd': colSel = P.colors.length; P.colors.push({name: 'Colour ' + (P.colors.length + 1), hex: '#3c6fd1', finish: 'basic'}); return hard();
    case 'cdel': { const n = P.colors.length - 1; P.colors.pop(); const f = v => Math.min(v, n - 1); for (const k of ['slot', 'supSlot']) P[k] = f(P[k]); P.art.forEach(q => q.slot = f(q.slot)); return hard() }
    case 'svg-replace': svgFor = 'replace'; return $('a-svg').click();
    case 'file-save': return save(base() + '.json', strip(P));
    case 'file-open': return $('a-file').click();
    case 'split': { const q = cur(), i = L.indexOf(q), n = q.svg.layers.map((l, j) => it({...q, only: j, name: `${q.name} ${j + 1}`.slice(0, 60), slot: near(l.color)})); L.splice(i, 1, ...n); sel = n[0].id; return hard() }
  } });
$('a-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!G) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? G.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text into outlines and try again.');
  const nm = f.name.replace(/\.svg$/i, '').slice(0, 40) || 'Drawing';
  if (svgFor === 'replace' && cur()) Object.assign(cur(), {svg: s, only: -1, name: nm});
  else { const n = it({kind: 'svg', svg: s, name: nm, size: 100, slot: 0}); P.art.push(n); sel = n.id }
  say(`Added ${nm}${s.layers.length > 1 ? `, with ${s.layers.length} colours` : ''}`); hard() };
ArtLib.target('art', 'Art', 'Adds it as art for the wall, corner, hanging or standing piece', (s, n) => { svgFor = 'add'; ArtLib.feed($('a-svg'), s, n) });
const goto = s => { last = s; P = clean(JSON.parse(s)); if (!cur()) sel = P.art[0]?.id || null; try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- bending the art for the 3D view ---------- */
// cut triangles along a plane so a bend has something to bend
function splitAt(t, ax, c) {
  const o = []; const v = i => [t[i], t[i + 1], t[i + 2]];
  for (let i = 0; i < t.length; i += 9) { const p = [v(i), v(i + 3), v(i + 6)], d = p.map(q => q[ax] - c);
    if (!(d.some(x => x > 1e-6) && d.some(x => x < -1e-6))) { for (const q of p) o.push(...q); continue }
    const poly = [], neg = [];
    for (let j = 0; j < 3; j++) { const a = p[j], b = p[(j + 1) % 3], da = d[j], db = d[(j + 1) % 3]; (da >= 0 ? poly : neg).push(a);
      if ((da > 1e-6 && db < -1e-6) || (da < -1e-6 && db > 1e-6)) { const s = da / (da - db), m = a.map((x, k) => x + (b[k] - x) * s); poly.push(m); neg.push(m) } }
    for (const g of [poly, neg]) for (let k = 1; k + 1 < g.length; k++) o.push(...g[0], ...g[k], ...g[k + 1]) }
  return Float32Array.from(o) }
function bender(F, T) {
  const folds = F.folds; if (!folds.length) return null; const ax = folds[0].axis === 'x' ? 0 : 1, back = P.mode === 'standing' || P.fold.dir === 'back';
  const gw = X.groove.w0, rows = [];
  for (const f of folds) for (const c of f.centres) rows.push({c, s: f.sign || 1, a: f.a1 * Math.PI / 180});
  const lo = Math.min(...rows.map(r => r.c)) - gw - 60, hi = Math.max(...rows.map(r => r.c)) + gw + 60, N = Math.ceil((hi - lo) / .1);
  const cuts = new Set(); for (const r of rows) { cuts.add(+(r.c - gw / 2).toFixed(3)); cuts.add(+(r.c + gw / 2).toFixed(3)); for (let x = -gw / 2; x <= gw / 2; x += gw / 4) cuts.add(+(r.c + x).toFixed(3)) }
  const ref = (Math.min(...rows.map(r => r.c)) + Math.max(...rows.map(r => r.c))) / 2;
  return {ax, cuts: [...cuts], at(f) { // angle and position along the front surface, tabulated
    const th = u => { let a = 0; for (const r of rows) { const k = Math.min(1, Math.max(0, (u - (r.c - gw / 2)) / gw)) * f; a += r.s > 0 ? r.a * k : -r.a * (f - k) } return a };
    const us = new Float32Array(N + 1), cs = new Float32Array(N + 1), zs = new Float32Array(N + 1), ts = new Float32Array(N + 1); let x = 0, z = 0, i0 = Math.round((ref - lo) / .1);
    for (let i = 0; i <= N; i++) { us[i] = lo + i * .1; ts[i] = th(us[i]) }
    cs[i0] = ref; zs[i0] = 0; for (let i = i0 + 1; i <= N; i++) { const a = (ts[i] + ts[i - 1]) / 2; cs[i] = cs[i - 1] + Math.cos(a) * .1; zs[i] = zs[i - 1] - Math.sin(a) * .1 }
    for (let i = i0 - 1; i >= 0; i--) { const a = (ts[i] + ts[i + 1]) / 2; cs[i] = cs[i + 1] - Math.cos(a) * .1; zs[i] = zs[i + 1] + Math.sin(a) * .1 }
    return (p, o) => { // p: x, y, z of a point of the flat art
      const u = p[ax], k = Math.min(N - 1, Math.max(0, (u - lo) / .1)), i = Math.floor(k), w = k - i;
      let a, cu, cz; if (u < lo) { a = ts[0]; cu = cs[0] + (u - lo) * Math.cos(a); cz = zs[0] - (u - lo) * Math.sin(a) } else if (u > hi) { a = ts[N]; cu = cs[N] + (u - hi) * Math.cos(a); cz = zs[N] - (u - hi) * Math.sin(a) }
      else { a = ts[i] * (1 - w) + ts[i + 1] * w; cu = cs[i] * (1 - w) + cs[i + 1] * w; cz = zs[i] * (1 - w) + zs[i + 1] * w }
      const d = back ? T - p[2] : p[2], nx = -Math.sin(a), nz = -Math.cos(a);
      o[ax] = cu + nx * d; o[1 - ax] = p[1 - ax]; o[2] = back ? T + cz + nz * d : -(cz + nz * d) } } } }
function bendTris(t, B, f) { // t: flat triangles; returns bent triangles
  const g = B.at(f), o = new Float32Array(t.length), q = [0, 0, 0]; for (let i = 0; i < t.length; i += 3) { const r = [0, 0, 0]; g([t[i], t[i + 1], t[i + 2]], r); o[i] = r[0]; o[i + 1] = r[1]; o[i + 2] = r[2] } return o }

/* ---------- 3D ---------- */
const host = $('a-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = .25, pit = 1.05, zoom = 1, raf = 0, an = 0, junk = [], mats = [], flat = [], B = null;
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = []; flat = []; B = X.folds && X.folds.length ? bender(X, X.T) : null;
  const add = (tr, slot, grp) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tr, 3)); g.computeVertexNormals(); const l = new THREE.EdgesGeometry(g, 28);
    const m = new THREE.MeshStandardMaterial({roughness: .45, metalness: .1, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide}), k = new THREE.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .25});
    mats.push([slot, m, k]); junk.push(g, l, m, k); const a = new THREE.Mesh(g, m), c = new THREE.LineSegments(l, k); grp.add(a, c); return [a, c] };
  const art = new THREE.Group(); all.add(art);
  for (const b of X.parts[0].bodies) { let t = b.tris; if (B) for (const c of B.cuts) t = splitAt(t, B.ax, c); flat.push({slot: b.slot, t}) }
  for (const f of flat) f.parts = add(f.t.slice(), f.slot, art);
  bend(); stand3 = null;
  if (X.stand && X.leg) { const s = X.stand, grp = new THREE.Group();
    for (const p of X.parts.slice(1)) { const g = new THREE.Group(); g.matrixAutoUpdate = false;
      if (p.key === 'leg') g.matrix.set(0, 0, 1, s.x, 0, 1, 0, s.y, -1, 0, 0, s.z, 0, 0, 0, 1); else g.matrix.set(0, 0, 1, s.x - (s.slotW + 2 * s.ew + 3) / 2, 0, 1, 0, s.y, -1, 0, 0, s.z, 0, 0, 0, 1);
      for (const b of p.bodies) add(b.tris, P.supSlot, g); grp.add(g) }
    all.add(grp) }
  place3(); tint() }
function bend() { if (!X) return; for (const f of flat) { const [m, l] = f.parts; if (B) { const t = bendTris(f.t, B, foldAmt); m.geometry.setAttribute('position', new THREE.BufferAttribute(t, 3)); m.geometry.computeVertexNormals(); m.geometry.attributes.position.needsUpdate = true; const old = l.geometry; l.geometry = new THREE.EdgesGeometry(m.geometry, 28); old.dispose() } } }
function place3() { if (!X) return; all.position.set(-(X.shapes.bb.min[0] + X.shapes.bb.max[0]) / 2, -(X.shapes.bb.min[1] + X.shapes.bb.max[1]) / 2, -X.T / 2) }
const tint = () => { hemi.intensity = 1.3; mats.forEach(([s, m, k]) => { const c = P.colors[s] || P.colors[0]; m.color.set(c.hex); Finish.apply(m, c.finish, [.45, .1, 0]) }) };
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(X.W0, X.H0) / 2 * .9 + (X.stand ? 30 : 0), f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
function turnTo(b) { cancelAnimationFrame(an); const p0 = pit, p1 = (b ? -1 : 1) * Math.max(.6, Math.abs(pit)), t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const go = t => { const k = still ? 1 : Math.min(1, (t - t0) / 700), e = k * k * (3 - 2 * k); pit = p0 + (p1 - p0) * e; ask(); if (k < 1) an = requestAnimationFrame(go) }; an = requestAnimationFrame(go) }
$('a-flip').onclick = () => turnTo(pit > 0);
$('a-fold').oninput = e => { foldAmt = +e.target.value; bend(); ask() };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; cancelAnimationFrame(an); pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }

/* ---------- 2D ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), col = i => (P.colors[i] || P.colors[0]).hex;
function faceSvg(D, w, h, mini, big) {
  if (!D || D.empty) return ''; const S = D.shapes, pad = mini ? 3 : big ? 46 : 28, bx = (S.bb.min[0] + S.bb.max[0]) / 2, by = (S.bb.min[1] + S.bb.max[1]) / 2;
  const W = D.W0 + (D.shapes.rails.length ? 0 : 0) + 24, Hh = D.H0 + 24, s = Math.min((w - 2 * pad) / W, (h - 2 * pad) / Hh); let o = '';
  const tr = ps => ps.map(p => p.map(q => [q[0] - bx, q[1] - by])), pf = (ps, y = -1) => pathOf(tr(ps), s, y);
  if (room && !mini) { const m = 14 * s, ax = D.W0 * s / 2, ay = D.H0 * s / 2; o += `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${P.env.back}"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h * .12}" fill="${P.env.fore}"/><rect x="${-ax - m}" y="${-h / 2}" width="${2 * (ax + m)}" height="${h}" fill="${P.env.on}"/>` }
  if (P.style === 'stencil') o += `<path fill="${col(P.slot)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".5" d="${pf(S.full)}"/>`;
  else for (const sl of S.slots) o += `<path fill="${col(sl.slot)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".5" d="${pf(sl.polys)}"/>`;
  if (S.rails.length) o += S.rails.map(r => `<path fill="${col(P.supSlot)}" fill-opacity=".55" stroke="var(--dim)" stroke-dasharray="4 3" stroke-width=".8" d="${pf(r)}"/>`).join('');
  for (const b of S.bridges) o += `<path fill="${col(b.slot)}" stroke="var(--sel)" stroke-width="${mini ? 0 : 1.2}" d="${pf(b.polys)}"/>`;
  for (const f of S.floating) o += `<path fill="rgba(220,40,40,.45)" stroke="#e5484d" stroke-width="${mini ? 0 : 1.8}" stroke-dasharray="5 3" d="${pf(f)}"/>`;
  for (const r of S.raise) o += `<path fill="${col(r.slot)}" stroke="var(--edge)" stroke-width="1.1" d="${pf(r.polys)}"/>`;
  if (!mini) {
    const ref = pt => [(pt[0] - bx) * s, -(pt[1] - by) * s];
    for (const h of S.holes) { const [x, y] = ref([h.x, h.y]); o += `<circle cx="${x}" cy="${y}" r="${h.r * s}" fill="${room ? P.env.on : 'var(--v1)'}" stroke="var(--edge)"/>` }
    for (const f of D.folds) for (const c of f.centres) { const a = f.axis === 'x' ? ref([c, S.bb.min[1] - 6]).concat(ref([c, S.bb.max[1] + 6])) : ref([S.bb.min[0] - 6, c]).concat(ref([S.bb.max[0] + 6, c])); o += `<path d="M${a[0]} ${a[1]}L${a[2]} ${a[3]}" stroke="var(--sel)" stroke-width="1.2" stroke-dasharray="2 4" fill="none"/>` }
    if (S.mount) { const [x, y] = ref([S.mount.x, S.mount.y]); o += `<rect x="${x - S.mount.w * s / 2}" y="${y - S.mount.h * s / 2}" width="${S.mount.w * s}" height="${S.mount.h * s}" fill="none" stroke="var(--sel)" stroke-width="1.2" stroke-dasharray="4 3"/>` }
    if (big && sel) { const l = S.layers && S.layers.find(q => q.id === sel); if (l) o += `<path fill="none" stroke="var(--sel)" stroke-width="2" d="${pf(l.polys)}"/>` }
    if (S.layers && big) for (const l of S.layers) o += `<path data-id="${l.id}" class="drag" fill="transparent" stroke="none" d="${pf(l.polys)}"/>`;
    const y = D.H0 / 2 * s + (big ? 18 : 9), x = D.W0 / 2 * s; o += `<path stroke="var(--dim)" d="M${-x} ${y}H${x}M${-x} ${y - 4}v8M${x} ${y - 4}v8"/><text y="${y + 14}" text-anchor="middle" fill="${room ? '#fff' : ''}">${+D.W0.toFixed(1)} × ${+D.H0.toFixed(1)} mm</text>` }
  return o }
function face(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const big = el.parentNode.classList.contains('on'), pad = big ? 46 : 28;
  el._s = Math.min((w - 2 * pad) / (X.W0 + 24), (h - 2 * pad) / (X.H0 + 24)); el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = faceSvg(X, w, h, false, big) }
{ const el = $('a-gface'); let g = null;
  el.addEventListener('pointerdown', e => { if (!el.parentNode.classList.contains('on')) return; const t = e.target.dataset.id; if (!t) return;
    sel = t; panel(); const q = cur(); g = {x: e.clientX, y: e.clientY, ox: q.x, oy: q.y, q}; el.setPointerCapture(e.pointerId); draw2d() });
  el.addEventListener('pointermove', e => { if (!g) return; const f = v => Math.round(v * 10) / 10, snp = v => Math.abs(v) < .6 ? 0 : v, c = (v, k) => Math.min(R[k][2], Math.max(R[k][1], v));
    g.q.x = c(snp(f(g.ox + (e.clientX - g.x) / el._s)), '#x'); g.q.y = c(snp(f(g.oy - (e.clientY - g.y) / el._s)), '#y'); g.m = 1; kick() });
  const end = () => { if (g && g.m) { panel(); commit() } g = null }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end) }
function plates(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const n = X.plates, g = 14; let best = [0, 1];
  for (let c = 1; c <= Math.max(1, n); c++) { const r = Math.ceil(n / c), s = Math.min((w - g * (c + 1)) / (c * P.bedX), (h - 30 - (g + 16) * r) / (r * P.bedY)); if (s > best[0]) best = [s, c] }
  const [s, c] = best, ox = (w - c * P.bedX * s - (c - 1) * g) / 2; let o = '';
  X.parts.forEach((p, i) => { const bx = ox + (i % c) * (P.bedX * s + g) + P.bedX * s / 2, by = 30 + Math.floor(i / c) * (P.bedY * s + g + 16) + P.bedY * s / 2, cx = (p.bb.min[0] + p.bb.max[0]) / 2, cy = (p.bb.min[1] + p.bb.max[1]) / 2;
    o += `<rect x="${bx - P.bedX * s / 2}" y="${by - P.bedY * s / 2}" width="${P.bedX * s}" height="${P.bedY * s}" rx="4" fill="var(--plate)"/><text x="${bx - P.bedX * s / 2}" y="${by + P.bedY * s / 2 + 14}">${p.name}${el.parentNode.classList.contains('on') ? `, ${p.down} down` : ''}</text>`;
    const mir = p.down === 'front' ? ' scale(1 -1)' : '', ps = p.key === 'art' ? X.shapes.full : p.key === 'leg' ? X.leg.prof : null;
    if (p.key === 'art') o += `<g transform="translate(${bx} ${by})${mir}">${(P.style === 'stencil' ? [{slot: P.slot, polys: X.shapes.full}] : X.shapes.slots).map(q => `<path fill="${col(q.slot)}" fill-rule="evenodd" d="${pathOf(q.polys.map(pp => pp.map(v => [v[0] - cx, v[1] - cy])), s, 1)}"/>`).join('')}${X.shapes.bridges.map(q => `<path fill="${col(q.slot)}" d="${pathOf(q.polys.map(pp => pp.map(v => [v[0] - cx, v[1] - cy])), s, 1)}"/>`).join('')}</g>`;
    else if (ps) o += `<g transform="translate(${bx} ${by})"><path fill="${col(P.supSlot)}" fill-rule="evenodd" d="${pathOf(ps.map(pp => pp.map(v => [v[0] - cx, v[1] - cy])), s, 1)}"/></g>`;
    else o += `<circle cx="${bx}" cy="${by}" r="${Math.max(2, (p.bb.max[0] - p.bb.min[0]) / 2 * s)}" fill="${col(P.supSlot)}"/>` });
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (!X || root.hidden) return; face($('a-gface')); plates($('a-gplate')) }
const paint = () => { tint(); draw2d(); ask() }, paintEnv = () => { draw2d() };
new ResizeObserver(() => { draw2d(); render() }).observe($('a-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });

/* ---------- build ---------- */
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); $('a-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); flat = []; B = null; draw2d(); render(); $('a-st').textContent = 'Nothing to show'; Shell.tell('art'); panel(); const n = $('a-notes'); n.textContent = ''; X.notes.forEach(t => { const l = document.createElement('li'); l.textContent = t; n.append(l) }); return }
  const fl = $('a-foldbar'); fl.hidden = !(X.folds && X.folds.length); scene3(); draw2d(); render();
  $('a-st').textContent = X.empty ? 'Nothing to show' : `${X.W0.toFixed(0)} × ${X.H0.toFixed(0)} mm, about ${(X.vol * .00124).toFixed(0)} g${X.loose ? `, ${X.loose} loose` : ''}`; Shell.tell('art');
  panel(); const n = $('a-notes'); n.textContent = ''; X.notes.forEach(t => { const l = document.createElement('li'); l.textContent = t; n.append(l) });
  const w = $('a-which'), o = w.value; w.innerHTML = (X.plates > 1 ? '<option value="-1">All parts</option>' : '') + X.parts.map((p, i) => `<option value="${i}">${p.name}</option>`).join(''); if ([...w.options].some(q => q.value === o)) w.value = o }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('a-mf3').hidden = false;
const say = t => $('a-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `art-${P.mode}-${Math.round(X && !X.empty ? Math.max(X.W0, X.H0) : 0)}mm`;
// a part turned the way it prints, centred on the bed, one entry per colour
function onPlate(i) { const p = X.parts[i], flip = p.down === 'front', t = p.top, z0 = p.zmin || 0, cx = (p.bb.min[0] + p.bb.max[0]) / 2, cy = (p.bb.min[1] + p.bb.max[1]) / 2;
  return p.bodies.map(b => { const o = new Float32Array(b.tris.length);
    for (let j = 0; j < o.length; j += 3) { o[j] = b.tris[j] - cx; o[j + 1] = flip ? cy - b.tris[j + 1] : b.tris[j + 1] - cy; o[j + 2] = flip ? t - b.tris[j + 2] : b.tris[j + 2] - z0 }
    return {slot: b.slot, name: ascii(P.colors[b.slot].name), rgb: rgb(P.colors[b.slot].hex).map(v => v / 255), tris: o, list: [o]} }) }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const i = +$('a-which').value, ps = i < 0 ? X.parts.map((_, j) => j) : [i], files = [];
  for (const j of ps) { const L = onPlate(j), b = `${base()}-${X.parts[j].key}`;
    if (ext === 'stl') L.forEach((c, k) => files.push({name: `${b}${L.length > 1 ? `-${String(k + 1).padStart(2, '0')}-${c.name}` : ''}.stl`, data: SG.stl([c])}));
    else if (ext === 'step') files.push({name: b + '.step', data: SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), X.parts[j].name, .06, .9999999, 2e-4)});
    else files.push({name: b + '.3mf', data: SG.mf3(L, [P.bedX, P.bedY])}) }
  if (files.length === 1) save(files[0].name, files[0].data); else save(`${base()}-${ext}.zip`, SG.zip(files)) }
$('a-stl').onclick = () => out('stl'); $('a-step').onclick = () => out('step'); $('a-mf3').onclick = () => out('3mf');
$('a-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || !Array.isArray(o.art)) throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not an art design.') } };

panel();
Shell.add('art', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('a-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() }, home() { cancelAnimationFrame(an); yaw = .25; pit = 1.05; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); const CG = CoinGeom(THREE, w, SG.getTris); G = ArtGeom(THREE, w, CG, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('a-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__art = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), DEF,
  out: (ext, i) => { const L = onPlate(i); return ext === 'stl' ? L.map(c => [c.name, [...SG.stl([c])]]) : SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'a', .06, .9999999, 2e-4) },
  plate: i => onPlate(i).map(c => ({slot: c.slot, tris: c.tris})), get P() { return P }, get X() { return X }};
}
