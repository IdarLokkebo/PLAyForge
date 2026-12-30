/* Stamps: holders, bases, flat pads and pattern rollers. Controls, views and export. */
{
const $ = id => document.getElementById(id), root = $('tool-stamps'), LS = 'playforge-stamp';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = STAMP_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
const PRE = {
  'Square stamp with dots': () => ({item: 'kit', ptype: 'dots', pshape: 'rect'}),
  'Your picture, pad follows its shape': () => ({item: 'kit', ptype: 'svg', pshape: 'follow'}),
  'Rocker stamp (curved base)': () => ({item: 'kit', curve: 'rock', cr: 90, ptype: 'waves', pw: 50, pd: 40}),
  'Ball grip, easy to hold': () => ({item: 'kit', grip: 'bar', endcap: 'ball', gw: 26, ew: 42, gh: 80}),
  'Slim bar holder, small dock': () => ({item: 'holder', dock: 'S', dk: 25, grip: 'bar', gh: 60, gw: 20}),
  'Spare pads, honeycomb': () => ({item: 'pad', ptype: 'hex', pw: 40, pd: 40}),
  'Pattern roller, diamond knurl': () => ({item: 'roller', rpat: 'knurl', rn: 24, rtwist: 180}),
  'Roller with stars, soft sleeve': () => ({item: 'roller', rpat: 'stars', rsplit: 'sleeve', rn: 14, msz: 6, rl: 50}),
  'Mini paint roller sleeve': () => ({item: 'roller', rpat: 'dots', rd: 38, rl: 50, rb: 6.3, handle: false})};

/* [label, min, max, step, unit] */
const R = {holes: ['String holes', 0, 2, 1, ''], dk: ['Peg size', 15, 80, .5, 'mm'], fit: ['Play in the socket', 0, .6, .01, 'mm'], peg: ['Peg length', 3, 14, .5, 'mm'], bump: ['Snap bump', 0, .8, .05, 'mm'],
  gh: ['Grip height', 20, 120, 1, 'mm'], gw: ['Grip width at the top', 10, 50, 1, 'mm'], ew: ['Ball width', 24, 80, 1, 'mm'], hd: ['String hole', 2, 8, .5, 'mm'], splitAt: ['Colour changes at', .1, .9, .05, ''],
  bwall: ['Wall round the pad', 1.2, 6, .1, 'mm'], bfl: ['Floor behind the pad', .8, 4, .1, 'mm'], cr: ['Rocker radius', 25, 400, 1, 'mm'], lip: ['Lip over the pad', 0, 1, .05, 'mm'], lipH: ['Lip height', .4, 2, .1, 'mm'], pc: ['Play round the pad', 0, .5, .01, 'mm'], vent: ['Vent hole', 0, 8, .5, 'mm'],
  pw: ['Pad width', 10, 200, 1, 'mm'], pd: ['Pad depth', 10, 200, 1, 'mm'], pcr: ['Round the corners', 0, 30, .5, 'mm'], pmar: ['Border round the picture', .5, 15, .5, 'mm'], psz: ['Picture size', 5, 200, 1, 'mm'], pin: ['Border inside the pad', 0, 10, .5, 'mm'],
  pt: ['Pad thickness', .8, 4, .1, 'mm'], rh: ['Raised height', .3, 4, .1, 'mm'], taper: ['Soften the top edge', 0, .5, .05, 'mm'], pitch: ['Spacing', 1.5, 20, .1, 'mm'], feat: ['Line or dot width', .4, 8, .1, 'mm'], rot: ['Turn the picture', -180, 180, 1, '°'],
  rd: ['Roller diameter', 10, 100, .5, 'mm'], rl: ['Roller length', 10, 150, 1, 'mm'], rb: ['Bore for the axle', 2, 40, .1, 'mm'], rn: ['Repeats round the roller', 3, 80, 1, ''], rtwist: ['Twist along the roller', -720, 720, 15, '°'],
  msz: ['Motif size', 1.5, 30, .1, 'mm'], rgap: ['Gap between motifs', .4, 8, .1, 'mm'], rend: ['Plain end', 0, 20, .5, 'mm'], sw: ['Sleeve wall', 1, 6, .1, 'mm'], rfit: ['Play sleeve on core', 0, .6, .01, 'mm'],
  nozzle: ['Nozzle', .2, 1, .05, 'mm'], layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const E = {item: ['kit', 'holder', 'base', 'pad', 'roller'], dock: ['S', 'M', 'L', 'own'], grip: ['knob', 'bar'], curve: ['flat', 'rock'], pshape: ['rect', 'round', 'follow'], ptype: STAMP_PATTERNS, rpat: ROLLER_PATTERNS, rsplit: ['one', 'sleeve'], endcap: ['none', 'ball']};
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; return !Number.isFinite(v) ? d : r ? Math.min(r[2], Math.max(r[1], v)) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.includes(v) ? d : v.slice(0, 80) }
  return v };
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const drawing = s => { if (!s || !Array.isArray(s.layers)) return null; const all = polys(s.all);
  return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: s.layers.slice(0, 24).map(l => ({color: hx(l && l.color, '#000000'), polys: polys(l && l.polys)}))} : null };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (!['cols', 'svg'].includes(k)) p[k] = val(k, o[k], d[k]);
  p.cols = {}; for (const k in d.cols) { const c = o.cols && typeof o.cols === 'object' && o.cols[k] && typeof o.cols[k] === 'object' ? o.cols[k] : d.cols[k];
    p.cols[k] = {name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, d.cols[k].hex), finish: Finish.clean(c.finish, c.name)} }
  p.svg = drawing(o.svg); if (p.ptype === 'svg' && !p.svg && !o.svg) { /* a picture is chosen later */ }
  if (p.dock !== 'own') p.dk = STAMP_DOCKS[p.dock];
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, CG = null, SG = null, X = null, tm = 0, ht = 0, colSel = '';
const get = k => P[k], set = (k, v) => { P[k] = v };

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +(+get(k)).toFixed(3), id = 'spp-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o) => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(get(k)) === String(v)}">${l}</button>`).join('')}</div></div>`;
const pick = (k, label, o) => `<label class="pick"><span>${label}</span><select data-p="${k}" id="sp-p-${k}">${o.map(([v, l]) => `<option value="${v}" ${get(k) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const chk = (k, l) => `<label class="chk"><input type="checkbox" data-p="${k}" ${get(k) ? 'checked' : ''}>${l}</label>`;
const NAMES = {dots: 'Dots', lines: 'Lines', grid: 'Grid', diamonds: 'Diamonds', hex: 'Honeycomb', waves: 'Waves', rings: 'Rings', stars: 'Stars', svg: 'My own picture', ribs: 'Straight ribs', spiral: 'Spiral ribs', knurl: 'Diamond knurl'};
const nm = k => NAMES[k] || k;
/* small pictures of the patterns, drawn by hand (not the 3D model), so they are easy to tell apart */
const TH = (() => {
  const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, st = d => `<path class="st" d="${d}"/>`, fl = d => `<path d="${d}"/>`;
  const dots = [], diam = [], stars = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = 6 + i * 9.3 + (j % 2 ? 4.6 : 0), y = 6 + j * 9.3; if (x < 36) dots.push(dot(x, y, 2.4)) }
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const x = 8 + i * 8.5 + (j % 2 ? 4.2 : 0), y = 5 + j * 7.5; if (x < 36) diam.push(`M${x} ${y - 3.2}l3.2 3.2l-3.2 3.2l-3.2 -3.2z`) }
  const star = (cx, cy, R) => { const q = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .42 : R; q.push((cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1)) } return 'M' + q.join('L') + 'z' };
  for (const [x, y] of [[12, 12], [28, 12], [20, 28]]) stars.push(star(x, y, 8));
  const lines = [6, 14, 22, 30].map(x => `M${x} 4v32`).join(''), grid = lines + [6, 14, 22, 30].map(y => `M4 ${y}h32`).join('');
  const hex = (cx, cy, r) => { const q = []; for (let i = 0; i < 6; i++) q.push((cx + r * Math.cos(i * Math.PI / 3 + Math.PI / 6)).toFixed(1) + ' ' + (cy + r * Math.sin(i * Math.PI / 3 + Math.PI / 6)).toFixed(1)); return 'M' + q.join('L') + 'z' };
  const hexes = [[12, 12], [28, 12], [20, 26], [4, 26], [36, 26]].map(([x, y]) => hex(x, y, 9.2)).join('');
  const waves = [11, 20, 29].map(y => `M3 ${y}q4.5 -6 9 0t9 0t9 0t9 0`).join(''), rings = [4, 10, 16].map(r => dot(20, 20, r)).join('');
  const diag = (d = 1) => [-20, -8, 4, 16, 28].map(o => d > 0 ? `M${4 + o} 36L${36 + o} 4` : `M${4 + o} 4L${36 + o} 36`).join('');
  const I = {dots: fl(dots.join('')), lines: st(lines), grid: st(grid), diamonds: fl(diam.join('')), hex: st(hexes), waves: st(waves), rings: st(rings), stars: fl(stars.join('')),
    ribs: st([5, 10, 15, 20, 25, 30, 35].map(x => `M${x} 4v32`).join('')), spiral: st(diag(1)), knurl: st(diag(1) + diag(-1))};
  return (k, svg) => { let b = I[k];
    if (k === 'svg') { if (svg) { const pl = svg.all.slice(0, 400).map(p => 'M' + p.map(([x, y]) => (20 + x * 30).toFixed(1) + ' ' + (20 - y * 30).toFixed(1)).join('L') + 'z').join(''); b = `<path fill-rule="evenodd" d="${pl}"/>` }
      else b = '<path class="st" d="M5 8h30v24H5zM5 28l9-9 7 7 5-5 9 9"/>' }
    return `<svg viewBox="0 0 40 40" aria-hidden="true">${b || ''}</svg>` } })();
