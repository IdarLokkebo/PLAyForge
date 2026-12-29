/* Plaque maker: controls, views and export */
{
const $ = id => document.getElementById(id), root = $('tool-plaques'), LS = 'plaque-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let uid = 1; const nid = () => 'p' + (uid++) + Math.random().toString(36).slice(2, 6);

/* ---------- the design ---------- */
const ITEM = {name: 'Shape', kind: 'shape', shape: 'Star', size: 40, x: 0, y: 0, rot: 0, flip: false, grow: 0, rep: 1, repR: 40, mode: 'flush', d: .6, h: .6, slot: 3, hide: false,
  svg: null, only: -1, text: 'MY CLUB', font: 'Grotesk', arc: 'none', arcR: 45, space: 0, pat: 'rings', gap: 4, line: 1, count: 16, ballR: 0, groove: 1.6, centre: 'pent', part: 'groove'};
const it = o => ({...ITEM, ...o, id: nid()});
const DEF = () => ({
  shape: 'round', w: 120, h: 120, lock: true, soft: 4, own: null, t: 4, slot: 0, slotB: 1, backT: .6, glow: 2, lightT: 0, edgeW: .8, edgeFront: false,
  chan: 'none', chanN: 4, chanW: 4, chanD: .6, chanIn: 25,
  frame: 'ring', fShape: 'round', fw: 150, fh: 150, fLock: true, fSoft: 6, fOwn: null, fSlot: 0, lipW: 2.5, lipT: 1.2, plateT: 1.2, behind: 0, rec: 0,
  win: 'logo', winM: 4, halo: 0, haloN: 6, haloB: 6, fChan: false, ballR: 0,
  clr: .15, sk: 'line', skP: .3, skH: .6, skN: 8, skW: 6, layer: .2, insDown: 'front', bedX: Prefs.v.bedX, bedY: Prefs.v.bedY, cutY: 0,
  colors: [{name: 'White', hex: '#f1f0ea', finish: 'basic'}, {name: 'Black', hex: '#24262e', finish: 'matte'}, {name: 'Clear', hex: '#f4e3a6', finish: 'basic'}, {name: 'Red', hex: '#b5282f', finish: 'basic'}],
  ins: [it({name: 'Shield', shape: 'Shield', size: 78, mode: 'light', slot: 2}), it({name: 'Star', shape: 'Star', size: 30, y: 6, slot: 3}),
    it({name: 'Year', kind: 'text', text: 'EST. 2026', size: 6, arc: 'bottom', arcR: 50, slot: 1})],
  frm: [it({name: 'Ball grooves', kind: 'football', part: 'groove', mode: 'engrave', d: .6}), it({name: 'Ball pentagons', kind: 'football', part: 'pent', mode: 'flush', slot: 1})]});
const PRE = {
  'Backlit badge': () => ({}),
  'Window sign': () => ({shape: 'square', w: 110, h: 110, soft: 6, frame: 'tray', fShape: 'square', fw: 140, fh: 140, fSoft: 10, win: 'big', winM: 6, halo: 1.6, haloN: 4, haloB: 10,
    ins: [it({name: 'OPEN', kind: 'text', text: 'OPEN', size: 26, mode: 'light', slot: 2})],
    frm: [it({name: 'Welcome', kind: 'text', text: 'WELCOME', size: 7, y: 62.5, slot: 3}), it({name: 'Dots', kind: 'pattern', pat: 'dots', gap: 5, line: 1.6, mode: 'engrave', d: .4})]}),
  'Diamond crest': () => ({shape: 'diamond', w: 110, h: 130, frame: 'ring', fShape: 'diamond', fw: 150, fh: 176, lipW: 3,
    ins: [it({name: 'Crown', shape: 'Crown', size: 54, mode: 'light', slot: 2})],
    frm: [it({name: 'Honeycomb', kind: 'pattern', pat: 'hex', gap: 6, line: 1, mode: 'engrave', d: .4})]}),
  'Hexagon glow': () => ({shape: 'hex', w: 110, h: 110, frame: 'open', fShape: 'hex', fw: 146, fh: 146, halo: 1.8, haloN: 6, haloB: 6, chan: 'light', chanN: 6, chanIn: 30, fChan: true,
    ins: [it({name: 'Star', shape: 'Star', size: 62, mode: 'light', slot: 2})],
    frm: [it({name: 'Stars', shape: 'Star', size: 9, rep: 6, repR: 63, rot: 30, slot: 3})]})};

/* [label, min, max, step, unit]; "#" keys belong to the selected layer */
const R = {w: ['Width', 20, 240, .5, 'mm'], h: ['Height', 20, 240, .5, 'mm'], soft: ['Round the corners', 0, 30, .5, 'mm'], t: ['Thickness', 1.2, 12, .2, 'mm'],
  backT: ['Black backing', 0, 3, .2, 'mm'], lightT: ['Light filament thickness', 0, 12, .2, 'mm'], edgeW: ['Black edge round the light', 0, 3, .1, 'mm'],
  chanN: ['How many', 1, 24, 1, ''], chanW: ['Width', 1, 12, .5, 'mm'], chanD: ['Depth from the back', .4, 6, .2, 'mm'], chanIn: ['Reach in from the edge', 3, 120, 1, 'mm'],
  fw: ['Width', 30, 256, .5, 'mm'], fh: ['Height', 30, 256, .5, 'mm'], fSoft: ['Round the corners', 0, 40, .5, 'mm'], lipW: ['Lip width', .6, 10, .1, 'mm'], lipT: ['Lip thickness', .4, 4, .2, 'mm'],
  plateT: ['Back plate', .6, 4, .2, 'mm'], behind: ['Space behind the insert', 0, 30, .2, 'mm'], rec: ['Frame stands out by', 0, 4, .2, 'mm'], winM: ['Window margin', .5, 40, .5, 'mm'],
  halo: ['Halo gap', 0, 8, .1, 'mm'], haloN: ['Bridges', 2, 24, 1, ''], haloB: ['Bridge width', 2, 20, .5, 'mm'], ballR: ['Ball size (0 = fit the frame)', 0, 300, 1, 'mm'],
  clr: ['Clearance', 0, .6, .01, 'mm'], skP: ['Key sticks out', .1, 1, .05, 'mm'], skH: ['Key height', .2, 2, .1, 'mm'], skN: ['How many', 2, 24, 1, ''], skW: ['Nub width', 2, 20, .5, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm'], cutY: ['Cut', -130, 130, 1, 'mm'],
  '#size': ['Size, longest side', 1, 240, .5, 'mm'], '#x': ['Left – right', -130, 130, .5, 'mm'], '#y': ['Down – up', -130, 130, .5, 'mm'], '#rot': ['Rotate', -180, 180, 1, '°'],
  '#grow': ['Fatten or slim', -3, 3, .05, 'mm'], '#rep': ['Repeat around', 1, 48, 1, ''], '#repR': ['Distance from centre', 0, 130, .5, 'mm'], '#d': ['Depth', .2, 10, .2, 'mm'],
  '#h': ['Height', .2, 10, .2, 'mm'], '#arcR': ['Curve radius', 5, 130, .5, 'mm'], '#space': ['Letter spacing', -2, 10, .1, 'mm'], '#gap': ['Spacing', .6, 30, .1, 'mm'],
  '#line': ['Line width', .2, 10, .1, 'mm'], '#count': ['How many', 3, 72, 1, ''], '#ballR': ['Ball size (0 = fit the frame)', 0, 300, 1, 'mm'], '#groove': ['Groove width', .4, 6, .1, 'mm']};
const SHAPES = [['round', 'Round'], ['square', 'Square'], ['diamond', 'Diamond'], ['hex', 'Hexagon'], ['oct', 'Octagon'], ['shield', 'Shield'], ['own', 'Own SVG']];
const PATS = [['rays', 'Sunburst'], ['rings', 'Rings'], ['lines', 'Lines'], ['grid', 'Grid'], ['dots', 'Dots'], ['hex', 'Honeycomb'], ['scales', 'Scales'], ['waves', 'Waves']];
const MODES = [['light', 'Light'], ['flush', 'Colour'], ['raise', 'Raised'], ['engrave', 'Engraved'], ['hole', 'Hole']];
const E = {shape: SHAPES, fShape: SHAPES, frame: [['ring'], ['open'], ['tray'], ['none']], chan: [['none'], ['open'], ['light']], win: [['logo'], ['big'], ['none']], sk: [['line'], ['nubs'], ['none']],
  insDown: [['front'], ['back']], '#kind': [['shape'], ['svg'], ['text'], ['pattern'], ['football']], '#mode': MODES, '#font': [['Grotesk'], ['Cinzel'], ['Pirata']],
  '#arc': [['none'], ['top'], ['bottom']], '#pat': PATS, '#centre': [['pent'], ['hex']], '#part': [['groove'], ['pent'], ['hex']]};

/* ---------- loading and checking designs ---------- */
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const drawing = s => { if (!s || !Array.isArray(s.layers)) return null; const all = polys(s.all);
  return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: s.layers.slice(0, 24).map(l => ({color: hx(l && l.color, '#000000'), polys: polys(l && l.polys)}))} : null };
const val = (k, v, d, n) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; if (!Number.isFinite(v)) return d; v = r ? Math.min(r[2], Math.max(r[1], v)) : v; return /slot|^#slot$/i.test(k) || k === 'glow' ? Math.min(n - 1, Math.max(0, Math.round(v))) : v }
  if (typeof d === 'string') { if (E[k] && !E[k].some(o => o[0] === v)) return d; return v.slice(0, 80) }
  return v };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {};
  const colors = Array.isArray(o.colors) && o.colors.length ? o.colors.slice(0, 8).map((q, i) => ({name: String(q && q.name || 'Colour ' + (i + 1)).slice(0, 24), hex: hx(q && q.hex, '#888888'), finish: Finish.clean(q && q.finish, q && q.name)})) : d.colors;
  const n = colors.length, p = {colors};
  for (const k in d) if (!['ins', 'frm', 'colors', 'own', 'fOwn'].includes(k)) p[k] = val(k, o[k], d[k], n);
  p.own = drawing(o.own); p.fOwn = drawing(o.fOwn);
  const item = q => { const r = {...ITEM, id: nid()}; for (const k in ITEM) if (!['svg', 'id'].includes(k) && q && k in q) r[k] = val('#' + k, q[k], ITEM[k], n);
    r.slot = Math.min(n - 1, Math.max(0, Math.round(r.slot))); r.svg = drawing(q && q.svg); if (r.kind === 'svg' && !r.svg) r.kind = 'shape'; return r };
  for (const k of ['ins', 'frm']) p[k] = (Array.isArray(o[k]) ? o[k] : d[k]).slice(0, 40).map(item);
  if (p.shape === 'round') p.h = p.w; if (p.fShape === 'round') p.fh = p.fw;
  return p }
