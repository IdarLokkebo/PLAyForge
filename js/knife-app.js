/* Knife maker: controls, views and export. Handles, scabbards and quick fit-test prints. */
{
const $ = id => document.getElementById(id), root = $('tool-knives'), LS = 'knife-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design, and the styles ---------- */
const DEF = () => { const d = KNIFE_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const STY = {
  simplistic: ['Simplistic', {grip: {len: 105, hButt: 26, hMid: 28, hFront: 28, wButt: 20, wMid: 22, wFront: 20, midAt: .5, sq: 2.4, curve: 0}, pommel: {type: 'round', size: 8}, rings: {front: 0, butt: 0}, fingers: {n: 0}, deco: {preset: 'none'}}],
  comfort: ['Comfort', {grip: {len: 112, hButt: 28, hMid: 36, hFront: 30, wButt: 24, wMid: 28, wFront: 22, midAt: .5, sq: 2.2, curve: 0}, pommel: {type: 'round', size: 14}, rings: {front: 0, butt: 0}, fingers: {n: 0}, deco: {preset: 'none'}}],
  tactical: ['Tactical', {grip: {len: 120, hButt: 30, hMid: 32, hFront: 32, wButt: 24, wMid: 24, wFront: 22, midAt: .5, sq: 4.5, curve: 0}, pommel: {type: 'none', size: 6}, rings: {front: 0, butt: 0}, fingers: {n: 3, depth: 4, pitch: 22, start: .4}, deco: {preset: 'ridges', mode: 'engrave', depth: .8, size: 20, gap: 4, lw: 1.4, from: .15, to: .85}}],
  nordic: ['Nordic', {grip: {len: 110, hButt: 26, hMid: 30, hFront: 28, wButt: 22, wMid: 24, wFront: 22, midAt: .5, sq: 3.2, curve: 0}, pommel: {type: 'round', size: 8}, rings: {front: 2, butt: 1, depth: .9, w: 1.8, gap: 4}, fingers: {n: 0}, deco: {preset: 'chevrons', mode: 'engrave', depth: .8, size: 14, gap: 7, lw: 1.6, from: .22, to: .78}}],
  viking: ['Viking', {grip: {len: 115, hButt: 27, hMid: 32, hFront: 30, wButt: 22, wMid: 25, wFront: 22, midAt: .5, sq: 3, curve: 0}, pommel: {type: 'ball', size: 10}, rings: {front: 2, butt: 2, depth: 1, w: 1.8, gap: 3.5}, fingers: {n: 0}, deco: {preset: 'diagonal', mode: 'engrave', depth: .9, size: 22, gap: 5, lw: 1.5, from: .2, to: .8}}],
  nouveau: ['Art nouveau', {grip: {len: 115, hButt: 32, hMid: 36, hFront: 32, wButt: 24, wMid: 26, wFront: 20, midAt: .4, sq: 2.4, curve: 4}, pommel: {type: 'round', size: 12}, rings: {front: 0, butt: 0}, fingers: {n: 0}, deco: {preset: 'vine', mode: 'inlay', depth: .8, size: 14, gap: 14, lw: 1.6, from: .12, to: .88}}],
  elvish: ['Elvish', {grip: {len: 118, hButt: 26, hMid: 30, hFront: 28, wButt: 18, wMid: 20, wFront: 17, midAt: .55, sq: 2.2, curve: 4}, pommel: {type: 'round', size: 12}, rings: {front: 0, butt: 0}, fingers: {n: 0}, deco: {preset: 'leaves', mode: 'inlay', depth: .8, size: 12, gap: 12, lw: 1.2, from: .12, to: .88}}]};
const merge = (a, b) => { const o = {...a}; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] ? {...a[k], ...b[k]} : b[k]; return o };
const DECOS = [['none', 'None'], ['chevrons', 'Chevrons'], ['dots', 'Dots'], ['diagonal', 'Rope twist'], ['ridges', 'Grip ridges'], ['lines', 'Lines'], ['vine', 'Vine'], ['braid', 'Braid'], ['leaves', 'Leaves'], ['svg', 'My own SVG art']];

/* [label, min, max, step, unit] */
const R = {'grip.len': ['Grip length', 40, 300, .5, 'mm'], 'grip.hButt': ['Height at the butt', 10, 70, .5, 'mm'], 'grip.hMid': ['Height at the widest', 10, 70, .5, 'mm'], 'grip.hFront': ['Height at the blade', 10, 70, .5, 'mm'],
  'grip.wButt': ['Thickness at the butt', 8, 60, .5, 'mm'], 'grip.wMid': ['Thickness at the widest', 8, 60, .5, 'mm'], 'grip.wFront': ['Thickness at the blade', 8, 60, .5, 'mm'], 'grip.midAt': ['Widest point', .15, .85, .01, 'of the grip'],
  'grip.sq': ['Squareness (2 = oval)', 2, 8, .1, ''], 'grip.curve': ['Curve of the grip', -20, 20, .5, 'mm'], 'pommel.size': ['Pommel size', 4, 40, .5, 'mm'],
  'rings.front': ['Rings by the blade', 0, 6, 1, ''], 'rings.butt': ['Rings by the butt', 0, 6, 1, ''], 'rings.depth': ['Ring depth', .3, 3, .1, 'mm'], 'rings.w': ['Ring width', .8, 5, .1, 'mm'], 'rings.gap': ['Gap between rings', 1.5, 12, .5, 'mm'],
  'fingers.n': ['Finger grooves', 0, 5, 1, ''], 'fingers.depth': ['Groove depth', 1, 10, .5, 'mm'], 'fingers.pitch': ['Distance between grooves', 10, 40, 1, 'mm'], 'fingers.start': ['First groove at', .1, .8, .01, 'of the grip'],
  'tang.len': ['Tang length', 20, 250, .5, 'mm'], 'tang.wBase': ['Width at the blade', 4, 60, .1, 'mm'], 'tang.wEnd': ['Width at the end', 3, 50, .1, 'mm'], 'tang.t': ['Thickness', 1, 12, .1, 'mm'], 'tang.y': ['Up – down in the grip', -15, 15, .5, 'mm'],
  'tang.clr': ['Clearance round the tang', 0, .8, .05, 'mm'], 'tang.svgW': ['Width (0 = keep the drawing\'s shape)', 0, 80, .5, 'mm'],
  'holes.x': ['Distance from the butt', 2, 300, .5, 'mm'], 'holes.y': ['Up – down', -30, 30, .5, 'mm'], 'holes.d': ['Hole size', 1.5, 12, .1, 'mm'], 'holes.head': ['Counterbore for the head (0 = none)', 0, 25, .5, 'mm'], 'holes.hd': ['Counterbore depth', .5, 8, .1, 'mm'],
  'deco.depth': ['Depth or height', .2, 3, .1, 'mm'], 'deco.from': ['Starts at', 0, 1, .01, 'of the grip'], 'deco.to': ['Ends at', 0, 1, .01, 'of the grip'], 'deco.size': ['Size of the pattern', 3, 40, .5, 'mm'], 'deco.gap': ['Spacing', 2, 40, .5, 'mm'], 'deco.lw': ['Line width', .6, 6, .1, 'mm'], 'deco.svgN': ['Copies of the art', 1, 12, 1, ''],
  'blade.len': ['Blade length', 40, 500, 1, 'mm'], 'blade.w': ['Blade width', 8, 80, .5, 'mm'], 'blade.t': ['Blade thickness', 1, 10, .1, 'mm'], 'blade.svgW': ['Width (0 = keep the drawing\'s shape)', 0, 120, .5, 'mm'],
  'scab.wall': ['Wall round the blade', 3, 14, .5, 'mm'], 'scab.top': ['Wall over the blade', 1.2, 8, .2, 'mm'], 'scab.clr': ['Clearance round the blade', 0, 1, .05, 'mm'], 'scab.round': ['Round the outer edge', 0, 4, .1, 'mm'], 'scab.mouthAt': ['Mouth starts this far along the blade', 0, 60, 1, 'mm'], 'scab.tipGap': ['Room beyond the tip', 0, 12, .5, 'mm'],
  'scab.n': ['Screws or pins', 1, 20, 1, ''], 'scab.d': ['Screw or pin size', 2, 6, .1, 'mm'], 'scab.pegH': ['Pin length', 1.5, 8, .5, 'mm'], 'scab.bW': ['Belt width', 15, 70, 1, 'mm'], 'scab.bT': ['Belt thickness', 2, 12, .5, 'mm'], 'scab.loopAt': ['Loop sits', .1, .9, .01, 'along the blade'],
  'front.angle': ['Angle of the joint', -60, 60, 1, '°'], 'front.curve': ['Curve of the joint', -25, 25, .5, 'mm'],
  'fit.layers': ['Layers in a test', 2, 12, 1, ''], 'fit.len': ['Blade tip length', 20, 150, 1, 'mm'], layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const E = {part: [['handle'], ['scabbard'], ['both']], print: [['model'], ['fit']], build: [['parts'], ['whole']], orient: [['up'], ['lie']], style: Object.keys(STY).map(k => [k]), 'pommel.type': [['none'], ['round'], ['ball'], ['flare']], 'tang.end': [['round'], ['flat']],
  'deco.preset': DECOS, 'deco.mode': [['engrave'], ['inlay'], ['raise']], 'blade.tip': [['drop'], ['straight'], ['clip'], ['spear']], 'scab.closure': [['screws'], ['pins'], ['glue']], 'scab.loop': [['tunnel'], ['none']]};

/* ---------- loading and checking designs ---------- */
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const drawing = s => { if (!s || !Array.isArray(s.layers)) return null; const all = polys(s.all); return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: s.layers.slice(0, 24).map(l => ({color: hx(l && l.color, '#000000'), polys: polys(l && l.polys)}))} : null };
const rk = k => k.replace(/\.\d+/g, '').replace(/^holes\./, 'holes.');
const val = (k, v, d, n) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { if (!Number.isFinite(v)) return d; const r = R[rk(k)]; v = r ? Math.min(r[2], Math.max(r[1], v)) : v; return /slot/i.test(k) ? Math.min(n - 1, Math.max(0, Math.round(v))) : v }
  if (typeof d === 'string') { const o = E[rk(k)]; if (o && !o.some(q => q[0] === v)) return d; return v.slice(0, 80) }
  return v };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {};
  const colors = Array.isArray(o.colors) && o.colors.length ? o.colors.slice(0, 8).map((q, i) => ({name: String(q && q.name || 'Colour ' + (i + 1)).slice(0, 24), hex: hx(q && q.hex, '#888888'), finish: Finish.clean(q && q.finish, q && q.name)})) : d.colors;
  const n = colors.length, p = {colors};
  for (const k in d) { if (['colors', 'holes'].includes(k)) continue;
    if (d[k] && typeof d[k] === 'object') { p[k] = {}; for (const s in d[k]) p[k][s] = s === 'svg' ? drawing(o[k] && o[k][s]) : val(k + '.' + s, o[k] && o[k][s], d[k][s], n) }
    else p[k] = val(k, o[k], d[k], n) }
  p.holes = (Array.isArray(o.holes) ? o.holes : d.holes).slice(0, 12).map(q => { const h = KNIFE_HOLE(), r = {}; for (const k in h) r[k] = val('holes.' + k, q && q[k], h[k], n); return r });
  if (p.deco.preset === 'svg' && !p.deco.svg) p.deco.preset = 'none';
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, SG = null, X = null, tm = 0, ht = 0, colSel = -1, hsel = 0, seeIn = false, apart = false, svgFor = 'tang';
const path = k => { const a = k.split('.'); let o = P; for (const s of a.slice(0, -1)) o = o && o[s]; return [o, a[a.length - 1]] };
const get = k => { const [o, n] = path(k); return o ? o[n] : 0 }, set = (k, v) => { const [o, n] = path(k); if (o) o[n] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[rk(k)], v = +(+get(k)).toFixed(3), id = 'k-' + k.replace(/\W/g, '-');
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="k-p${k.replace(/\W/g, '_')}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const sw = (k, label) => `<div class="seg"><span>${label}</span><div class="sw" style="background:none;padding:4px">${P.colors.map((c, i) => `<button data-slot="${k}" data-i="${i}" style="background:${c.hex};flex:none" aria-pressed="${get(k) === i}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('')}</div></div>`;
const svgBtn = (what, has) => `<div class="add"><button data-svg="${what}">${has ? 'Replace the SVG drawing' : 'Import an SVG drawing'}</button>${has ? `<button data-nosvg="${what}">Remove it</button>` : ''}</div>`;
const holeCard = () => { const h = P.holes[hsel]; if (!h) return help('No holes yet. Add one where a screw, pin or bolt goes through the tang.', 1); const i = hsel;
  return `<div class="ed"><h3>Hole ${i + 1}</h3>${sl(`holes.${i}.x`)}${sl(`holes.${i}.y`)}${sl(`holes.${i}.d`)}${sl(`holes.${i}.head`)}${h.head > h.d ? sl(`holes.${i}.hd`) : ''}<div class="add"><button data-hdel="${i}">Remove this hole</button></div></div>` };
const FILS = () => sw('slotH', 'Handle') + sw('slotD', 'Decoration, inlay and raised art') + sw('slotS', 'Scabbard and belt loop') + `<p class="sub">Filaments in this design</p><ul class="fils">${P.colors.map((c, i) => `<li class="${i === colSel ? 'sel' : ''}"><button data-cs="${i}" aria-expanded="${i === colSel}"><i style="background:${c.hex}"></i><b>${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${i === colSel ? `<div class="slot"><input type="color" data-col="${i}" value="${c.hex}" aria-label="Colour ${i + 1}"><input class="txt" data-cname="${i}" maxlength="24" value="${esc(c.name)}" aria-label="Name of colour ${i + 1}"><select class="txt fin" data-cfin="${i}" aria-label="Finish of colour ${i + 1}">${Finish.options(c.finish)}</select><button class="wide" data-fil="${i}">From my library</button></div>` : ''}</li>`).join('')}</ul><div class="add">${P.colors.length < 8 ? '<button data-act="cadd">+ Colour</button>' : ''}${P.colors.length > 2 ? '<button data-act="cdel">Remove last</button>' : ''}<button data-act="fsave">Save to my library</button></div>`;
const secs = [
  ['start', 'Start', () => seg('part', '', [['handle', 'Handle'], ['scabbard', 'Scabbard'], ['both', 'Both']]) + seg('print', 'Print', [['model', 'The model'], ['fit', 'Quick fit tests']])
    + help(P.print === 'fit' ? 'Thin prints of a few layers: the real tang in a hole, the blade in a slot, and a slice of the grip to hold. Check them against your real knife before you print the whole thing.' : 'Pick a style to start from. It sets the shape and the decoration, not the tang, blade or holes.', 1)
    + `<p class="sub">Style</p><div class="add">${Object.keys(STY).map(k => `<button data-sty="${k}" aria-pressed="${P.style === k}">${STY[k][0]}</button>`).join('')}</div>`, () => `${STY[P.style][0]}, ${P.part}`],
  ['measure', 'Measure your knife', () => `<p class="sub">Tang</p>` + sl('tang.len') + (P.tang.svg ? sl('tang.svgW') : sl('tang.wBase') + sl('tang.wEnd') + seg('tang.end', 'End of the tang', [['round', 'Round'], ['flat', 'Squared']])) + sl('tang.t') + sl('tang.y') + sl('tang.clr')
    + chk('tang.flip', 'Turn the SVG tang round') + svgBtn('tang', P.tang.svg) + help('Draw round the tang in an SVG, or measure it with callipers. The blade end of the tang is at the right, the tip of it at the left. The drawing is scaled to the length you give. The holes below line up with holes in the tang.')
    + `<p class="sub">Blade</p>` + seg('blade.tip', 'Tip', [['drop', 'Drop point'], ['straight', 'Straight back'], ['clip', 'Clip point'], ['spear', 'Spear']]) + sl('blade.len') + (P.blade.svg ? sl('blade.svgW') : sl('blade.w')) + sl('blade.t') + chk('blade.flip', 'Turn the SVG blade round') + svgBtn('blade', P.blade.svg)
    + help('The blade only shapes the scabbard and the fit tests. Draw the blade with the ricasso at the left and the tip at the right.'), () => `${P.tang.len} mm tang, ${P.blade.len} mm blade`],
  ['grip', 'Grip shape', () => sl('grip.len') + sl('grip.hButt') + sl('grip.hMid') + sl('grip.hFront') + sl('grip.wButt') + sl('grip.wMid') + sl('grip.wFront') + sl('grip.midAt') + sl('grip.sq') + sl('grip.curve')
    + seg('pommel.type', 'Butt end', [['none', 'Flat'], ['round', 'Rounded'], ['ball', 'Ball'], ['flare', 'Flared']]) + (P.pommel.type === 'none' ? '' : sl('pommel.size'))
    + `<p class="sub">Rings</p>` + sl('rings.front') + sl('rings.butt') + (P.rings.front + P.rings.butt ? sl('rings.depth') + sl('rings.w') + sl('rings.gap') : '')
    + `<p class="sub">Finger grooves</p>` + sl('fingers.n') + (P.fingers.n ? sl('fingers.depth') + sl('fingers.pitch') + sl('fingers.start') : ''), () => `${P.grip.len} × ${P.grip.hMid} × ${P.grip.wMid} mm`, () => P.part !== 'scabbard'],
  ['build', 'Build and tang holes', () => seg('build', '', [['parts', 'Two scales'], ['whole', 'One piece']]) + help(P.build === 'parts' ? 'Two halves, each with half of the tang slot. They sandwich the tang and are held by glue and bolts. They print flat side down.' : 'One handle with a slot for the tang, which is pushed in and glued. It prints standing on its butt, with the slot open at the top.', 1)
    + (P.build === 'whole' ? seg('orient', 'Prints', [['up', 'Standing on the butt'], ['lie', 'Lying on its side']]) : '') + `<p class="sub">Holes for screws, bolts and pins</p>`
    + `<div class="add">${P.holes.map((h, i) => `<button data-hsel="${i}" aria-pressed="${i === hsel}">${i + 1}: ${h.d} mm</button>`).join('')}${P.holes.length < 12 ? '<button data-hadd>+ Hole</button>' : ''}</div>` + holeCard()
    + help('You can also drag the holes in the Side view. Give a hole a counterbore for a bolt head or a flat-head screw.'), () => P.build === 'parts' ? 'Two scales' : 'One piece', () => P.part !== 'scabbard'],
  ['deco', 'Decoration', () => pick('deco.preset', 'Pattern', DECOS) + (P.deco.preset === 'svg' ? svgBtn('deco', P.deco.svg) : '') + (P.deco.preset === 'none' ? help('Choose a pattern, or import your own SVG art to repeat along the grip.', 1)
    : seg('deco.mode', '', [['engrave', 'Carved in'], ['inlay', 'Inlay'], ['raise', 'Raised']]) + help({engrave: 'Cut into both sides of the grip.', inlay: 'Cut into the grip and filled with the decoration colour. The two colours print in one piece.', raise: 'Stands out from the grip in the decoration colour.'}[P.deco.mode], 1)
      + sl('deco.depth', P.deco.mode === 'raise' ? 'Height' : 'Depth') + sl('deco.from') + sl('deco.to') + sl('deco.size') + (P.deco.preset === 'svg' ? sl('deco.svgN') : /^(dots|chevrons|diagonal|ridges|vine|braid|leaves)$/.test(P.deco.preset) ? sl('deco.gap') : '') + (P.deco.preset === 'svg' ? '' : sl('deco.lw')) + chk('deco.both', 'On both sides')),
    () => (DECOS.find(q => q[0] === P.deco.preset) || ['', ''])[1], () => P.part !== 'scabbard'],
  ['scab', 'Scabbard', () => sl('scab.wall') + sl('scab.top') + sl('scab.clr') + sl('scab.round') + sl('scab.mouthAt') + sl('scab.tipGap') + chk('scab.drain', 'Drain hole at the tip')
    + seg('scab.closure', 'The halves are closed with', [['screws', 'Screws'], ['pins', 'Pins and glue'], ['glue', 'Glue']]) + (P.scab.closure === 'glue' ? '' : sl('scab.n') + sl('scab.d') + (P.scab.closure === 'pins' ? sl('scab.pegH') : ''))
    + seg('scab.loop', 'Belt loop', [['tunnel', 'Tunnel on the back'], ['none', 'None']]) + (P.scab.loop === 'none' ? '' : sl('scab.bW') + sl('scab.bT') + sl('scab.loopAt'))
    + help('Two halves with a pocket for the blade. They print outer face down, so the pocket is open at the top and needs no supports. Screws go through the front half into the back half.'), () => `${P.scab.closure}, ${P.scab.loop === 'none' ? 'no loop' : 'belt loop'}`, () => P.part !== 'handle'],
  ['joint', 'Handle to scabbard joint', () => sl('front.angle') + sl('front.curve') + help('Where the handle meets the blade, and where the scabbard mouth meets the handle. Use an angle for a sloped bolster or a handle that leans, and a curve for a scooped (positive) or domed (negative) front. The handle front and the scabbard mouth follow the same line, so they stay matched.', 1)
    + (P.part === 'both' || P.part === 'scabbard' ? help('The mouth distance in the Scabbard section is measured along the middle of the blade.') : ''), () => P.front.angle || P.front.curve ? `${P.front.angle}°, ${P.front.curve} mm curve` : 'Straight'],
  ['fit', 'Fit tests', () => sl('fit.layers') + sl('fit.len') + seg('print', '', [['model', 'Print the model'], ['fit', 'Print the fit tests']]) + help(`A test is ${P.fit.layers} layers, ${(P.fit.layers * P.layer).toFixed(1)} mm thick. Print them in a few minutes, try them with the real knife, then change the clearance or the measurements before you print the whole model.`), () => P.print === 'fit' ? 'Showing the tests' : `${P.fit.layers} layers`],
  ['colours', 'Colours', FILS, () => P.colors.map(c => `<i style="background:${c.hex}"></i>`).join('')],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY') + help('Parts that are longer than the bed are turned to sit diagonally. A part that still does not fit is flagged.'), () => `${P.layer} mm layers`]];
const COLS = {1: [['start', 'measure', 'grip', 'build', 'deco', 'scab', 'joint', 'fit', 'colours', 'printer']], 2: [['start', 'measure', 'grip', 'build'], ['deco', 'scab', 'joint', 'fit', 'colours', 'printer']], 3: [['start', 'measure', 'grip'], ['build', 'deco', 'scab', 'joint'], ['fit', 'colours', 'printer']]};
const opens = Panels.open('knife-maker-open', ['start', 'measure']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('k-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).filter(s => !s[4] || s[4]()).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('k-undo').disabled = !hist.length; $('k-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(150, X && X.ms > 300 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hsel = 0; hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[t.dataset.col].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[t.dataset.cname].name = t.value || 'Colour'; later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[rk(k)]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel(); if (t.dataset.cfin) { P.colors[t.dataset.cfin].finish = t.value; paint(); commit(); return }
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); hard() } else if (t.type === 'checkbox') { set(k, t.checked); hard() }
  else { const r = R[rk(k)], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number' || ['fingers.n', 'rings.front', 'rings.butt'].includes(rk(k))) { panel(); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.cs) { colSel = +d.cs === colSel ? -1 : +d.cs; return panel() }
  if (d.seg) { set(d.seg, isNaN(+d.val) ? d.val : +d.val); return hard() }
  if (d.slot) { set(d.slot, +d.i); return hard() }
  if (d.sty) { const s = STY[d.sty][1], keep = {...P}; P = clean({...merge(P, {...s, style: d.sty}), holes: P.holes}); return hard() }
  if (d.hsel !== undefined) { hsel = +d.hsel; return panel() }
  if ('hadd' in d) { P.holes.push({...KNIFE_HOLE(), x: +(P.grip.len * .5).toFixed(1)}); hsel = P.holes.length - 1; return hard() }
  if (d.hdel !== undefined) { P.holes.splice(+d.hdel, 1); hsel = Math.max(0, hsel - 1); return hard() }
  if (d.svg) { svgFor = d.svg; return $('k-svg').click() }
  if (d.nosvg) { if (d.nosvg === 'deco') { P.deco.svg = null; if (P.deco.preset === 'svg') P.deco.preset = 'none' } else P[d.nosvg].svg = null; return hard() }
  if (d.fil) return Filaments.pick(f => { P.colors[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  switch (d.act) {
    case 'fsave': return void Filaments.addAll(P.colors).then(n => say(n ? `Added ${n} to your library` : 'They are already in your library')).catch(x => say(Filaments.why(x)));
    case 'cadd': colSel = P.colors.length; P.colors.push({name: 'Colour ' + (P.colors.length + 1), hex: '#3c6fd1', finish: 'basic'}); return hard();
    case 'cdel': { const n = P.colors.length - 1; P.colors.pop(); for (const k of ['slotH', 'slotD', 'slotS']) P[k] = Math.min(P[k], n - 1); return hard() }
  } });
$('k-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!G) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? G.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text and strokes into outlines and try again.');
  P[svgFor].svg = s; if (svgFor === 'deco') P.deco.preset = 'svg'; say(`Imported ${f.name.replace(/\.svg$/i, '').slice(0, 40)}`); hard() };
ArtLib.target('knives', 'Knives', 'Uses it as the decoration on the handle', (s, n) => { svgFor = 'deco'; ArtLib.feed($('k-svg'), s, n) });
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('k-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 1, 0);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, 1); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = .5, pit = .35, zoom = 1, raf = 0, junk = [], mats = [], groups = [], ghosts = [];
const mesh = (tr, grp) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tr, 3)); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({roughness: .45, metalness: .1, flatShading: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}); junk.push(g, m); const a = new THREE.Mesh(g, m); grp.add(a); return m };
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = []; groups = []; ghosts = [];
  for (const p of X.parts) { const g = new THREE.Group(); groups.push([g, p]); for (const b of p.bodies) mats.push([b.slot, mesh(b.tris, g), p]); all.add(g) }
  for (const q of X.ghost) { const g = new THREE.Group(); g.position.set(...q.at); const m = mesh(q.tris, g); m.color.set(0x9aa3ad); m.metalness = .6; m.roughness = .35; m.transparent = true; m.opacity = .9; ghosts.push([m, q.kind]); all.add(g) }
  place3(); tint() }
function place3() { if (!X || X.empty) return; const k = X.parts.some(q => q.key === 'scaleA') ? P.grip.wMid * .7 + 6 : 24;
  for (const [g, p] of groups) g.position.set(p.at[0] + p.ex[0] * (apart ? k : 0), p.at[1] + p.ex[1] * (apart ? k : 0), p.at[2] + p.ex[2] * (apart ? k : 0));
  const b = X.bb; all.position.set(-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -(b.min[2] + b.max[2]) / 2) }
const tint = () => { hemi.intensity = 1.3; mats.forEach(([s, m, p]) => { const c = P.colors[s] || P.colors[0]; m.color.set(c.hex); Finish.apply(m, c.finish, [.45, .1, 0]); const hid = seeIn && /^(handle|scale)/.test(p.key); m.transparent = hid; m.opacity = hid ? .4 : 1; m.depthWrite = !hid }); ghosts.forEach(([m, k]) => m.visible = k === 'blade' || seeIn) }
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const b = X.bb, r = Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], (b.max[2] - b.min[2]) + (apart ? 40 : 0)) / 2 * .8, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, Math.sin(pit) * d, Math.cos(yaw) * Math.cos(pit) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(w, h, 0, h * .045, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
$('k-apart').onclick = () => { apart = !apart; $('k-apart').textContent = apart ? 'Put together' : 'Take apart'; place3(); ask() };
$('k-tang').onchange = e => { seeIn = e.target.checked; tint(); ask() };
{ const pts = new Map(); let pd = 0;
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine') || !host.classList.contains('on')) return; pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(3, Math.max(.25, zoom * pd / d)); pd = d } ask() });
  const up = e => { pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(3, Math.max(.25, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false}) }

/* ---------- 2D ---------- */
const col = i => (P.colors[i] || P.colors[0]).hex, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const pathOf = (a, s, ox = 0, oy = 0) => a.map(p => 'M' + p.map(q => ((q[0] + ox) * s).toFixed(2) + ' ' + (-(q[1] + oy) * s).toFixed(2)).join('L') + 'z').join('');
function sideSvg(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X || X.empty) return el.innerHTML = '';
  const S = X.side, L = X.L, big = el.parentNode.classList.contains('on'), pad = big ? 46 : 28; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const ext = (a, ox = 0, oy = 0) => a.forEach(p => p.forEach(q => { x0 = Math.min(x0, q[0] + ox); x1 = Math.max(x1, q[0] + ox); y0 = Math.min(y0, q[1] + oy); y1 = Math.max(y1, q[1] + oy) }));
  if (S.outline) { ext(S.outline); ext(S.bladeShape, L, 0) } if (S.scab) ext(S.scab.outer, S.atx, S.yoff)
  const sc = Math.min((w - 2 * pad) / Math.max(1, x1 - x0), (h - 2 * pad) / Math.max(1, y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, T = (a, ox = 0, oy = 0) => pathOf(a, sc, ox - cx, oy - cy); el._s = sc; el._c = [cx, cy]; let o = '';
  if (S.outline) { if (P.part !== 'scabbard') o += `<path fill="${col(P.slotH)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".6" d="${T(S.outline)}"/>`;
    if (S.deco && S.deco.length) o += `<path fill="${P.deco.mode === 'engrave' ? 'var(--edge)' : col(P.slotD)}" fill-opacity="${P.deco.mode === 'engrave' ? .55 : 1}" stroke="var(--edge)" stroke-width=".4" d="${T(S.deco)}"/>`;
    o += `<path fill="none" stroke="var(--sel)" stroke-width="1.1" stroke-dasharray="5 3" d="${T(S.tang)}"/>`;
    if (S.bladeShape) o += `<path fill="var(--v1)" fill-opacity=".7" stroke="var(--dim)" stroke-width=".8" d="${T(S.bladeShape, L, 0)}"/>`;
    S.holes.forEach((hh, i) => { const x = (hh.x - cx) * sc, y = -(hh.y - cy) * sc; o += `<circle cx="${x}" cy="${y}" r="${hh.d / 2 * sc}" fill="var(--v1)" stroke="${i === hsel ? 'var(--sel)' : 'var(--edge)'}" stroke-width="${i === hsel ? 2 : 1}"/>${hh.head > hh.d ? `<circle cx="${x}" cy="${y}" r="${hh.head / 2 * sc}" fill="none" stroke="var(--dim)" stroke-dasharray="3 3"/>` : ''}${big ? `<circle data-h="${i}" class="drag" cx="${x}" cy="${y}" r="${Math.max(hh.d / 2 * sc, 9)}" fill="transparent"/>` : ''}` }) }
  if (S.scab) { const ox = S.atx, oy = S.yoff; o += `<path fill="${col(P.slotS)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".6" d="${T(S.scab.outer, ox, oy)}"/><path fill="var(--v1)" stroke="var(--edge)" stroke-width=".6" d="${T(S.scab.pocket, ox, oy)}"/>`;
    for (const q of S.scab.holes) o += `<circle cx="${(q.x + ox - cx) * sc}" cy="${-(q.y + oy - cy) * sc}" r="${q.d / 2 * sc}" fill="${col(P.slotS)}" stroke="var(--edge)"/>` }
  if (big) { const yb = (y0 - cy) * -sc + 22, a = (x0 - cx) * sc, b = (x1 - cx) * sc; o += `<path stroke="var(--dim)" d="M${a} ${yb}H${b}M${a} ${yb - 4}v8M${b} ${yb - 4}v8"/><text y="${yb + 14}" text-anchor="middle" x="${(a + b) / 2}">${+(x1 - x0).toFixed(0)} mm long</text>` }
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
function topSvg(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X || X.empty || !X.top) return el.innerHTML = '';
  const big = el.parentNode.classList.contains('on'), pad = big ? 46 : 28, L = X.L, ps = X.top; let z = 0; ps.forEach(p => p.forEach(q => z = Math.max(z, Math.abs(q[1]))));
  const sc = Math.min((w - 2 * pad) / (L + 6), (h - 2 * pad) / Math.max(10, z * 2)), cx = L / 2; let o = `<path fill="${col(P.slotH)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".6" d="${pathOf(ps, sc, -cx, 0)}"/>`;
  const T = P.tang, x0 = L - T.len; o += `<rect x="${(x0 - cx) * sc}" y="${-T.t / 2 * sc}" width="${T.len * sc}" height="${T.t * sc}" fill="none" stroke="var(--sel)" stroke-width="1.1" stroke-dasharray="5 3"/>`;
  if (big) o += `<text y="${h / 2 - 14}" text-anchor="middle">Seen from above, ${+(z * 2).toFixed(1)} mm thick at the widest</text>`;
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
{ const el = $('k-gside'); let g = null;
  el.addEventListener('pointerdown', e => { if (!el.parentNode.classList.contains('on')) return; const i = e.target.dataset.h; if (i === undefined) return; hsel = +i; panel(); g = {x: e.clientX, y: e.clientY, ox: P.holes[hsel].x, oy: P.holes[hsel].y, i: hsel}; el.setPointerCapture(e.pointerId); draw2d() });
  el.addEventListener('pointermove', e => { if (!g) return; const f = v => Math.round(v * 10) / 10, c = (v, k) => Math.min(R[k][2], Math.max(R[k][1], v)), h = P.holes[g.i], s = el._s;
    h.x = c(f(g.ox + (e.clientX - g.x) / s), 'holes.x'); h.y = c(f(g.oy - (e.clientY - g.y) / s), 'holes.y'); if (Math.abs(h.y) < .6) h.y = 0; g.m = 1; kick() });
  const end = () => { if (g && g.m) { panel(); commit() } g = null }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end) }