const thumbs = (key, list) => `<div class="shp pat" role="group" aria-label="Pattern">${list.map(k => `<button data-pat="${k}" data-pk="${key}" aria-pressed="${P[key] === k}" aria-label="${esc(nm(k))}" title="${esc(nm(k))}">${TH(k, P.svg)}</button>`).join('')}</div><p class="h live" id="sp-patname">${esc(nm(P[key]))}</p>`;
const picture = () => `<button class="wide full" data-act="svg">${P.svg ? 'Replace the picture (SVG)' : 'Choose a picture (SVG)'}</button>`
  + (P.svg && P.svg.layers.length > 1 ? `<label class="pick"><span>Colours of the picture</span><select id="sp-only"><option value="-1">All of it</option>${P.svg.layers.map((l, i) => `<option value="${i}" ${P.only === i ? 'selected' : ''}>Only colour ${i + 1} (${l.color})</option>`).join('')}</select></label>` : '')
  + (P.svg ? sl('rot') : '');
const isPat = () => P.ptype !== 'svg';
const holderBody = () => seg('dock', 'Standard peg', [['S', 'Small 25'], ['M', 'Medium 35'], ['L', 'Large 50'], ['own', 'Own']]) + (P.dock === 'own' ? sl('dk') : '')
  + help('Every holder, base and pad of the same peg size fits together, so you can swap pads and bases between holders.')
  + seg('grip', 'Grip', [['knob', 'Knob'], ['bar', 'Bar']]) + sl('gh') + sl('gw', P.endcap === 'ball' ? 'Shaft width' : 'Grip width at the top')
  + seg('endcap', 'End of the grip', [['none', 'Plain'], ['ball', 'Rounded, larger ball']]) + (P.endcap === 'ball' ? sl('ew') + help('A ball on the end fills the palm and does not slip out of the hand. It stands on a small flat so it prints without support. The grip grows taller if the ball needs the room.') : '')
  + seg('holes', 'String holes', [['0', 'None'], ['1', 'One'], ['2', 'Two']]) + (P.holes ? sl('hd') + help('A teardrop shaped hole goes straight through the grip, so it prints without support. Thread a cord and knot it.') : '')
  + chk('twoColour', 'Two colours (the grip and from the middle down toward the peg)') + (P.twoColour ? sl('splitAt', 'Colour changes at (from the top)') : '')
  + sl('peg') + sl('fit') + sl('bump') + help('The peg has four tiny bumps that press on the walls of the socket. Raise them or lower the play if the base is loose; lower them if it is hard to pull off.');