const strip = p => JSON.stringify(p, (k, v) => k === 'id' ? undefined : v);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), which = 'ins', sel = P.ins[0]?.id || null, G = null, SG = null, X = null, tm = 0, ht = 0, edTab = 'design', colSel = -1, lit = false, apart = false;
const cur = () => P[which].find(q => q.id === sel) || null;
const tgt = k => k[0] === '#' ? [cur(), k.slice(1)] : [P, k];
const get = k => { const [o, n] = tgt(k); return o ? o[n] : 0 }, set = (k, v) => { const [o, n] = tgt(k); if (o) o[n] = v };

/* ---------- panel ---------- */
const size = () => Math.max(P.frame === 'none' ? 0 : Math.max(P.fw, P.fh), P.w, P.h);
const hiOf = (k, b) => ({'#size': Math.max(size(), get('#size') || 0), '#x': size() / 2, '#y': size() / 2, '#repR': size() / 2, '#arcR': size() / 2, '#d': Math.max(P.t, 2), chanIn: Math.max(P.w, P.h) / 2, behind: 15, winM: Math.min(P.w, P.h) / 3, ballR: 200, '#ballR': 200}[k] || b);
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'p-' + k.replace('#', 'l-');
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${['#x', '#y'].includes(k) ? -hiOf(k, b) : a}" max="${hiOf(k, b)}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="p-p${k.replace(/\W/g, '_')}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const sw = (k, label) => `<div class="seg"><span>${label}</span><div class="sw" style="background:none;padding:4px">${P.colors.map((c, i) => `<button data-slot="${k}" data-i="${i}" style="background:${c.hex};flex:none" aria-pressed="${get(k) === i}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('')}</div></div>`;
const pathOf = (a, s, y = -1) => a.map(p => 'M' + p.map(q => (q[0] * s).toFixed(2) + ' ' + (q[1] * s * y).toFixed(2)).join('L') + 'z').join('');
const thumbs = c => `<div class="shp">${Object.keys(COIN_SHAPES).map(n => `<button data-shape="${n}" aria-pressed="${c === n}" aria-label="${n}" title="${n}">${G ? `<svg viewBox="-52 -52 104 104"><path fill-rule="evenodd" d="${pathOf(G.builtin(n).all, 100)}"/></svg>` : ''}</button>`).join('')}</div>`;
const label = (o, v) => (o.find(q => q[0] === v) || ['', ''])[1];
const MODE_HELP = {light: 'See-through filament from the back to the front, so light from behind shines through it. Use a translucent filament for its colour.',
  flush: 'Its own colour, level with the surface.', raise: 'Stands out from the front.', engrave: 'Cut into the front.', hole: 'Cut right through.'};

function editor() {
  const q = cur(); if (!q) return help('Pick a layer, or add one. You can also drag layers in the Front view.', 1);
  const k = q.kind, G3 = {}; let h = '';
  if (k === 'shape') h += thumbs(q.shape);
  if (k === 'svg') { h += `<button class="wide full" data-act="svg-replace">Replace SVG file</button>`;
    if (q.svg && q.svg.layers.length > 1) h += `<label class="pick"><span>Colours of the drawing</span><select id="p-only"><option value="-1">All of it</option>${q.svg.layers.map((l, i) => `<option value="${i}" ${q.only === i ? 'selected' : ''}>Only colour ${i + 1} (${l.color})</option>`).join('')}</select></label><button class="wide full" data-act="split">One layer per colour</button>` }
  if (k === 'text') h += `<label class="pick"><span>Text</span><input class="txt" id="p-text" data-p="#text" maxlength="60" value="${esc(q.text)}"></label>` + pick('#font', 'Font', [['Grotesk', 'Familjen Grotesk'], ['Cinzel', 'Cinzel'], ['Pirata', 'Pirata One']])
    + seg('#arc', 'Curve', [['none', 'Straight'], ['top', 'Over the top'], ['bottom', 'Under the bottom']]) + (q.arc === 'none' ? '' : sl('#arcR')) + sl('#space');
  if (k === 'pattern') h += pick('#pat', 'Pattern', PATS) + (q.pat === 'rays' ? sl('#count', 'Rays') : sl('#gap') + sl('#line')) + (['rays', 'rings'].includes(q.pat) ? '' : sl('#rot'));
  if (k === 'football') h += seg('#part', 'Draws', [['groove', 'Grooves'], ['pent', 'Pentagons'], ['hex', 'Hexagons']]) + seg('#centre', 'In the middle', [['pent', 'Pentagon'], ['hex', 'Hexagon']])
    + sl('#groove') + sl('#ballR') + sl('#rot') + help('The pattern of a ball seen from straight above. Add it twice to colour the pentagons and cut the grooves.');
  const free = ['shape', 'svg', 'text'].includes(k);
  if (free) h += sl('#size', k === 'text' ? 'Letter height' : '') + sl('#grow');
  G3.design = h;
  if (free) G3.place = sl('#x') + sl('#y') + sl('#rot') + chk('#flip', 'Mirror') + sl('#rep') + (q.rep > 1 ? sl('#repR') : '');
  h = seg('#mode', 'How it is made', MODES) + help(MODE_HELP[q.mode]);
  if (!['engrave', 'hole'].includes(q.mode)) h += sw('#slot', q.mode === 'light' ? 'Light filament' : 'Colour');
  if (q.mode === 'raise') h += sl('#h'); if (['flush', 'engrave'].includes(q.mode)) h += sl('#d');
  G3.depth = h;
  const T = [['design', 'Design'], ['place', 'Place'], ['depth', 'Colour and depth']].filter(t => G3[t[0]]); if (!G3[edTab]) edTab = 'design';
  if (Panels.n > 2) return `<div class="ed">${T.map(([t, l]) => `<h3>${l}</h3>${G3[t]}`).join('')}</div>`;
  return `<div class="ed"><div class="seg"><div>${T.map(([t, l]) => `<button data-ed="${t}" aria-pressed="${edTab === t}">${l}</button>`).join('')}</div></div>${G3[edTab]}</div>`
}
const layers = w => { const L = P[w], adds = [['shape', 'Shape'], ['svg', 'SVG file'], ['text', 'Text'], ['pattern', 'Pattern'], ...(w === 'frm' ? [['football', 'Football']] : [])];
  return `<ul class="lay">${L.map((q, i) => [q, i]).reverse().map(([q, i]) => `<li class="${q.id === sel && which === w ? 'sel' : ''}"><button class="nm ${q.hide ? 'off' : ''}" data-sel="${q.id}" data-w="${w}"><i style="background:${['engrave', 'hole'].includes(q.mode) ? 'transparent' : P.colors[q.slot].hex}"></i>${esc(q.name)}<small style="margin-left:auto;color:var(--mut)">${label(MODES, q.mode)}</small></button>${q.id === sel && which === w ? `<div class="act"><button data-up="${i + 1}" ${i + 1 < L.length ? '' : 'disabled'} title="Bring forward">↑</button><button data-up="${i}" ${i ? '' : 'disabled'} title="Send back">↓</button><button data-hide="${i}">${q.hide ? 'Show' : 'Hide'}</button><button data-dup="${i}">Copy</button><button data-del="${i}">Delete</button></div>` : ''}</li>`).join('')}</ul>`
    + (L.length > 1 ? help('The first layer in the list is on top.') : '') + `<div class="add">${adds.map(([k, l]) => `<button data-add="${k}" data-w="${w}">+ ${l}</button>`).join('')}</div>` + (which === w ? editor() : '') };
const outlineCtl = (f) => { const s = f ? 'fShape' : 'shape', W = f ? 'fw' : 'w', Hh = f ? 'fh' : 'h', lock = f ? 'fLock' : 'lock', own = f ? 'fOwn' : 'own';
  return pick(s, 'Shape', SHAPES) + (P[s] === 'own' ? `<button class="wide full" data-act="${f ? 'fown' : 'own'}">${P[own] ? 'Replace outline SVG' : 'Choose outline SVG'}</button>` : '')
    + sl(W, P[s] === 'round' ? 'Diameter' : '') + (P[s] === 'round' ? '' : chk(lock, 'Same width and height') + (P[lock] ? '' : sl(Hh)) + sl(f ? 'fSoft' : 'soft')) };
const FRAMES = [['ring', 'Ring with lip'], ['open', 'Open ring'], ['tray', 'Tray with back'], ['none', 'No frame']];
const FRAME_HELP = {ring: 'The insert goes in from the back and rests against a lip at the front. The frame prints face down, with nothing hanging in the air.',
  open: 'A ring the insert snaps into from either side. Its front can sit flush with the frame.', tray: 'A back plate with windows behind the light layers. The insert snaps in from the front. Prints back down.',
  none: 'Only the insert, for example to stick on a window.'};
const secs = [
  ['start', 'Start', () => `<div class="pre">${Object.keys(PRE).map((k, i) => `<button data-pre="${k}"><span id="p-ic${i}">${ICON[k] || ''}</span>${k}</button>`).join('')}</div>`, () => ''],
  ['insert', 'Insert', () => outlineCtl(false) + sl('t') + help('The insert carries the main motif. Print as many as you like and swap them in the same frame.'), () => `${P.w}${P.shape === 'round' ? '' : ' × ' + P.h} mm, ${P.t} thick`],
  ['ins', 'Insert layers', () => layers('ins'), () => `${P.ins.length} layer${P.ins.length === 1 ? '' : 's'}`],
  ['light', 'Light', () => sw('slotB', 'Blocking colour') + sl('backT') + help('A dark layer over the whole back, so light only comes through the light layers. 0.6 mm (3 layers) is usually enough.')
    + sl('edgeW') + chk('edgeFront', 'Show the edge on the front') + help('A dark wall round each light layer stops light from spreading sideways into the colour next to it.')
    + sl('lightT') + help('0 means the light filament goes all the way through. A thinner light layer leaves an open pocket behind it, which glows brighter.')
    + `<p class="sub line">Light channels</p>` + seg('chan', '', [['none', 'None'], ['open', 'Open grooves'], ['light', 'Light filament']])
    + (P.chan === 'none' ? help('Channels on the back of the insert carry light in from its edge, for LEDs round the side.') : sl('chanN') + sl('chanW') + sl('chanD') + sl('chanIn') + (P.frame === 'none' ? '' : chk('fChan', 'Continue them through the frame'))),
    () => `${P.backT ? P.backT + ' mm backing' : 'No backing'}${P.chan === 'none' ? '' : ', channels'}`],
  ['frame', 'Frame', () => seg('frame', '', FRAMES) + help(FRAME_HELP[P.frame], 1) + (P.frame === 'none' ? '' : outlineCtl(true)
    + (P.frame === 'ring' ? sl('lipW') + sl('lipT') : '') + (P.frame === 'tray' ? sl('plateT') + seg('win', 'Windows in the back', [['logo', 'Behind the light'], ['big', 'One big window'], ['none', 'None']]) + (P.win === 'big' ? sl('winM') : '') : '')
    + (P.frame === 'ring' ? '' : sl('rec')) + sl('behind') + help('Extra depth behind the insert, for LED strips or to stand off the wall.')
    + `<p class="sub line">Halo</p>` + sl('halo') + (P.halo > 0 ? sl('haloN') + sl('haloB') + help('A gap right round the insert lets light out as a ring. Bridges hold the frame together and keep the insert centred; the snap keys sit on them.') : help('Set a gap to let a ring of light out round the insert.'))),
    () => P.frame === 'none' ? 'None' : `${label(FRAMES, P.frame)}, ${P.fw}${P.fShape === 'round' ? '' : ' × ' + P.fh} mm`],
  ['frm', 'Frame layers', () => layers('frm'), () => `${P.frm.length} layer${P.frm.length === 1 ? '' : 's'}`, () => P.frame !== 'none'],
  ['colours', 'Colours', () => sw('slot', 'Insert front') + (P.frame === 'none' ? '' : sw('fSlot', 'Frame'))
    + `<p class="sub">Filaments in this plaque</p><ul class="fils">${P.colors.map((c, i) => `<li class="${i === colSel ? 'sel' : ''}"><button data-cs="${i}" aria-expanded="${i === colSel}"><i style="background:${c.hex}"></i><b>${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${i === colSel ? `<div class="slot"><input type="color" data-col="${i}" value="${c.hex}" aria-label="Colour ${i + 1}"><input class="txt" data-cname="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of colour ${i + 1}"><select class="txt fin" data-cfin="${i}" aria-label="Finish of colour ${i + 1}">${Finish.options(c.finish)}</select><button class="wide" data-fil="${i}">From my library</button></div>` : ''}</li>`).join('')}</ul><div class="add">${P.colors.length < 8 ? '<button data-act="cadd">+ Colour</button>' : ''}${P.colors.length > 2 ? '<button data-act="cdel">Remove last</button>' : ''}<button data-act="fsave">Save to my library</button></div>`,
    () => P.colors.map(c => `<i style="background:${c.hex}"></i>`).join('')],
  ['fit', 'Fit and keys', () => P.frame === 'none' ? help('There is no frame, so there is nothing to fit.', 1) : sl('clr') + help('The gap on every side between the insert and the frame.')
    + seg('sk', 'Snap keys', [['line', 'Snap line'], ['nubs', 'Snap nubs'], ['none', 'None']]) + (P.sk === 'none' ? '' : sl('skP') + sl('skH') + (P.sk === 'nubs' && !(P.halo > 0) ? sl('skN') + sl('skW') : '')
    + help(`A ridge on the frame clicks into a groove round the insert. It bites by ${Math.max(0, P.skP - P.clr).toFixed(2)} mm.${P.halo > 0 ? ' With a halo, the keys sit on the bridges.' : ''}`, 1)),
    () => P.frame === 'none' ? '' : `${P.clr} mm, ${label([['line', 'snap line'], ['nubs', 'nubs'], ['none', 'no keys']], P.sk)}`],
  ['printer', 'Printer', () => sl('layer') + seg('insDown', 'Insert against the plate', [['front', 'Front'], ['back', 'Back']]) + help('Front down gives a smooth face, or the texture of your build plate.') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`]];
