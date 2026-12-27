/* Handle maker: controls, views and export for handles on kettles, pans, pots and other equipment. */
{
const $ = id => document.getElementById(id), root = $('tool-handles'), LS = 'handle-maker-1';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = HANDLE_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const PRE = {
  'Kettle, modern': () => ({}),
  'Frying pan, simple': () => ({style: 'simple', len: 175, w: 24, t: 19, neck: 38, neckT: 62, taper: 15, tipR: 14, lift: 8, mount: 'axial', boreD: 5, boreDepth: 30, hangD: 8, material: 'asa'}),
  'Saucepan, comfort': () => ({style: 'comfort', len: 165, w: 28, t: 24, neck: 30, neckT: 65, taper: 10, tipR: 16, lift: 6, swell: 22, grooves: 4, grooveD: 24, mount: 'tab', holes: 2, gap: 24, nut: true, hangD: 7}),
  'Pot, art nouveau': () => ({style: 'nouveau', len: 190, w: 28, t: 19, neck: 32, neckT: 85, taper: 0, tipR: 22, curve: 's', bend: 32, lift: 0, mount: 'tab', tabW: 32, holes: 2, gap: 22, orient: 'flat'}),
  'Kettle loop handle': () => ({shape: 'loop', style: 'simple', span: 170, rise: 80, archM: 2.6, w: 18, t: 13, mount: 'axial', boreD: 4, boreDepth: 12, orient: 'side', material: 'asa', tabW: 22, tabL: 22, holes: 1}),
  'Pressure cooker side loop': () => ({shape: 'side', sw: 66, sh: 62, bar: 12, backBar: 20, cornerR: 16, t: 18, panR: 110, mount: 'channel', boreD: 4.2, headD: 8, chDepth: 5, pocketL: 13, pocket: 'top', material: 'asa', orient: 'flat'}),
  'Lid knob, dome': () => ({shape: 'knob', knob: 'dome', kd: 44, kh: 28, boreD: 4, kdepth: 14, kmount: 'blind', material: 'asa'}),
  'Lid knob, flat top with ridges': () => ({shape: 'knob', knob: 'flat', kd: 48, kh: 24, ridges: 14, ridgeD: 1.6, boreD: 4, kdepth: 14, kmount: 'blind', material: 'asa'}),
  'Lid knob, ball': () => ({shape: 'knob', knob: 'ball', kd: 36, kh: 40, boreD: 4, kdepth: 16, kmount: 'through', material: 'asa'}),
  'Pan handle with window': () => ({style: 'comfort', len: 190, w: 30, t: 24, neck: 42, neckT: 80, taper: 15, tipR: 18, lift: 10, flare: 40, flareL: 50, panR: 110, swell: 12, mount: 'channel', boreD: 4.2, headD: 8, chDepth: 20, pocketL: 16, pocket: 'top', window: 70, winW: 14, winAt: 62, hangD: 0, material: 'asa'}),
  'Long flared pan handle': () => ({style: 'simple', len: 200, w: 26, t: 20, neck: 40, neckT: 85, taper: 25, tipR: 20, lift: 6, flare: 70, flareL: 60, panR: 100, mount: 'channel', boreD: 5, headD: 9, chDepth: 22, pocketL: 18, pocket: 'bottom', hangD: 9, hangL: 8, material: 'asa'}),
  'Short grab handle': () => ({style: 'modern', len: 90, w: 22, t: 18, neck: 10, neckT: 100, taper: 0, tipR: 8, lift: 0, mount: 'tab', tabW: 28, tabL: 34, holes: 2, gap: 20, material: 'petg'})};

/* [label, min, max, step, unit] */
const R = {kd: ['Knob width', 20, 90, 1, 'mm'], kh: ['Knob height', 14, 70, 1, 'mm'], ridges: ['Grip ridges (0 = smooth)', 0, 32, 1, ''], ridgeD: ['Ridge size', .6, 4, .1, 'mm'], kdepth: ['Screw hole depth', 6, 60, 1, 'mm'], kHead: ['Screw head size', 4, 20, .1, 'mm'], kHeadD: ['Screw head recess depth', 1, 12, .5, 'mm'],
  sw: ['Width along the pan', 30, 140, 1, 'mm'], sh: ['Reach out from the pan', 24, 120, 1, 'mm'], bar: ['Width of the loop bar', 5, 40, .5, 'mm'], backBar: ['Thickness of the back bar', 6, 60, .5, 'mm'], cornerR: ['Round the corners', 1, 50, .5, 'mm'], panR: ['Radius of the pan wall (0 = flat back)', 0, 400, 1, 'mm'],
  flare: ['Wider at the mounting end', 0, 120, 1, '%'], flareL: ['Flare length', 10, 120, 1, 'mm'], window: ['Cut-out in the grip, length (0 = none)', 0, 140, 1, 'mm'], winW: ['Cut-out width', 4, 40, .5, 'mm'], winAt: ['Cut-out position along the grip', 10, 95, 1, '%'], hangL: ['Hanging slot, extra length', 0, 30, .5, 'mm'],
  headD: ['Screw head size', 4, 20, .1, 'mm'], chDepth: ['Screw channel depth, from the mounting face', 4, 80, 1, 'mm'], pocketL: ['Pocket length for the head and screwdriver', 8, 40, 1, 'mm'],
  span: ['Distance between the feet', 40, 320, 1, 'mm'], rise: ['Height of the arch', 30, 220, 1, 'mm'], archM: ['Squareness of the arch', 2, 5, .1, ''], len: ['Length', 50, 320, 1, 'mm'], w: ['Width of the grip', 10, 70, .5, 'mm'], t: ['Thickness of the grip', 6, 50, .5, 'mm'], taper: ['Slimmer towards the end', 0, 60, 1, '%'], tipR: ['Rounding of the end', 0, 60, .5, 'mm'],
  neck: ['Stand-off, a slim neck before the grip', 0, 100, 1, 'mm'], neckT: ['Neck size, % of the grip', 40, 100, 1, '%'],
  bend: ['Curve sideways', -90, 90, 1, '°'], lift: ['Curve up (+) or down (−)', -60, 60, 1, '°'],
  swell: ['Swell in the middle', 0, 60, 1, '%'], grooves: ['Finger grooves underneath', 0, 6, 1, ''], grooveD: ['Depth of the grooves', 0, 60, 1, '%'],
  tabW: ['Tab width', 12, 90, .5, 'mm'], tabL: ['Tab length', 12, 90, .5, 'mm'], tabT: ['Tab thickness', 2, 14, .2, 'mm'], holes: ['Screw holes', 1, 3, 1, ''], holeD: ['Screw size', 2, 10, .1, 'mm'], gap: ['Distance between the holes', 6, 70, .5, 'mm'], clr: ['Clearance round the screw', 0, .6, .05, 'mm'],
  boreD: ['Screw size', 2, 12, .1, 'mm'], boreDepth: ['Bore depth', 6, 80, 1, 'mm'], hangD: ['Hanging hole (0 = none)', 0, 16, .5, 'mm'],
  layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const STYLES = [['modern', 'Modern'], ['simple', 'Simple'], ['comfort', 'Comfort'], ['nouveau', 'Art nouveau']];
const STYLE_HELP = {modern: 'A squared section with soft edges, flat and clean, that reads as machined.', simple: 'A plain oval bar. The easiest to print and to hold, with nothing to catch on.',
  comfort: 'A rounded section that swells where the hand rests. Use the comfort shaping for finger grooves.', nouveau: 'A slim stem that swells and narrows into a leaf-like end. Use the S curve for the whiplash line.'};
const MATS = Object.entries(HANDLE_MATERIALS).map(([k, m]) => [k, m[0]]);
const SHAPES = [['bar', 'Grip handle'], ['loop', 'Kettle loop'], ['side', 'Side loop'], ['knob', 'Lid knob']];
const E = {knob: [['dome'], ['flat'], ['ball']], kmount: [['blind'], ['through']], shape: SHAPES, style: STYLES, curve: [['arc'], ['s']], mount: [['none'], ['tab'], ['axial'], ['channel']], pocket: [['top'], ['bottom']], material: MATS, orient: [['flat'], ['side']]};

const rk = k => k;
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; return !Number.isFinite(v) ? d : r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.some(q => q[0] === v) ? d : v.slice(0, 80) }
  return v };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (k !== 'colors') p[k] = val(k, o[k], d[k]);
  const c = Array.isArray(o.colors) && o.colors[0] ? o.colors[0] : d.colors[0];
  p.colors = [{name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, '#8b929b'), finish: Finish.clean(c.finish, c.name)}];
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, SG = null, X = null, tm = 0, ht = 0, secAt = .35, colSel = false;
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { label = label || '';  const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'h-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="h-p-${k}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`, help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const label = (o, v) => (o.find(q => q[0] === v) || ['', ''])[1];

const knobMount = () => seg('kmount', '', [['blind', 'Blind hole in the base'], ['through', 'Through, head on top']]) + sl('boreD', 'Screw size') + sl('clr')
  + (P.kmount === 'through' ? sl('kHead') + sl('kHeadD') + help('A hole right through the knob, with a recess in the top for the screw head. The screw goes down through the knob into the lid.') : sl('kdepth') + help('The screw goes up through the lid into a hole in the base of the knob, like a bought knob. M4 is the usual size. Check yours, and fit a metal washer on the inside of the lid.'));
const mountBody = () => { if (P.shape === 'knob') return knobMount(); const loop = P.shape === 'loop', side = P.shape === 'side';
  let h = seg('mount', '', side ? [['channel', 'Screw channel'], ['none', 'None']] : loop ? [['tab', 'Ear on each foot'], ['axial', 'Pin through the feet'], ['none', 'None']] : [['channel', 'Screw channel'], ['tab', 'Flat tab'], ['axial', 'Blind bore'], ['none', 'None']]);
  if (P.mount === 'channel') h += help('The screw runs lengthwise towards the pan, along the handle. A channel goes from the mounting face to a U-shaped pocket on the top or the underside, where the screw head and the screwdriver fit. Set the screw size, the head size, how deep the channel is, and how long the pocket is.')
    + sl('boreD', 'Screw size') + sl('headD') + sl('chDepth') + sl('pocketL') + seg('pocket', 'Pocket opens on the', [['top', 'Top'], ['bottom', 'Underside']]) + sl('clr');
  else if (P.mount === 'tab') h += help(loop ? 'Each foot gets a flat ear pointing outwards with screw holes straight through it. Screw or bolt the ears to the pot.' : 'A flat plate behind the grip with screw holes straight through it. Screw or bolt it to the pot or kettle. Adjust the size, the number of holes and the distance between them to match the plate on your equipment.')
    + sl('tabW', loop ? 'Ear width' : 0) + sl('tabL', loop ? 'Ear length' : 0) + sl('tabT', loop ? 'Ear thickness' : 0) + sl('holes', loop ? 'Screw holes in each ear' : 0) + sl('holeD') + (P.holes > 1 ? sl('gap') : '') + sl('clr') + chk('csink', 'Countersink the holes on top') + (loop ? '' : chk('nut', 'Nut pocket underneath'));
  else if (P.mount === 'axial') h += (loop ? help('One hole straight through both feet, along the line between them, for a pin or bolt that the lugs of a kettle hold. The handle swings on it.') + sl('boreD', 'Pin size') + sl('boreDepth', 'Pin height above the foot') : help('A blind hole in the end of the neck for a long screw or a threaded stud that goes through the wall of the pot. Check the size against your screw.') + sl('boreD') + sl('boreDepth')) + sl('clr');
  else h += help('No mount. Use it for a handle you glue or hold in place some other way.', 1);
  if (!loop && P.mount !== 'tab') h += sl('panR') + help('Most pans and pots have a round wall. A radius makes the back of the handle curve to fit it. Use the radius of the pan, or 0 for a flat wall.');
  return h };
const cutBody = () => sl('window') + (P.window > 0 ? sl('winW') + sl('winAt') : '') + sl('hangD') + (P.hangD > 0 ? sl('hangL') : '') + help('A cut-out lightens the grip and gives the fingers a hold. A hanging hole, or a slot if you add length, is for a hook.');
const kg = v => v > 50 ? 'over 50 kg' : v.toFixed(1) + ' kg';
const strengthBody = () => { if (P.shape === 'knob') { let k = pick('material', 'Material', MATS); if (X && !X.empty) k += help(`Pulling the knob straight off the screw (the thread stripping out of the plastic) takes about ${kg(X.est.up.kg)}, and a push at the side of the top about ${kg(X.est.side.kg)}. A rough estimate, untested in plastic. A knob is always printed base down.`, 1); return k }
  let h = pick('material', 'Material', MATS) + seg('orient', 'Print it', [['flat', 'Flat'], ['side', 'On its side']]);
  h += help(P.shape === 'loop' ? (P.orient === 'flat' ? 'Standing upright the top of the arch needs supports. The holes in the ears print upright.' : 'On its side the arch needs no supports and is strong against a load pulling down. The ears and pin hole print sideways.') : P.orient === 'flat' ? 'Flat is strongest when the load pushes sideways, and makes the screw holes print upright and clean. The curve up needs supports.' : 'On its side is strongest for a load pushing down, and needs no supports for a curve up. The screw holes print horizontally.');
  if (X && !X.empty) { const e = X.est; h += help(`With a load ${P.shape === 'loop' ? 'hanging at the top of the arch' : P.shape === 'side' ? 'pulling the front of the loop down' : 'at three quarters of the length'}, it holds about ${kg(e.up.kg)} pushing down ${P.shape !== 'bar' ? '' : `(weakest at ${e.up.at.toFixed(0)} mm)`} and ${kg(e.side.kg)} sideways.${e.tab ? ` The tab holds about ${kg(e.tab.kg)}.` : ''} A rough estimate from the shape. It is untested in plastic.`, 1) }
  return h };
const FILS = () => `<ul class="fils"><li class="${colSel ? 'sel' : ''}"><button data-cs="1" aria-expanded="${colSel}"><i style="background:${P.colors[0].hex}"></i><b>${esc(P.colors[0].name)}</b><small>${P.colors[0].finish === 'basic' ? '' : Finish.label(P.colors[0].finish)}</small></button>${colSel ? `<div class="slot"><input type="color" data-col="0" value="${P.colors[0].hex}" aria-label="Colour"><input class="txt" data-cname="0" maxlength="24" value="${esc(P.colors[0].name)}" aria-label="Name of the colour"><select class="txt fin" data-cfin="0" aria-label="Finish">${Finish.options(P.colors[0].finish)}</select><button data-fil="0">From my filaments</button></div>` : ''}</li></ul>`;
const secs = [
  ['start', 'Style', () => seg('shape', 'Kind', SHAPES) + (P.shape === 'knob' ? help('A knob for a pot or pan lid. It is turned round, prints base down with the screw hole upright, and needs no supports (the ball does).', 1) + seg('knob', 'Shape', [['dome', 'Dome'], ['flat', 'Flat top'], ['ball', 'Ball']]) : P.shape === 'side' ? help('A short D-shaped loop with its back to the pan wall, like the ears of a pressure cooker. The screw goes lengthwise towards the pan.', 1) : seg('style', '', STYLES) + help(STYLE_HELP[P.style], 1)) + `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>`, () => P.shape === 'knob' ? label([['dome', 'Dome'], ['flat', 'Flat top'], ['ball', 'Ball']], P.knob) : label(STYLES, P.style)],
  ['grip', 'Size and shape', () => P.shape === 'knob' ? sl('kd') + sl('kh') + sl('ridges') + (P.ridges > 0 ? sl('ridgeD') : '') + help('Width and height of the knob. Ridges are shallow grooves round the edge that give the fingers a grip.')
    : P.shape === 'loop' ? sl('span') + sl('rise') + sl('archM') + sl('w', 'Width of the bar') + sl('t', 'Thickness of the bar') + help('An arch standing on two feet, for a kettle bail or a basket. The feet carry the screw tabs or the pin holes. The arch is the same bar as the grip, so the style, the swell and the finger grooves apply.')
    : P.shape === 'side' ? sl('sw') + sl('sh') + sl('t') + sl('bar') + sl('backBar') + sl('cornerR') + help('The back bar carries the screw channel. Give it enough thickness for the pocket. A pan radius under Screw holes and mounting makes the back follow the pan wall.')
    : sl('len') + sl('w') + sl('t') + sl('taper') + sl('tipR') + sl('neck') + (P.neck > 0 ? sl('neckT') : '') + sl('flare') + (P.flare > 0 ? sl('flareL') : '') + help('The stand-off keeps the grip away from the hot wall of the pot. A slimmer neck also gives the handle less to conduct.'),
    () => P.shape === 'knob' ? `${P.kd} × ${P.kh} mm` : P.shape === 'side' ? `${P.sw} × ${P.sh} × ${P.t} mm` : P.shape === 'loop' ? `${P.span} × ${P.rise} mm arch` : `${P.len} × ${P.w} × ${P.t} mm`, () => true],
  ['curve', 'Curvature', () => seg('curve', 'Curve line', [['arc', 'Even arc'], ['s', 'S curve']]) + sl('bend') + sl('lift') + help('Sideways curves are seen from above and lift is seen from the side. The curve starts after the stand-off.'), () => `${P.bend}°, ${P.lift}°`, () => P.shape === 'bar'],
  ['comfort', 'Comfort shaping', () => sl('swell') + sl('grooves') + (P.grooves > 0 ? sl('grooveD') : '') + help('A swell fills the palm. Finger grooves are on the underside, so the fingers wrap and the handle does not twist.'), () => P.swell || P.grooves ? `${P.swell}%, ${P.grooves} grooves` : 'None', () => P.shape === 'bar' || P.shape === 'loop'],
  ['cutouts', 'Cut-outs and hanging', cutBody, () => P.window > 0 || P.hangD > 0 ? 'Yes' : 'None', () => P.shape === 'bar'],
  ['mount', 'Screw holes and mounting', mountBody, () => P.shape === 'knob' ? `${P.boreD} mm screw` : P.mount === 'channel' ? `Channel ${P.chDepth} mm` : P.mount === 'tab' ? `${P.holes * (P.shape === 'loop' ? 2 : 1)} × ${P.holeD} mm` : P.mount === 'axial' ? `Bore ${P.boreD} mm` : 'None'],
  ['strength', 'Strength and material', strengthBody, () => X && !X.empty ? kg(X.est.up.kg) : ''],
  ['colours', 'Colour', FILS, () => `<i style="background:${P.colors[0].hex}"></i>`],
  ['printer', 'Printer', () => sl('layer') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`]];
const COLS = {1: [['start', 'grip', 'curve', 'comfort', 'cutouts', 'mount', 'strength', 'colours', 'printer']], 2: [['start', 'grip', 'curve', 'comfort'], ['cutouts', 'mount', 'strength', 'colours', 'printer']], 3: [['start', 'grip', 'curve'], ['comfort', 'cutouts', 'mount'], ['strength', 'colours', 'printer']]};
const opens = Panels.open('handle-maker-open', ['start', 'grip']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
function panel() {
  const c = $('h-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).filter(s => !s[4] || s[4]()).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('h-undo').disabled = !hist.length; $('h-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(120, X && X.ms > 300 ? X.ms * .5 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) { P.colors[0].hex = t.value; paint(); later(); return }
  if (t.dataset.cname) { P.colors[0].name = t.value || 'Colour'; later(); return }
  if (t.id === 'h-sec') { secAt = +t.value / 100; draw2d(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.col) return panel();
  if (t.dataset.cfin) { P.colors[0].finish = t.value; paint(); commit(); return }
  if (!k) return;
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else if (t.type === 'checkbox') { set(k, t.checked); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number' || k === 'holes' || k === 'grooves' || k === 'neck') { panel(); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.cs) { colSel = !colSel; return panel() }
  if (d.seg) { set(d.seg, isNaN(+d.val) ? d.val : +d.val); return hard() }
  if (d.fil) return Filaments.pick(f => { P.colors[0] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), colors: P.colors, bedX: P.bedX, bedY: P.bedY, layer: P.layer}) });
$('h-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.len !== 'number') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a handle design.') } };
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); draw2d(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- 3D ---------- */
const host = $('h-v3d'); let ren = null;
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
$('h-flip').onclick = () => turnTo(pit > 0);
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
  const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !X) return; const big = el.parentNode.classList.contains('on'), i = Math.round(secAt * (X.rings.length - 1)), r = X.rings[i];
  const wide = Math.max(...X.rings.map(q => q.a)), tall = Math.max(...X.rings.map(q => Math.max(q.bt, q.bb))), s = Math.min((w - 90) / (2 * wide), (h - 110) / (2 * tall));
  const poly = r.poly.map(q => [q[0] * s, -q[1] * s]); let o = `<path fill="${fill()}" stroke="var(--edge)" stroke-width="1" d="M${poly.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}z"/>`;
  if (P.mount === 'axial' && r.s < P.boreDepth) o += `<circle r="${(P.boreD + P.clr) / 2 * s}" fill="var(--v1)" stroke="var(--edge)"/>`;
  o += `<path stroke="var(--dim)" stroke-dasharray="3 4" d="M${-wide * s - 10} 0H${wide * s + 10}M0 ${-tall * s - 10}V${tall * s + 10}"/>`;
  if (big) o += `<text y="${tall * s + 40}" text-anchor="middle">${(r.a * 2).toFixed(1)} wide × ${(r.bt + r.bb).toFixed(1)} thick, ${r.s.toFixed(0)} mm from the start</text>`;
  el.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); el.innerHTML = o }
function draw2d() { if (!X || X.empty || root.hidden) return; const big = id => $(id).parentNode.classList.contains('on');
  outline($('h-gtop'), X.top, false, big('h-gtop'), (a, b) => `${a.toFixed(0)} mm long, ${b.toFixed(0)} mm across`);
  outline($('h-gside'), X.side, false, big('h-gside'), (a, b) => `${a.toFixed(0)} mm long, ${b.toFixed(0)} mm tall`);
  sectionSvg($('h-gsec')); $('h-secbar').hidden = !$('h-vsec').classList.contains('on') }
const paint = () => { tint(); draw2d(); ask() };
new ResizeObserver(() => { draw2d(); render() }).observe($('h-v3d').parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { draw2d(); ask() } });
$('h-sec').value = Math.round(secAt * 100);

/* ---------- build ---------- */
const notesOf = n => { const e = $('h-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); X = null; $('h-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); draw2d(); render(); $('h-st').textContent = 'Nothing to show'; Shell.tell('handles'); panel(); notesOf(X.notes); return }
  scene3(); draw2d(); render();
  $('h-st').textContent = `${P.shape === 'knob' ? P.kd + ' × ' + P.kh + ' mm' : P.shape === 'loop' ? P.span + ' mm wide' : P.shape === 'side' ? P.sw + ' × ' + P.sh + ' mm' : P.len + ' mm long'}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('handles'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('h-mf3').hidden = false;
const say = t => $('h-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'colour', base = () => `handle-${P.shape === 'bar' ? P.style : P.shape === 'knob' ? 'knob-' + P.knob : P.shape}-${P.shape === 'loop' ? P.span : P.shape === 'side' ? P.sw : P.shape === 'knob' ? P.kd : P.len}mm`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const onPlate = () => [{slot: 0, name: ascii(P.colors[0].name), rgb: rgb(P.colors[0].hex), tris: X.print, list: [X.print]}];
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const L = onPlate(), b = base();
  if (ext === 'stl') save(b + '.stl', SG.stl(L)); else if (ext === 'step') save(b + '.step', SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'Handle', .06, .9999999, 2e-4)); else save(b + '.3mf', SG.mf3(L, [P.bedX, P.bedY])) }
$('h-stl').onclick = () => out('stl'); $('h-step').onclick = () => out('step'); $('h-mf3').onclick = () => out('3mf');

panel();
Shell.add('handles', {base, json: () => strip(P), load, undo, redo, reset: () => load(DEF()), openFile: () => $('h-file').click(), say, save, vol: () => X ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { cancelAnimationFrame(an); yaw = -.55; pit = .55; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { draw2d(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); G = HandleGeom(THREE, w, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('h-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__handle = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k]()}), PRE: Object.keys(PRE), DEF,
  out: ext => ext === 'stl' ? [...SG.stl(onPlate())] : SG.step(onPlate().map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'h', .06, .9999999, 2e-4), plate: () => onPlate().map(c => ({slot: c.slot, tris: c.tris})), get P() { return P }, get X() { return X }};
}