const baseBody = () => seg('curve', 'Face of the base', [['flat', 'Flat'], ['rock', 'Rocker (convex)']]) + (P.curve === 'rock' ? sl('cr') + help('A rocker is curved one way only, so you rock it over the surface. A flat TPU pad bends to fit. Pads bend best when thin and not too wide.') : '')
  + sl('bwall') + sl('bfl') + sl('lip') + sl('lipH') + sl('pc') + sl('vent')
  + help('The pad drops into a pocket and snaps in under the lip. The base grows to fit the pad and always at least the peg. The vent hole lets you push the pad out from behind.');
const padBody = () => `<p class="sub">Pattern</p>` + thumbs('ptype', STAMP_PATTERNS) + (P.ptype === 'svg' ? picture() : '')
  + seg('pshape', 'Pad outline', [['rect', 'Square'], ['round', 'Round'], ['follow', 'Follows the picture']])
  + (P.pshape === 'follow' && P.ptype === 'svg' ? sl('pmar') + sl('psz') : P.pshape === 'follow' ? help('Following the shape needs your own picture.') : sl('pw') + sl('pd') + (P.pshape === 'rect' ? sl('pcr') : '') + (P.ptype === 'svg' ? sl('psz') : sl('pin')))
  + (isPat() ? sl('pitch') + (['stars', 'diamonds'].includes(P.ptype) ? '' : sl('feat')) : '')
  + sl('pt') + sl('rh') + sl('taper')
  + chk('mirror', 'Flip it so the print reads the right way round') + chk('invert', 'Raise the background instead of the picture')
  + help('Pads print flat, pattern up, in soft TPU (95A is a good start), slowly. Details thinner than two nozzle lines may not print.');