const COLS = {1: [['start', 'insert', 'ins', 'light', 'frame', 'frm', 'colours', 'fit', 'printer']], 2: [['start', 'insert', 'ins', 'light'], ['frame', 'frm', 'colours', 'fit', 'printer']],
  3: [['start', 'insert', 'light', 'colours'], ['ins', 'frm'], ['frame', 'fit', 'printer']]};
const opens = Panels.open('plaque-maker-open', ['start', 'insert', 'ins', 'frame', 'frm']); opens.watch(root);
const ICON = {};
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('p-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).filter(s => !s[4] || s[4]()).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('p-undo').disabled = !hist.length; $('p-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(120, X && X.ms > 300 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); which = 'ins'; sel = P.ins[0]?.id || null; hard() };

/* ---------- editing ---------- */
const sync = k => { if (k === 'w' && (P.lock || P.shape === 'round')) P.h = P.w; if (k === 'fw' && (P.fLock || P.fShape === 'round')) P.fh = P.fw };
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[t.dataset.col].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[t.dataset.cname].name = t.value || 'Colour'; later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  if (k === '#text') { set(k, t.value); kick(); later(); return }
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); sync(k); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel();
  if (t.dataset.cfin) { P.colors[t.dataset.cfin].finish = t.value; paint(); commit(); return }
  if (t.id === 'p-only') { cur().only = +t.value; return hard() }
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); if (k === 'shape' || k === 'fShape') { if (t.value === 'round') sync(k === 'shape' ? 'w' : 'fw'); if (t.value === 'own' && !P[k === 'shape' ? 'own' : 'fOwn']) { svgFor = k === 'shape' ? 'own' : 'fown'; $('p-svg').click() } } hard() }
  else if (t.type === 'checkbox') { set(k, t.checked); sync(k === 'lock' ? 'w' : k === 'fLock' ? 'fw' : k); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) { set(k, Math.min(r[2], Math.max(r[1], v))); sync(k) } if (t.type === 'number' || ['#rep', 'clr', 'skP', 'halo', 'chan'].includes(k)) { panel(); kick() } later() } });