function plates(el) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const pl = X.parts.filter(p => p.print), n = pl.length, g = 14; let best = [0, 1];
  for (let c = 1; c <= Math.max(1, n); c++) { const r = Math.ceil(n / c), s = Math.min((w - g * (c + 1)) / (c * P.bedX), (h - 30 - (g + 16) * r) / (r * P.bedY)); if (s > best[0]) best = [s, c] }
  const [s, c] = best, ox = (w - c * P.bedX * s - (c - 1) * g) / 2, big = el.parentNode.classList.contains('on'); let o = '';
  pl.forEach((p, i) => { const bx = ox + (i % c) * (P.bedX * s + g) + P.bedX * s / 2, by = 30 + Math.floor(i / c) * (P.bedY * s + g + 16) + P.bedY * s / 2;
    o += `<rect x="${bx - P.bedX * s / 2}" y="${by - P.bedY * s / 2}" width="${P.bedX * s}" height="${P.bedY * s}" rx="4" fill="var(--plate)"/><text x="${bx - P.bedX * s / 2}" y="${by + P.bedY * s / 2 + 14}">${esc(p.name)}${big ? `, on ${p.down}` : ''}</text>`;
    o += `<g transform="translate(${bx} ${by})"><path fill="${col(p.bodies[0].slot)}" fill-rule="evenodd" stroke="var(--edge)" stroke-width=".6" d="${pathOf(p.outline, s)}"/></g>` });
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (!X || root.hidden) return; sideSvg($('k-gside')); topSvg($('k-gtop')); plates($('k-gplate')) }
const paint = () => { tint(); draw2d(); ask() };
new ResizeObserver(() => { draw2d(); render() }).observe($('k-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });

/* ---------- build ---------- */
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); $('k-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0; const n = $('k-notes'); n.textContent = ''; X.notes.forEach(t => { const l = document.createElement('li'); l.textContent = t; n.append(l) });
  if (X.empty) { all.clear(); groups = []; draw2d(); render(); $('k-st').textContent = 'Nothing to show'; Shell.tell('knives'); panel(); return }
  scene3(); draw2d(); render(); $('k-apart').hidden = !X.parts.some(p => p.ex.some(Boolean));
  const b = X.bb; $('k-st').textContent = `${X.parts.filter(p => p.print).length} part${X.parts.length === 1 ? '' : 's'}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('knives'); panel();
  const wh = $('k-which'), o = wh.value; wh.innerHTML = (X.plates > 1 ? '<option value="-1">All parts</option>' : '') + X.parts.filter(p => p.print).map(p => `<option value="${X.parts.indexOf(p)}">${esc(p.name)}</option>`).join(''); if ([...wh.options].some(q => q.value === o)) wh.value = o }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('k-mf3').hidden = false;
const say = t => $('k-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `knife-${P.style}-${P.print === 'fit' ? 'fit' : P.part}`;
function onPlate(p) { const cx = (p.bb.min[0] + p.bb.max[0]) / 2, cy = (p.bb.min[1] + p.bb.max[1]) / 2, by = new Map();
  for (const b of p.bodies) { const o = new Float32Array(b.plate.length); for (let j = 0; j < o.length; j += 3) { o[j] = b.plate[j] - cx; o[j + 1] = b.plate[j + 1] - cy; o[j + 2] = b.plate[j + 2] }
    const e = by.get(b.slot) || {slot: b.slot, name: ascii(P.colors[b.slot].name), rgb: rgb(P.colors[b.slot].hex).map(v => v / 255), parts: []}; e.parts.push(o); by.set(b.slot, e) }
  return [...by.values()].map(e => { const n = e.parts.reduce((s, a) => s + a.length, 0), t = new Float32Array(n); let k = 0; for (const a of e.parts) { t.set(a, k); k += a.length } return {slot: e.slot, name: e.name, rgb: e.rgb, tris: t, list: [t]} }) }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const i = +$('k-which').value, ps = i < 0 ? X.parts.filter(p => p.print) : [X.parts[i]], files = [];
  for (const p of ps) { const L = onPlate(p), b = `${base()}-${p.key}`;
    if (ext === 'stl') L.forEach((c, k) => files.push({name: `${b}${L.length > 1 ? `-${String(k + 1).padStart(2, '0')}-${c.name}` : ''}.stl`, data: SG.stl([c])}));
    else if (ext === 'step') files.push({name: b + '.step', data: SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), p.name, .06, .9999999, 2e-4)});
    else files.push({name: b + '.3mf', data: SG.mf3(L, [P.bedX, P.bedY])}) }
  if (files.length === 1) save(files[0].name, files[0].data); else save(`${base()}-${ext}.zip`, SG.zip(files)) }
$('k-stl').onclick = () => out('stl'); $('k-step').onclick = () => out('step'); $('k-mf3').onclick = () => out('3mf');
$('k-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || !o.grip) throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a knife design.') } };

panel();
Shell.add('knives', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('k-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() }, home() { yaw = .5; pit = .35; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); const CG = CoinGeom(THREE, w, SG.getTris); G = KnifeGeom(THREE, w, CG, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('k-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__knife = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean(merge(P, o)); hard() }, sty: k => { P = clean({...merge(P, {...STY[k][1], style: k}), holes: P.holes}); hard() }, STY: Object.keys(STY), DEF,
  plate: p => onPlate(X.parts[p]).map(c => ({slot: c.slot, tris: c.tris})), get P() { return P }, get X() { return X }, parse: t => G.parseSvg(t)};
}