const rollerBody = () => `<p class="sub">Pattern</p>` + thumbs('rpat', ROLLER_PATTERNS) + (P.rpat === 'svg' ? picture() : '')
  + sl('rd') + sl('rl') + sl('rb') + sl('rh', 'Raised height') + sl('rn', ['ribs', 'spiral', 'knurl'].includes(P.rpat) ? 'Ribs round the roller' : 'Repeats round the roller')
  + (['spiral', 'knurl'].includes(P.rpat) ? sl('rtwist') : '')
  + (['dots', 'stars', 'diamonds', 'svg'].includes(P.rpat) ? sl('msz') + sl('rgap') + sl('rend') + chk('rstag', 'Stagger every second row') + (P.rpat === 'svg' ? chk('mirror', 'Flip the picture so the print reads right') : '') : '')
  + seg('rsplit', 'Build', [['one', 'One piece'], ['sleeve', 'Soft sleeve on a hard core']]) + (P.rsplit === 'sleeve' ? sl('sw') + sl('rfit') : '')
  + chk('handle', 'Add a fork handle and an axle pin')
  + help('The roller prints standing on one end. Bore 6.3 mm fits a 6 mm axle (a mini paint roller frame, a bolt or a rod). Set the bore and diameter for your own frame. Print patterns that roll over clay, paint or a model base.');