let svgFor = 'add', svgW = 'ins';
const near = h => { const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), a = rgb(h); let b = 0, m = 1e9; P.colors.forEach((c, i) => { const d = rgb(c.hex).reduce((s, v, j) => s + (v - a[j]) ** 2, 0); if (d < m) { m = d; b = i } }); return b };
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.ed) { edTab = d.ed; return panel() }
  if (d.cs) { colSel = +d.cs === colSel ? -1 : +d.cs; return panel() }
  if (d.seg) { set(d.seg, d.seg === 'insDown' || isNaN(+d.val) ? d.val : +d.val); if (d.seg === '#mode') { const q = cur(); if (q.mode === 'light') q.slot = P.glow } return hard() }
  if (d.slot) { set(d.slot, +d.i); return hard() }
  if (d.sel) { which = d.w; sel = d.sel; panel(); return draw2d() }
  const L = P[which];
  if (d.shape) { const q = cur(); if (COIN_SHAPES[q.name] || q.name === 'Shape') q.name = d.shape; q.shape = d.shape; return hard() }
  if (d.up) { const i = +d.up; if (i) [L[i - 1], L[i]] = [L[i], L[i - 1]]; return hard() }
  if (d.hide) { L[d.hide].hide = !L[d.hide].hide; return hard() }
  if (d.dup) { const n = it({...L[d.dup]}); L.splice(+d.dup + 1, 0, n); sel = n.id; return hard() }
  if (d.del) { L.splice(+d.del, 1); if (!cur()) sel = L[0]?.id || null; return hard() }
  if (d.add) { which = d.w; if (d.add === 'svg') { svgFor = 'add'; svgW = d.w; return $('p-svg').click() }
    const m = which === 'ins' ? Math.min(P.w, P.h) : Math.min(P.fw, P.fh), band = (Math.min(P.fw, P.fh) - Math.min(P.w, P.h)) / 2, mid = (Math.min(P.fw, P.fh) + Math.min(P.w, P.h)) / 4;
    const n = it({shape: {name: 'Star', size: +(which === 'ins' ? m * .4 : band * .6).toFixed(1), y: which === 'ins' ? 0 : +mid.toFixed(1)},
      text: {kind: 'text', name: 'Text', size: +(which === 'ins' ? m * .1 : band * .45).toFixed(1), arc: which === 'ins' ? 'none' : 'top', arcR: +(which === 'ins' ? m * .35 : mid).toFixed(1)},
      pattern: {kind: 'pattern', name: 'Pattern', mode: 'engrave', d: .4}, football: {kind: 'football', name: 'Football', mode: 'engrave', d: .6}}[d.add]);
    L.push(n); sel = n.id; return hard() }
  if (d.fil) return Filaments.pick(f => { P.colors[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), colors: P.colors, bedX: P.bedX, bedY: P.bedY, layer: P.layer, clr: P.clr});
  switch (d.act) {
    case 'fsave': return void Filaments.addAll(P.colors).then(n => say(n ? `Added ${n} to your library` : 'They are already in your library')).catch(x => say(Filaments.why(x)));
    case 'cadd': colSel = P.colors.length; P.colors.push({name: 'Colour ' + (P.colors.length + 1), hex: '#3c6fd1', finish: 'basic'}); return hard();
    case 'cdel': { const n = P.colors.length - 1; P.colors.pop(); const f = v => Math.min(v, n - 1); for (const k of ['slot', 'slotB', 'glow', 'fSlot']) P[k] = f(P[k]); [...P.ins, ...P.frm].forEach(q => q.slot = f(q.slot)); return hard() }
    case 'own': svgFor = 'own'; return $('p-svg').click();
    case 'fown': svgFor = 'fown'; return $('p-svg').click();
    case 'svg-replace': svgFor = 'replace'; return $('p-svg').click();
    case 'file-save': return save(base() + '.json', strip(P));
    case 'file-open': return $('p-file').click();
    case 'split': { const q = cur(), i = L.indexOf(q), n = q.svg.layers.map((l, j) => it({...q, only: j, name: `${q.name} ${j + 1}`.slice(0, 60), slot: near(l.color)})); L.splice(i, 1, ...n); sel = n[0].id; return hard() }
  } });