const colKeys = () => P.item === 'kit' ? ['grip', ...(P.twoColour ? ['neck'] : []), 'base', 'pad'] : P.item === 'holder' ? ['grip', ...(P.twoColour ? ['neck'] : [])] : P.item === 'base' ? ['base'] : P.item === 'pad' ? ['pad'] : ['pad', ...(P.rsplit === 'sleeve' ? ['base'] : []), ...(P.handle ? ['grip'] : [])];
const LAB = {grip: 'Grip', neck: 'Neck (peg end)', base: 'Base and hard parts', pad: 'Soft pad (TPU)'};
const colBody = () => `<ul class="fils">${colKeys().map(k => { const c = P.cols[k]; return `<li class="${colSel === k ? 'sel' : ''}"><button data-cs="${k}" aria-expanded="${colSel === k}"><i style="background:${c.hex}"></i><b>${esc(LAB[k])}: ${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${colSel === k ? `<div class="slot"><input type="color" data-pc="${k}" value="${c.hex}" aria-label="Colour"><input class="txt" data-pname="${k}" maxlength="24" value="${esc(c.name)}" aria-label="Name of the colour"><select class="txt fin" data-pfin="${k}" aria-label="Finish">${Finish.options(c.finish)}</select><button data-fil="${k}">From my filaments</button></div>` : ''}</li>` }).join('')}</ul>`
  + help('Pads are meant for flexible TPU, everything else for PLA, PETG or ABS. ABS and PETG hold up to hot hands or paint better.');
const kitOn = () => ['kit', 'holder'].includes(P.item), baseOn = () => ['kit', 'base'].includes(P.item), padOn = () => ['kit', 'base', 'pad'].includes(P.item);
const secs = [
  ['start', 'Start', () => seg('item', 'Make', [['kit', 'Whole stamp'], ['holder', 'Holder'], ['base', 'Base'], ['pad', 'Pad'], ['roller', 'Roller']]) + `<p class="sub">Examples</p><div class="add">${Object.keys(PRE).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</div>`
    + help('A stamp is three parts: a holder you grip, a base that clicks onto the holder, and a soft pad that clicks into the base. Swap the pad to change the pattern.'), () => ({kit: 'Whole stamp', holder: 'Holder', base: 'Base', pad: 'Pad', roller: 'Roller'}[P.item])],
  ['holder', 'Holder', holderBody, () => `${P.dk} mm peg`, kitOn],
  ['base', 'Base', baseBody, () => P.curve === 'rock' ? `Rocker ${P.cr} mm` : 'Flat', baseOn],
  ['pad', 'Pad', padBody, () => nm(P.ptype), padOn],
  ['roller', 'Roller', rollerBody, () => `${nm(P.rpat)}, ${P.rd} mm`, () => P.item === 'roller'],
  ['colours', 'Colour', colBody, () => colKeys().map(k => P.cols[k].name).join(', ')],
  ['printer', 'Printer', () => sl('nozzle') + sl('layer') + sl('bedX') + sl('bedY'), () => `${P.layer} mm layers`]];
const ICON = {holder: 'handles', base: 'cases', pad: 'plaques', roller: 'coins'};
const live = () => secs.filter(s => !s[4] || s[4]());
const colsOf = () => { const L = live().map(s => s[0]), n = Panels.n, per = Math.ceil(L.length / n), o = []; for (let i = 0; i < n; i++) o.push(L.slice(i * per, (i + 1) * per)); return o.filter(c => c.length) };
const opens = Panels.open('stamp-open', ['start', 'holder', 'base', 'pad', 'roller']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = esc(t) } } });
function whichList() { const o = []; if (X && !X.empty) { X.parts.forEach((p, i) => o.push(['p' + i, p.name])); if (X.parts.length > 1) o.push(['all', 'All parts together']) } return o.length ? o : [['p0', 'Part']] }
function fillWhich() { const s = $('sp-which'), cur = s.value, o = whichList(); if (s._k === JSON.stringify(o)) return; s._k = JSON.stringify(o); s.innerHTML = o.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); if (o.some(q => q[0] === cur)) s.value = cur }
function panel() {
  const c = $('sp-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = colsOf().map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(ICON[id] || id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); fillWhich(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('sp-undo').disabled = !hist.length; $('sp-redo').disabled = !fut.length };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(250, X && X.ms > 300 ? X.ms * .6 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); hard() };

/* ---------- editing ---------- */
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.pc) { P.cols[t.dataset.pc].hex = t.value; paint(); later(); return }
  if (t.dataset.pname) { P.cols[t.dataset.pname].name = t.value || 'Colour'; later(); return }
  if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), r = R[k]; if (!Number.isFinite(v) || v < r[1] || v > r[2]) return;
  set(k, v); if (k === 'dk') P.dock = 'own';
  root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.p;
  if (t.dataset.pc) return panel();
  if (t.dataset.pfin) { P.cols[t.dataset.pfin].finish = t.value; paint(); commit(); return }
  if (t.id === 'sp-which') return;
  if (t.id === 'sp-only') { P.only = +t.value; return hard() }
  if (!k) return;
  if (t.type === 'checkbox') { set(k, t.checked); return hard() }
  if (t.tagName === 'SELECT') { set(k, t.value); hard() }
  else { const r = R[k], v = parseFloat(t.value); if (Number.isFinite(v)) set(k, Math.min(r[2], Math.max(r[1], v))); if (t.type === 'number') { setTimeout(panel, 0); kick() } later() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return;
  if (d.cs) { colSel = colSel === d.cs ? '' : d.cs; return panel() }
  if (d.pat) { set(d.pk, d.pat); return hard() }
  if (d.act === 'svg') return $('sp-svg').click();
  if (d.seg === 'dock') { P.dock = d.val; if (d.val !== 'own') P.dk = STAMP_DOCKS[d.val]; return hard() }
  if (d.seg === 'holes') { P.holes = +d.val; return hard() }
  if (d.seg) { set(d.seg, d.val); return hard() }
  if (d.fil) return Filaments.pick(f => { P.cols[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) return load({...DEF(), ...PRE[d.pre](), svg: P.svg, cols: P.cols, bedX: P.bedX, bedY: P.bedY, layer: P.layer, nozzle: P.nozzle}) });
$('sp-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.item !== 'string') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a stamp design.') } };
$('sp-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!CG) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? CG.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text and lines into outlines and try again.');
  P.svg = drawing(s); P.only = -1; if (P.item === 'roller') P.rpat = 'svg'; else P.ptype = 'svg'; say(`Loaded ${f.name}`); hard() };
ArtLib.target('stamps', 'Stamps', 'Uses it as the picture on a stamp pad, or on a roller', (s, n) => { if (P.item === 'holder') { P.item = 'kit'; panel() } ArtLib.feed($('sp-svg'), s, n) });
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => ask()));

/* ---------- 3D ---------- */
const host = $('sp-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = -.4, pit = .85, zoom = 1, raf = 0, junk = [], mats = [], span = [0, 0, 0];
const tint = () => { hemi.intensity = 1.3; mats.forEach(([m, key]) => { const c = P.cols[key] || P.cols.base; m.color.set(c.hex); Finish.apply(m, c.finish, [.5, .05, 0]) }) };
/* the parts lie side by side, a small gap apart. The two colours of one holder share a place. */
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  const groups = []; X.parts.forEach(p => { const g = /^Holder (grip|neck)$/.test(p.name) ? groups.find(q => q.holder) : null; if (g) g.parts.push(p); else groups.push({holder: /^Holder/.test(p.name), parts: [p]}) });
  groups.forEach(g => { const x0 = Math.min(...g.parts.map(p => p.bb.min[0])), x1 = Math.max(...g.parts.map(p => p.bb.max[0])), y0 = Math.min(...g.parts.map(p => p.bb.min[1])), y1 = Math.max(...g.parts.map(p => p.bb.max[1])); Object.assign(g, {x0, y0, W: x1 - x0, D: y1 - y0}) });
  const gap = 10, tot = groups.reduce((a, g) => a + g.W, 0) + gap * (groups.length - 1); let x = -tot / 2, dmax = 0;
  groups.forEach(g => { g.parts.forEach(p => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p.tris, 3)); geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .05, side: THREE.DoubleSide}); mats.push([m, p.key]); junk.push(geo, m); const me = new THREE.Mesh(geo, m);
    me.position.set(x - g.x0, -(g.y0 + g.D / 2), 0); all.add(me) }); x += g.W + gap; dmax = Math.max(dmax, g.D) });
  span = [tot, dmax, Math.max(...X.parts.map(p => p.H))]; all.position.set(0, 0, -span[2] / 2); tint() }
function render() { raf = 0; if (!ren || !X || X.empty) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const r = Math.hypot(span[0], span[1], span[2]) / 2 * .95, f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom;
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
const notesOf = n => { const e = $('sp-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); X = null; $('sp-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0;
  if (X.empty) { all.clear(); render(); $('sp-st').textContent = 'Nothing to show'; Shell.tell('stamps'); panel(); notesOf(X.notes); return }
  refresh(); render();
  $('sp-st').textContent = `${X.dims}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('stamps'); panel(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('sp-mf3').hidden = false;
const say = t => $('sp-msg').textContent = t;
async function save(name, data, type) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], type ? {type} : {})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const base = () => `stamp-${P.item}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ascii = s => s.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
/* the colour slot of each part: parts with the same colour share a slot, so the slicer sees one filament */
function onPlate(w) { const ps = w === 'all' || (!w && $('sp-which').value === 'all') ? X.parts : [X.parts[+(w || $('sp-which').value).slice(1)] || X.parts[0]], keys = [...new Set(X.parts.map(p => p.key))];
  return ps.map(p => { const c = P.cols[p.key] || P.cols.base; return {slot: keys.indexOf(p.key), name: ascii(c.name) || 'colour', rgb: rgb(c.hex), tris: p.tris, list: [p.tris], file: ps.length > 1 ? 'all-parts' : ascii(p.name)} }) }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const L = onPlate(), b = `${base()}-${L[0].file}`;
  if (ext === 'stl') save(b + '.stl', SG.stl(L)); else if (ext === 'step') save(b + '.step', SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'Stamps', .06, .9999999, 2e-4)); else save(b + '.3mf', SG.mf3(L, [P.bedX, P.bedY])) }
$('sp-stl').onclick = () => out('stl'); $('sp-step').onclick = () => out('step'); $('sp-mf3').onclick = () => out('3mf');

panel();
Shell.add('stamps', {base, json: () => strip(P), load, undo, redo, reset: () => load({...DEF(), svg: P.svg}), openFile: () => $('sp-file').click(), say, save, vol: () => X && !X.empty ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { yaw = -.4; pit = .85; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); CG = CoinGeom(THREE, w, SG.getTris); G = StampGeom(THREE, w, CG, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('sp-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__stamp = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...PRE[k](), svg: P.svg}), PRE: Object.keys(PRE), DEF,
  svg: async t => { P.svg = drawing(CG.parseSvg(t)); P.ptype = 'svg'; hard() },
  out: (ext, w) => { const L = onPlate(w); return ext === 'stl' ? [...SG.stl(L)] : SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'c', .06, .9999999, 2e-4) }, get P() { return P }, get X() { return X }};
}