$('p-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!G) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? G.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text into outlines and try again.');
  const nm = f.name.replace(/\.svg$/i, '').slice(0, 40) || 'Drawing';
  if (svgFor === 'own' || svgFor === 'fown') { const f2 = svgFor === 'fown', m = f2 ? Math.max(P.fw, P.fh) : Math.max(P.w, P.h);
    P[f2 ? 'fOwn' : 'own'] = s; P[f2 ? 'fShape' : 'shape'] = 'own'; P[f2 ? 'fLock' : 'lock'] = false; P[f2 ? 'fw' : 'w'] = +(m * s.w).toFixed(1); P[f2 ? 'fh' : 'h'] = +(m * s.h).toFixed(1) }
  else if (svgFor === 'replace' && cur()) Object.assign(cur(), {svg: s, only: -1, name: nm});
  else { which = svgW; const m = which === 'ins' ? Math.min(P.w, P.h) * .6 : (Math.min(P.fw, P.fh) - Math.min(P.w, P.h)) / 2 * .7;
    const n = it({kind: 'svg', svg: s, name: nm, size: +m.toFixed(1), mode: which === 'ins' ? 'light' : 'flush', slot: which === 'ins' ? P.glow : 3 % P.colors.length}); P[which].push(n); sel = n.id }
  say(`Added ${nm}${s.layers.length > 1 ? `, with ${s.layers.length} colours` : ''}`); hard() };
ArtLib.target('plaques', 'Plaques', 'Adds it as a shape on the plaque insert', (s, n) => { svgFor = 'add'; svgW = 'ins'; which = 'ins'; ArtLib.feed($('p-svg'), s, n) });
const goto = s => { last = s; P = clean(JSON.parse(s)); if (!cur()) { which = 'ins'; sel = P.ins[0]?.id || null } try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('p-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 6000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(), gI = new THREE.Group(), gF = new THREE.Group(); all.add(gI, gF); scene.add(all);
const lamp = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({color: 0xfff1c4})); lamp.visible = false; all.add(lamp);
let yaw = .25, pit = 1.05, zoom = 1, raf = 0, an = 0, junk = [], mats = [];
function scene3() {
  gI.clear(); gF.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  for (const p of X.parts) for (const b of p.bodies) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.tris, 3)); g.computeVertexNormals(); const l = new THREE.EdgesGeometry(g, 28);
    const m = new THREE.MeshStandardMaterial({roughness: .45, metalness: .1, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}), k = new THREE.LineBasicMaterial({color: 0x15171a, transparent: true, opacity: .25});
    mats.push([b.slot, m, k]); junk.push(g, l, m, k); (p.key === 'ins' ? gI : gF).add(new THREE.Mesh(g, m), new THREE.LineSegments(l, k)) }
  place3(); tint() }
function place3() { const ip = X.parts.find(p => p.key === 'ins'); gI.position.z = !apart ? X.zI0 : P.frame === 'ring' ? -X.T - 30 : X.ft + 30;
  all.position.z = -(apart ? (P.frame === 'ring' ? -X.T - 30 + X.ft : X.ft + 30 + X.T) : X.ft) / 2;
  const r = Math.max(P.w, P.h) / 2 + Math.max(0, P.halo) + 2; lamp.scale.set(r, r, 1); lamp.position.z = -.6 - (P.behind || 0) * 0 }
const tint = () => { const glow = new Set(X ? X.glow : []);
  hemi.intensity = lit ? .25 : 1.3; key1.intensity = lit ? .5 : 2.5; key2.intensity = lit ? .2 : .9; lamp.visible = lit && P.frame !== 'tray' || lit && P.win !== 'none' || lit && P.halo > 0;
  mats.forEach(([s, m, k]) => { const c = P.colors[s] || P.colors[0], g = lit && glow.has(s);
    m.color.set(c.hex); Finish.apply(m, c.finish, [.45, .1, 0]); if (lit && !g) m.color.multiplyScalar(.35);
    m.emissive.set(g ? c.hex : '#000000'); m.emissiveIntensity = g ? 1.1 : 0; k.opacity = lit ? .08 : .25 }) };
function render() { raf = 0; if (!ren || !X) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(X.W, X.H) / 2 * (apart ? 1.25 : .86), f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, Math.sin(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(lit ? 0x05071c : 0x000000, lit ? 1 : 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
function turnTo(b) { cancelAnimationFrame(an); const y0 = yaw, p0 = pit, p1 = (b ? -1 : 1) * Math.max(.6, Math.abs(pit)), t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const go = t => { const k = still ? 1 : Math.min(1, (t - t0) / 700), e = k * k * (3 - 2 * k); pit = p0 + (p1 - p0) * e; ask(); if (k < 1) an = requestAnimationFrame(go) }; an = requestAnimationFrame(go) }
$('p-flip').onclick = () => turnTo(pit > 0);
$('p-apart').onclick = () => { apart = !apart; $('p-apart').textContent = apart ? 'Put together' : 'Take apart'; if (X) { place3(); ask() } };
$('p-lit').onchange = e => { lit = e.target.checked; tint(); draw2d(); ask() };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; cancelAnimationFrame(an); pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }

/* ---------- 2D ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), col = i => (P.colors[i] || P.colors[0]).hex, shade = (h, k) => `rgb(${rgb(h).map(v => Math.round(Math.min(255, v * k)))})`;
function faceSvg(D, w, h, mini, big) {
  if (!D) return ''; const pad = mini ? 3 : big ? 46 : 28, s = Math.min((w - 2 * pad) / D.W, (h - 2 * pad) / D.H), glow = new Set(D.glow); let o = '';
  for (const p of [...D.parts].sort((a, b) => a.key === 'ins' ? -1 : 1)) {
    const baseSlot = p.key === 'ins' ? P.slot : P.fSlot;
    for (const v of p.vis) {
      let c = v.mode === 'halo' ? (lit ? '#fff1c4' : '#101113') : v.mode === 'hole' ? (lit ? '#fff1c4' : 'var(--v1)') : v.mode === 'engrave' ? shade(col(baseSlot), .66) : col(v.slot);
      if (lit && !['halo', 'hole'].includes(v.mode)) c = glow.has(v.slot) && v.mode === 'light' ? col(v.slot) : shade(col(v.mode === 'engrave' ? baseSlot : v.slot), v.mode === 'engrave' ? .2 : .3);
      const on = v.id && v.id === sel && big;
      o += `<path ${v.id && !mini ? `data-id="${v.id}" class="${['pattern', 'football'].includes(v.kind) ? '' : 'drag'}"` : ''} fill="${c}" fill-rule="evenodd" stroke="${on ? 'var(--sel)' : 'var(--edge)'}" stroke-width="${mini ? 0 : on ? 2 : v.mode === 'raise' ? 1.1 : .5}" d="${pathOf(v.polys, s)}"${lit && v.mode === 'light' ? ' style="filter:drop-shadow(0 0 4px ' + col(v.slot) + ')"' : ''}/>` } }
  if (!mini) { const y = D.H / 2 * s + (big ? 18 : 9), x = D.W / 2 * s; o += `<path stroke="var(--dim)" d="M${-x} ${y}H${x}M${-x} ${y - 4}v8M${x} ${y - 4}v8"/><text y="${y + 14}" text-anchor="middle">${+D.W.toFixed(1)} mm</text>` }
  return o }
function face(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const big = el.parentNode.classList.contains('on'), pad = big ? 46 : 28;
  el._s = Math.min((w - 2 * pad) / X.W, (h - 2 * pad) / X.H); el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = faceSvg(X, w, h, false, big) }
{ const el = $('p-gface'); let g = null;
  el.addEventListener('pointerdown', e => { if (!el.parentNode.classList.contains('on')) return; const t = e.target.dataset.id; if (!t) return;
    which = P.ins.some(q => q.id === t) ? 'ins' : 'frm'; sel = t; panel(); const q = cur(); g = {x: e.clientX, y: e.clientY, ox: q.x, oy: q.y, q}; el.setPointerCapture(e.pointerId); draw2d() });
  el.addEventListener('pointermove', e => { if (!g || ['pattern', 'football'].includes(g.q.kind)) return; const f = v => Math.round(v * 10) / 10, snp = v => Math.abs(v) < .6 ? 0 : v, c = (v, k) => Math.min(R[k][2], Math.max(R[k][1], v));
    g.q.x = c(snp(f(g.ox + (e.clientX - g.x) / el._s)), '#x'); g.q.y = c(snp(f(g.oy - (e.clientY - g.y) / el._s)), '#y'); g.m = 1; kick() });
  const end = () => { if (g && g.m) { panel(); commit() } g = null }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end) }
function section(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const big = el.parentNode.classList.contains('on');
  let z0 = 1e9, z1 = -1e9; X.sec.forEach(b => b.polys.forEach(p => p.forEach(q => { z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]) }))); if (z0 > z1) { z0 = 0; z1 = X.ft }
  const pad = big ? 30 : 10, top = big ? 46 : 26, low = big ? 60 : 24, sx = (w - 2 * pad) / X.W, sy = Math.min(sx * (big ? 6 : 4), (h - top - low) / (z1 - z0)), cx = w / 2, yb = top + (h - top - low + (z1 - z0) * sy) / 2; let o = '';
  for (const b of X.sec) o += `<path fill="${col(b.slot)}" stroke="var(--edge)" stroke-width=".6" fill-rule="evenodd" d="${b.polys.map(p => 'M' + p.map(q => (cx + q[0] * sx).toFixed(1) + ' ' + (yb - (q[1] - z0) * sy).toFixed(1)).join('L') + 'z').join('')}"/>`;
  if (big) o += `<text x="${cx}" y="24" text-anchor="middle">${P.cutY ? `Cut ${Math.abs(P.cutY)} mm ${P.cutY > 0 ? 'above' : 'below'} the middle` : 'Cut through the middle'}, height stretched ${(sy / sx).toFixed(1)} times. Front at the top.</text>`;
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = o }
function plates(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const n = X.plates, g = 14; let best = [0, 1];
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min((w - g * (c + 1)) / (c * P.bedX), (h - 30 - (g + 16) * r) / (r * P.bedY)); if (s > best[0]) best = [s, c] }
  const [s, c] = best, ox = (w - c * P.bedX * s - (c - 1) * g) / 2; let o = '';
  X.parts.forEach((p, i) => { const bx = ox + (i % c) * (P.bedX * s + g) + P.bedX * s / 2, by = 30 + Math.floor(i / c) * (P.bedY * s + g + 16) + P.bedY * s / 2;
    o += `<rect x="${bx - P.bedX * s / 2}" y="${by - P.bedY * s / 2}" width="${P.bedX * s}" height="${P.bedY * s}" rx="4" fill="var(--plate)"/><text x="${bx - P.bedX * s / 2}" y="${by + P.bedY * s / 2 + 14}">${p.name}${el.parentNode.classList.contains('on') ? `, ${p.down} down` : ''}</text>`;
    o += `<g transform="translate(${bx} ${by})${p.down === 'front' ? ' scale(1 -1)' : ''}">${p.vis.filter(v => !['engrave', 'halo'].includes(v.mode)).map(v => `<path fill="${v.mode === 'hole' ? 'var(--plate)' : col(v.slot)}" fill-rule="evenodd" d="${pathOf(v.polys, s)}"/>`).join('')}</g>` });
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (!X || root.hidden) return; face($('p-gface')); section($('p-gsec')); plates($('p-gplate')) }
const paint = () => { tint(); draw2d(); ask() }; new ResizeObserver(() => { draw2d(); render() }).observe($('p-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });

/* ---------- build ---------- */
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); $('p-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0; scene3(); draw2d(); render();
  $('p-st').textContent = `${X.parts.map(p => p.name.toLowerCase()).join(' and ').replace(/^./, c => c.toUpperCase())}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('plaques');
  sums(); const n = $('p-notes'); n.textContent = ''; X.notes.forEach(t => { const l = document.createElement('li'); l.textContent = t; n.append(l) });
  const cy = $('p-cuty'); cy.min = -Math.floor(X.H / 2); cy.max = Math.floor(X.H / 2); cy.value = P.cutY;
  const w = $('p-which'), o = w.value; w.innerHTML = (X.plates > 1 ? '<option value="-1">Both parts</option>' : '') + X.parts.map((p, i) => `<option value="${i}">${p.name}</option>`).join(''); if ([...w.options].some(q => q.value === o)) w.value = o }
$('p-cuty').oninput = e => { P.cutY = +e.target.value; kick(); later() };
function presetIcons() { const keys = Object.keys(PRE); let i = 0;
  const next = () => { if (i >= keys.length) return; const p = P; try { P = clean({...DEF(), ...PRE[keys[i]]()}); const D = G.build(P); ICON[keys[i]] = `<svg viewBox="-46 -46 92 92" aria-hidden="true">${faceSvg(D, 92, 92, true)}</svg>`; const e = $('p-ic' + i); if (e) e.innerHTML = ICON[keys[i]] } catch (e) { console.error(e) } P = p; i++; setTimeout(next, 20) }; next() }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('p-mf3').hidden = false;
const say = t => $('p-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `plaque-${Math.round(P.frame === 'none' ? P.w : P.fw)}mm`;
// a part turned the way it prints, centred on the bed, one entry per colour
function onPlate(i) { const p = X.parts[i], flip = p.down === 'front', t = p.top, cx = (p.bb.min[0] + p.bb.max[0]) / 2, cy = (p.bb.min[1] + p.bb.max[1]) / 2;
  return p.bodies.map(b => { const o = new Float32Array(b.tris.length);
    for (let j = 0; j < o.length; j += 3) { o[j] = b.tris[j] - cx; o[j + 1] = flip ? cy - b.tris[j + 1] : b.tris[j + 1] - cy; o[j + 2] = flip ? t - b.tris[j + 2] : b.tris[j + 2] }
    return {slot: b.slot, name: ascii(P.colors[b.slot].name), rgb: rgb(P.colors[b.slot].hex).map(v => v / 255), tris: o, list: [o]} }) }
function out(ext) { clearTimeout(tm); rebuild(); if (!X) return; const i = +$('p-which').value, ps = i < 0 ? X.parts.map((_, j) => j) : [i], files = [];
  for (const j of ps) { const L = onPlate(j), b = `${base()}-${X.parts[j].key === 'ins' ? 'insert' : 'frame'}`;
    if (ext === 'stl') L.forEach((c, k) => files.push({name: `${b}${L.length > 1 ? `-${String(k + 1).padStart(2, '0')}-${c.name}` : ''}.stl`, data: SG.stl([c])}));
    else if (ext === 'step') files.push({name: b + '.step', data: SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), X.parts[j].name, .06, .9999999, 2e-4)});
    else files.push({name: b + '.3mf', data: SG.mf3(L, [P.bedX, P.bedY])}) }
  if (files.length === 1) save(files[0].name, files[0].data); else save(`${base()}-${ext}.zip`, SG.zip(files)) }
$('p-stl').onclick = () => out('stl'); $('p-step').onclick = () => out('step'); $('p-mf3').onclick = () => out('3mf');
$('p-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || !Array.isArray(o.ins)) throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a plaque design.') } };

panel();
Shell.add('plaques', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('p-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() }, home() { cancelAnimationFrame(an); yaw = .25; pit = 1.05; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); const CG = CoinGeom(THREE, w, SG.getTris); G = PlaqueGeom(THREE, w, CG, SG.getTris); panel(); rebuild(); presetIcons() })
  .catch(e => { console.error(e); $('p-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__plaque = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE),
  out: (ext, i) => { const L = onPlate(i); return ext === 'stl' ? L.map(c => [c.name, [...SG.stl([c])]]) : SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'p', .06, .9999999, 2e-4) },
  get X() { return X }, get P() { return P }, light: v => { lit = v; $('p-lit').checked = v; tint(); draw2d(); ask() }, apart: () => $('p-apart').click(), view: focusView};
}
