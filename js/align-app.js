/* Align: controls, views and export. Opens a model, shows how it prints at an angle (layer lines, heat maps), suggests angles, and exports it turned. */
{
const $ = id => document.getElementById(id), root = $('tool-align'), LS = 'align-maker-1', AG = AlignGeom;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design: angle and print settings (the model itself is not saved) ---------- */
const DEF = () => ({up: 'z', tilt: 0, azim: 0, spin: 0, h: .2, nozzle: .4, ovh: 45, mode: 'shaded', lines: false, edges: false, brush: 'off', rad: 8, tech: 'fdm', quality: 50, smode: 'off', saxis: 'x', lt: 90, la: 0, wk: 60, base: 'off', nfin: 4, fth: 1, fgap: .15, bt: 1, bmargin: 3, ears: 0, earR: 8, fdir: 'auto', coach: 'light', wd: 70, ws: 50, wt: 20, wg: 30, bedX: Prefs.v.bedX, bedY: Prefs.v.bedY, bedZ: Prefs.v.bedZ});
/* [label, min, max, step, unit] */
const R = {quality: ['Quick ↔ fine', 0, 100, 1, ''], lt: ['Load tilt from up', 0, 180, 1, '°'], la: ['Load heading', -180, 180, 1, '°'], wk: ['Strength counts', 0, 100, 1, ''], nfin: ['Fins', 1, 12, 1, ''], fth: ['Fin thickness', .4, 3, .1, 'mm'], fgap: ['Gap to the model', 0, .6, .05, 'mm'], bt: ['Plate thickness', .6, 4, .1, 'mm'], bmargin: ['Plate margin', 0, 20, 1, 'mm'], earR: ['Ear radius', 4, 20, 1, 'mm'], rad: ['Brush size', 1, 60, 1, 'mm'], tilt: ['Tilt', 0, 180, 1, '°'], azim: ['Tilt towards', -180, 180, 1, '°'], spin: ['Turn', -180, 180, 1, '°'], h: ['Layer height', .04, .6, .01, 'mm'], ovh: ['Overhang limit', 20, 70, 1, '°'],
  wd: ['Smooth surfaces', 0, 100, 1, ''], ws: ['Fewer supports', 0, 100, 1, ''], wt: ['Low and quick', 0, 100, 1, ''], wg: ['Grip on the plate', 0, 100, 1, ''], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm'], bedZ: ['Print height', 100, 500, 1, 'mm']};
const E = {up: ['z', 'y', 'x', '-z'], nozzle: [.2, .4, .6, .8], mode: ['shaded', 'steps', 'over'], brush: ['off', 'detail', 'clear', 'erase'], coach: ['off', 'light', 'full'], base: ['off', 'fins', 'pad'], tech: ['fdm', 'resin'], smode: ['off', 'axis', 'arrow'], saxis: ['x', 'y', 'z'], ears: [0, 1], fdir: ['auto', 'x', 'y']};
function clean(o) {
  const d = DEF(), p = {}; o = o && typeof o === 'object' ? o : {};
  for (const k in d) { const v = o[k], t = d[k];
    if (typeof v !== typeof t || (typeof v === 'number' && !Number.isFinite(v)) || (E[k] && !E[k].includes(v))) { p[k] = t; continue }
    p[k] = typeof v === 'number' && R[k] ? Math.min(R[k][2], Math.max(R[k][1], v)) : v }
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), ht = 0, MD = null, SUG = null, SG = null, clipN = 0, clipAll = true, busy = false, buf = null;
const set = () => ({h: P.h, lw: P.nozzle * 1.05, ovh: P.ovh, bedZ: P.bedZ}), pct = v => v < .0005 ? '0%' : v < .01 ? '<1%' : Math.round(v * 100) + '%', mm = v => (v >= 100 ? v.toFixed(0) : v.toFixed(1));

/* ---------- panel ---------- */
const sl = (k, label) => { const [l, a, b, s, u] = R[k], v = +P[k].toFixed(3), id = 'al-' + k;
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}">${u}</span><input type="range" data-p="${k}" min="${a}" max="${b}" step="${s}" value="${v}" aria-label="${label || l}"></div>` };
const seg = (k, label, o) => `<div class="seg${o.length > 3 ? ' many' : ''}">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-val="${v}" aria-pressed="${String(P[k]) === String(v)}">${l}</button>`).join('')}</div></div>`;
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const same = (o, q) => { const a = AG.matrix(o), b = AG.matrix(q); return a.every((v, i) => Math.abs(v - b[i]) < .01) };
const modelBody = () => `<button class="wide full" data-act="open">${MD ? 'Choose another model' : 'Open a model (STL, OBJ or 3MF)'}</button>` + (MD
  ? help(`${esc(MD.name)}: ${MD.M.n.toLocaleString()} triangles, ${(MD.M.bb.max.map((v, i) => v - MD.M.bb.min[i])).map(mm).join(' × ')} mm`, 1) + seg('up', 'Which way is up in the file', [['z', 'Z'], ['y', 'Y'], ['x', 'X'], ['-z', 'Upside down']])
    + `<div class="r"><label for="al-size">Size of the model</label><span class="num"><input type="number" id="al-size" data-sc min="0.01" max="100000" step="any" value="${+(MD.scale * 100).toFixed(2)}">%</span></div>` + (MD.rep && !fits(MD.rep) ? help('This model does not fit the bed at this angle.', 1) : '')
    + `<div class="add"><button data-act="fit" ${MD.rep ? '' : 'disabled'}>Fit to the bed</button><button data-act="mm">Model is in metres: ×1000</button><button data-act="drop">Remove the model</button></div>`
  : help('Opens the model you want to print. It stays in this window and is not saved with the design, so open it again next time. You can also drop a file on the 3D view.', 1));
const orientBody = () => sl('tilt') + sl('azim') + sl('spin') + `<div class="add"><button data-act="asis">As loaded</button><button data-act="flip">Upside down</button><button data-act="flat" ${MD ? '' : 'disabled'}>Largest flat face down</button><button data-act="fitspin" ${MD ? '' : 'disabled'}>Smallest footprint</button></div>`
  + help('Layer steps show on gentle slopes, such as the top of a head or an arm. Walls and flat faces stay smooth. Try a few angles and watch the Steps view change.', 1);
const zonesBody = () => seg('brush', 'Brush', [['off', 'Off'], ['detail', 'Detail'], ['clear', 'Keep clear'], ['erase', 'Erase']]) + sl('rad')
  + `<div class="add"><button data-act="guess" ${MD ? '' : 'disabled'}>Guess detail areas</button><button data-act="wipe" ${MD && MD.zone ? '' : 'disabled'}>Clear all marks</button></div>`
  + help('Pick Detail and drag on the model to paint the surfaces that must look smooth, such as a face, an arm or a dome. Keep clear marks surfaces where support scars would hurt. Best angles then count detail five times and keep-clear four times. Turn the brush Off, or use the right mouse button, to turn the model. Marks stay with the model in this window and are not part of Undo.', 1);
const baseBody = () => seg('base', '', [['off', 'Off'], ['fins', 'Plate and fins'], ['pad', 'Plate only']]) + (P.base === 'off' ? help('Adds a thin plate under the model, and optionally breakaway fins that hold it at its angle. The plate and fins are exported as separate bodies. Other overhang supports are left to the slicer.', 1)
  : (P.base === 'fins' ? sl('nfin') + sl('fth') + sl('fgap') + seg('fdir', 'Fins run', [['auto', 'Along the long side'], ['x', 'Along X'], ['y', 'Along Y']]) : '') + sl('bt') + sl('bmargin') + seg('ears', 'Mouse ears', [[0, 'Off'], [1, 'On']]) + (P.ears ? sl('earR') : '')
  + help(P.base === 'fins' ? 'Each fin is a thin blade from the plate up to the underside of the model, with a small gap at the top so it breaks away. Fins are left out where the underside is painted, and where the gap is under 0.8 mm. A fin is only as good as the slicer\'s first layers over it: check the preview, then test print. These values are untested.' : 'A plain plate under the model for grip and warping. The model rests on it where it touches.', 1)
  + (MD && MD.base && P.base === 'fins' ? help(MD.base.runs ? `${MD.base.runs} fin pieces made.` : 'No fins fit: the underside touches the plate, is painted, or is too close. Try a steeper angle or fewer painted areas.', 1) : ''));
const loads = () => P.smode === 'axis' ? [{x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1]}[P.saxis]] : P.smode === 'arrow' ? [AG.loadVec(P.lt, P.la)] : null;
const strengthBody = () => seg('smode', '', [['off', 'Off'], ['axis', 'Strong axis'], ['arrow', 'Load arrow']])
  + (P.smode === 'axis' ? seg('saxis', 'The load runs along the model\'s', [['x', 'X'], ['y', 'Y'], ['z', 'Z']]) : '') + (P.smode === 'arrow' ? sl('lt') + sl('la') : '') + (P.smode !== 'off' ? sl('wk') : '')
  + (P.smode !== 'off' && MD && MD.rep ? help(`At this angle ${pct(AG.across(AG.upOf(P), loads()))} of the load pulls across the layers. Plastic is weakest between layers, so lower is stronger. 0% means the load runs along the layers.`, 1) : '')
  + help(P.smode === 'off' ? 'Layers bond to each other less well than the plastic holds along a layer, so a part is weakest when it is pulled apart across the layers. Choose the direction the part will be pulled, and the best angles favour keeping that direction along the layers. Strong axis picks one of the model\'s own axes. Load arrow lets you point it anywhere and shows it in the 3D view. Both are estimates, not a strength test.' : 'The arrow in the 3D view shows the pull. Best angles count how far it goes across the layers.', 1);
const nowStat = () => { const r = MD.rep, t = AG.timeEstimate(MD.M, r, set(), {quality: P.quality, strong: P.smode !== 'off'}); return {layers: r.layers, height: r.size[2], seen: r.seen, support: r.support, bed: r.bed, secs: t.seconds, across: P.smode !== 'off' ? AG.across(AG.upOf(P), loads()) : null} };
const compareBody = () => { if (!MD || !MD.rep) return help('Open a model first.', 1); const a = MD.cmp, n = nowStat(), row = (l, f) => `<tr><th>${l}</th><td>${a ? f(a.s) : ''}</td><td>${f(n)}</td></tr>`;
  return `<div class="add"><button data-act="keepa">Keep this angle as A</button>${a ? '<button data-act="backa">Go back to A</button><button data-act="clra">Clear A</button>' : ''}</div>`
    + (a ? `<table class="cmp"><tr><td></td><th>A</th><th>Now</th></tr>${row('Layers', s => s.layers.toLocaleString())}${row('Height', s => mm(s.height) + ' mm')}${row('Steps show on', s => pct(s.seen))}${row('Needs support', s => pct(s.support))}${row('On the plate', s => pct(s.bed))}${row('Time, about', s => AG.hms(s.secs))}${n.across !== null ? row('Load across layers', s => s.across === null ? '' : pct(s.across)) : ''}</table>` : '')
    + help(a ? 'A is the angle you kept. Change the angle and compare the numbers; Go back to A returns to it.' : 'Keep an angle, then try another and compare them side by side.', 1) };
const adviceOpts = () => ({quality: P.quality, nozzle: P.nozzle, tech: P.tech, strong: P.smode !== 'off'});
const adviceBody = () => { if (!MD || !MD.rep) return help('Open a model to get advice for it.', 1); const a = AG.advise(MD.rep, {...set(), lw: P.nozzle * 1.05}, adviceOpts()), t = AG.timeEstimate(MD.M, MD.rep, set(), adviceOpts());
  return sl('quality') + help(`About ${AG.hms(t.seconds)} at ${P.h} mm layers, from the plastic alone (no supports, brim or warm-up). A rough guide.`, 1)
    + `<div class="add"><button data-act="usegh" ${Math.abs(a.h - P.h) < 1e-9 ? 'disabled' : ''}>Use ${a.h} mm layers</button><button data-act="sheet">Save settings sheet</button></div>`
    + `<ul class="adv">${a.rows.map(([k, v, w]) => `<li><b>${esc(k)}</b> ${esc(v)}<small>${esc(w)}</small></li>`).join('')}</ul>` + help('These are starting points from the shape and your layer height, not tested presets. Turn them into slicer settings yourself, and trust a test print over this list.', 1) };
const WHY = {'Strongest': 'Keeps your load along the layers, where the plastic is strongest.', 'Best balance': 'Gives the best mix of what you asked for.', 'Smoothest surface': 'Layer steps show on the least surface here.', 'Fewest supports': 'Leaves the least surface hanging out past the limit.', 'Lowest and quickest': 'Shortest model, so fewer layers.', 'Steadiest on the plate': 'The most surface rests flat on the plate.'};
const suggestBody = () => sl('wd') + sl('ws') + sl('wt') + sl('wg') + `<button class="wide full" data-act="find" ${MD ? '' : 'disabled'}>Find the best angles</button>`
  + (SUG ? `<ul class="sug">${SUG.map((c, i) => `<li><button data-sug="${i}" aria-pressed="${same(c.o, P)}"><b>${esc(c.name)}</b>${P.coach === 'full' && WHY[c.name] ? `<small>${WHY[c.name]}</small>` : ''}<small>${c.r.layers} layers, ${mm(c.r.size[2])} mm tall. Steps show on ${pct(c.r.seen)} of the surface, supports on ${pct(c.r.support)}${c.across !== undefined ? `, ${pct(c.across)} of the load across the layers` : ''}.</small></button></li>`).join('')}</ul>` + help('These are estimates from the shape alone. Look at each one in the Steps and Overhangs views before you choose.', 1)
    : help(MD ? 'Choose what matters most, then find the best angles. Each one is tried with your layer height and nozzle.' : 'Open a model first.', 1));
const printBody = () => seg('tech', 'Printer type', [['fdm', 'FDM (filament)'], ['resin', 'Resin']]) + seg('nozzle', 'Nozzle', E.nozzle.map(v => [v, v + ' mm'])) + sl('h') + `<div class="add">${[['Fine', .12], ['Standard', .2], ['Draft', .28]].map(([l, v]) => `<button data-h="${v}">${l} ${v}</button>`).join('')}</div>` + sl('ovh')
  + help(P.h > P.nozzle * .8 + 1e-9 ? `A layer taller than 80% of the nozzle (${(P.nozzle * .8).toFixed(2)} mm) bonds badly.` : 'Finer layers show less stepping and take longer. Keep layers at most 80% of the nozzle width.', 1)
  + help('The overhang limit is how far a downward surface may lean out from a wall before it needs support. 45° is a safe start; good cooling can allow 55° or more.', 1);
const secs = [
  ['model', 'Model', modelBody, () => MD ? esc(MD.name).slice(0, 18) : ''],
  ['orient', 'Angle', orientBody, () => `${P.tilt.toFixed(0)}° tilt`],
  ['zones', 'Detail zones', zonesBody, () => P.brush !== 'off' ? {detail: 'Painting detail', clear: 'Painting keep clear', erase: 'Erasing'}[P.brush] : MD && MD.zone ? 'marked' : ''],
  ['compare', 'Compare angles', compareBody, () => MD && MD.cmp ? 'A kept' : ''],
  ['base', 'Base and fins', baseBody, () => ({off: '', fins: 'plate and fins', pad: 'plate'})[P.base]],
  ['strength', 'Strength', strengthBody, () => ({off: '', axis: 'strong axis ' + P.saxis.toUpperCase(), arrow: 'load arrow'})[P.smode]],
  ['suggest', 'Best angles', suggestBody, () => SUG ? SUG.length + ' found' : ''],
  ['print', 'Print settings', printBody, () => `${P.h} mm layers, ${P.nozzle} mm nozzle`],
  ['advice', 'Settings advice', adviceBody, () => MD && MD.rep ? AG.hms(AG.timeEstimate(MD.M, MD.rep, set(), adviceOpts()).seconds) : ''],
  ['printer', 'Printer', () => sl('bedX') + sl('bedY') + sl('bedZ') + help('Changing the printer under Settings updates all the tools at once.', 1), () => `${P.bedX} × ${P.bedY} mm`],
  ['coach', 'Coach', () => seg('coach', '', [['off', 'Off'], ['light', 'Light'], ['full', 'Full']]) + help('Light shows one short tip under the 3D view. Full adds the reason behind it and behind each suggested angle. Off hides them.', 1), () => ({off: 'off', light: 'light', full: 'full'})[P.coach]]];
const COLS = {1: [['model', 'orient', 'zones', 'strength', 'suggest', 'compare', 'base', 'print', 'advice', 'printer', 'coach']], 2: [['model', 'orient', 'zones', 'strength', 'suggest', 'compare'], ['base', 'print', 'advice', 'printer', 'coach']], 3: [['model', 'orient', 'zones', 'strength'], ['suggest', 'compare', 'base'], ['print', 'advice', 'printer', 'coach']]};
const opens = Panels.open('align-maker-open', ['model', 'orient', 'zones', 'suggest']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.innerHTML = t } } });
let paneling = false;
function panel() {
  if (paneling) return; paneling = true; // taking out a focused box can fire its change event, which must not draw again
  try { drawPanel() } finally { paneling = false } }
function drawPanel() {
  const c = $('al-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = COLS[Panels.n].map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details data-t="${id}" data-g="design" ${opens.is(id) ? 'open' : ''}>${Panels.head(id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps() }
const steps = () => { $('al-undo').disabled = !hist.length; $('al-redo').disabled = !fut.length };
Panels.onChange(() => panel());
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
let pend = 0; const soon = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; update() }) }; // a slider can fire faster than a big model can be worked out
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, hard = () => { update(); panel(); commit() };
const load = o => { P = clean(o); SUG = null; if (MD) remount(); hard() };

/* ---------- editing ---------- */
const setP = (k, v) => { P[k] = v; if (['h', 'nozzle', 'ovh', 'up', 'smode', 'saxis', 'lt', 'la', 'wk'].includes(k)) SUG = null };
root.addEventListener('input', e => { const t = e.target, k = t.dataset.p; if (!k || !R[k]) return; const v = parseFloat(t.value); if (!Number.isFinite(v) || v < R[k][1] || v > R[k][2]) return;
  setP(k, v); root.querySelectorAll(`[data-p="${k}"]`).forEach(x => { if (x !== t) x.value = v }); sums(); soon(); later() });
root.addEventListener('change', e => { if (e.target.id === 'al-lines' || e.target.id === 'al-edges') { P[e.target.id === 'al-lines' ? 'lines' : 'edges'] = e.target.checked; paint(); return commit() } if (e.target.dataset.sc !== undefined) return resize(parseFloat(e.target.value) / 100); if (e.target.dataset.p) { panel(); commit() } });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.v) return focusView(d.v);
  if (d.mode) { P.mode = d.mode; paint(); return commit() }
  if (d.seg) { const v = d.seg === 'nozzle' || d.seg === 'ears' ? +d.val : d.val; if (d.seg === 'tech' && v !== P.tech) { Object.assign(P, v === 'resin' ? {h: .05, ovh: 30} : {h: .2, ovh: 45}); SUG = null } if (d.seg === 'up') { setP('up', v); if (MD) { remount(); SUG = null } return hard() } setP(d.seg, v); return hard() }
  if (d.h) { setP('h', +d.h); return hard() }
  if (d.sug) { const c = SUG[+d.sug]; if (c) { Object.assign(P, {tilt: c.o.tilt, azim: c.o.azim, spin: c.o.spin}); return hard() } return }
  switch (d.act) {
    case 'open': return $('al-model').click();
    case 'drop': MD = null; SUG = null; clear(); say('Removed the model'); return hard();
    case 'asis': Object.assign(P, {tilt: 0, azim: 0, spin: 0}); return hard();
    case 'flip': { const u = AG.upOf(P), o = AG.fromUp([-u[0], -u[1], -u[2]], P.spin); Object.assign(P, o); return hard() }
    case 'flat': { const f = MD && AG.flatFaces(MD.M, 1)[0]; if (!f) return say('No large flat face was found.'); const o = AG.fromUp(f, AG.bestSpin(MD.M, f)); Object.assign(P, o); return hard() }
    case 'fitspin': if (MD) { const u = AG.upOf(P); Object.assign(P, AG.fromUp(u, AG.bestSpin(MD.M, u))); hard() } return;
    case 'find': return find();
    case 'paint': { if (!MD) return say('Open a model first.'); setP('brush', P.brush === 'off' ? 'detail' : 'off'); hard(); const z = root.querySelector('details[data-t=zones]'); if (z && P.brush !== 'off') { z.open = true; z.scrollIntoView({block: 'nearest'}) } paint(); return }
    case 'keepa': if (MD && MD.rep) { MD.cmp = {o: {tilt: P.tilt, azim: P.azim, spin: P.spin}, s: nowStat()}; say('Kept this angle as A.') } return panel();
    case 'backa': if (MD && MD.cmp) { Object.assign(P, MD.cmp.o); return hard() } return;
    case 'clra': if (MD) MD.cmp = null; return panel();
    case 'usegh': if (MD && MD.rep) { setP('h', AG.advise(MD.rep, {...set(), lw: P.nozzle * 1.05}, adviceOpts()).h); return hard() } return;
    case 'sheet': return sheet();
    case 'guess': if (MD) { const g = AG.guessDetail(MD.M); if (!MD.zone) MD.zone = new Uint8Array(MD.M.n); let c = 0; for (let t = 0; t < g.length; t++) if (g[t] && !MD.zone[t]) { MD.zone[t] = 1; c++ } zonesDone(c ? `Marked ${c.toLocaleString()} triangles as detail. Paint or erase to correct the guess.` : 'No curved, upward-facing areas were found. Paint the detail by hand.') } return;
    case 'wipe': if (MD) { MD.zone = null; zonesDone('Cleared all marks.') } return;
    case 'fit': if (MD && MD.rep) { const z = MD.rep.size, f = Math.min(P.bedZ / z[2], Math.max(Math.min(P.bedX / z[0], P.bedY / z[1]), Math.min(P.bedX / z[1], P.bedY / z[0]))) * .95; resize(MD.scale * f, `Scaled to ${(MD.scale * f * 100).toFixed(1)}% so it fits the bed.`) } return;
    case 'mm': if (MD) resize(MD.scale * 1000, 'Made ×1000.'); return;
  } });
function zonesDone(msg) { if (!MD) return; MD.zver = (MD.zver || 0) + 1; if (MD.zone && !MD.zone.some(v => v)) MD.zone = null; AG.setZones(MD.M, MD.zone); zn(); SUG = null; if (msg) say(msg); hard() }
function resize(k, msg) { if (!MD || !(k > 1e-6) || !(k < 1e6)) return panel(); MD.scale = k; SUG = null; remount(); if (msg) say(msg); hard() }
const goto = s => { last = s; P = clean(JSON.parse(s)); SUG = null; if (MD) remount(); try { localStorage.setItem(LS, last) } catch (e) {} panel(); update() },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); slopes(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- the model ---------- */
// the file's own up axis, turned to z (the same turns as the Base maker)
function upFix(t, up, k = 1) { if (up === 'z' && k === 1) return t; const o = new Float32Array(t.length);
  for (let i = 0; i < t.length; i += 3) { const x = t[i] * k, y = t[i + 1] * k, z = t[i + 2] * k; if (up === 'z') { o[i] = x; o[i + 1] = y; o[i + 2] = z } else if (up === 'y') { o[i] = x; o[i + 1] = -z; o[i + 2] = y } else if (up === 'x') { o[i] = -z; o[i + 1] = y; o[i + 2] = x } else { o[i] = x; o[i + 1] = -y; o[i + 2] = -z } } return o }
// a model in metres or centimetres arrives tiny: the unit that makes it 20 to 300 mm is the likely one
function guessScale(raw) { let lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30]; for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++) { const v = raw[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v }
  const d = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); if (!(d > 0) || d >= 5) return {k: 1, d};
  for (const k of [1000, 100, 10, 25.4]) if (d * k >= 20 && d * k <= 300) return {k, d}; return {k: 1, d} }
function adopt(raw, name) { const g = guessScale(raw), M = AG.prep(upFix(raw, P.up, g.k)); MD = {raw, M, name, scale: g.k}; SUG = null; Object.assign(P, {tilt: 0, azim: 0, spin: 0}); clipAll = true; mount();
  say(g.k === 1 ? `Opened ${name}` : `${name} was only ${g.d.toPrecision(2)} mm across, so it looks like ${g.k === 1000 ? 'metres' : g.k === 100 ? 'centimetres' : g.k === 25.4 ? 'inches' : 'a different unit'}. I made it ${g.k === 25.4 ? '' : '×'}${g.k} (${(g.d * g.k).toFixed(0)} mm). Change Size under Model if that is wrong.`); hard() }
async function openModel(f) { if (!f) return;
  try { say('Reading the model…'); adopt(await BaseModel.read(f), f.name) }
  catch (x) { console.error(x); say(x && x.message || 'That model could not be read.') } }
function remount() { try { MD.M = AG.prep(upFix(MD.raw, P.up, MD.scale)); if (MD.zone && MD.zone.length === MD.M.n) AG.setZones(MD.M, MD.zone); else MD.zone = null; mount() } catch (x) { say(x.message) } }
const fits = r => r.size[2] <= P.bedZ && (r.size[0] <= P.bedX && r.size[1] <= P.bedY || r.size[0] <= P.bedY && r.size[1] <= P.bedX);
$('al-model').onchange = e => { const f = e.target.files[0]; e.target.value = ''; openModel(f) };
$('al-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || typeof o.tilt !== 'number') throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not an Align design.') } };

/* ---------- finding angles ---------- */
function find() { if (!MD || busy) return; busy = true; say('Trying the angles…');
  setTimeout(() => { try { const s = set(), L = AG.suggest(MD.M, s, {detail: P.wd, support: P.ws, speed: P.wt, grip: P.wg, strength: P.smode === 'off' ? 0 : P.wk, loads: loads()});
      SUG = L.map(c => { const o = AG.fromUp(c.u, AG.bestSpin(MD.M, c.u)); return {name: c.name, o, across: c.across, r: AG.report(MD.M, o, s)} }); say(`Found ${SUG.length} angles. Pick one to try it.`) }
    catch (x) { console.error(x); say('The angles could not be tried for this model.') } busy = false; panel() }, 30) }

/* ---------- 3D ---------- */
const host = $('al-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 12000); cam.up.set(0, 0, 1); scene.add(cam);
const all = new THREE.Group(); scene.add(all);
let yaw = .5, pit = .6, zoom = 1, raf = 0, mesh = null, grid = null, geo = null;
const U = {uH: {value: .2}, uMode: {value: 0}, uLines: {value: 0}, uEdges: {value: 0}, uClip: {value: 1e9}, uBase: {value: new THREE.Color('#c4c8cf')}};
const mat = new THREE.ShaderMaterial({uniforms: U, side: THREE.DoubleSide,
  vertexShader: 'attribute vec3 heat; attribute float zn; varying float vZn; varying vec3 vN; varying vec3 vC; varying float vZ; void main(){ vN = normalize(normalMatrix * normal); vC = heat; vZn = zn; vec4 w = modelMatrix * vec4(position,1.0); vZ = w.z; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uH, uClip, uLines, uEdges; uniform int uMode; uniform vec3 uBase; varying vec3 vN; varying vec3 vC; varying float vZ; varying float vZn;
    void main(){ if (vZ > uClip) discard; if (!gl_FrontFacing && uClip < 1e8) { gl_FragColor = vec4(.96,.62,.28,1.0); return; }
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float l = .38 + .55 * max(dot(n, normalize(vec3(-.4,.55,.75))), 0.0) + .25 * max(dot(n, normalize(vec3(.7,-.2,.4))), 0.0);
      vec3 c = uMode == 0 ? uBase * l : mix(vC * (.5 + .5 * l), vC, .35);
      if (vZn > .5) c = mix(c, vZn < 1.5 ? vec3(.15,.5,1.0) : vec3(.85,.3,.85), .5);
      if (uLines > .5) { float q = vZ / uH, t = fract(q), w = fwidth(q), fade = 1.0 - smoothstep(.25, .7, w); c *= 1.0 - .38 * fade * (1.0 - smoothstep(0.0, .22, t)); c *= 1.0 - .05 * fade * step(.5, fract(q * .5)); }
      if (uEdges > .5) { float q = vZ / uH, w = max(fwidth(q), 1e-6), d = abs(fract(q + .5) - .5) / w, line = (1.0 - smoothstep(.4, 1.3, d)) * (1.0 - smoothstep(.22, .42, w)); // a thin line at every layer, as sharp as the screen allows
        float Q = q / 10.0, W = w / 10.0, D = abs(fract(Q + .5) - .5) / W, major = (1.0 - smoothstep(.6, 1.8, D)) * (1.0 - smoothstep(.22, .42, W)); // and a stronger one every ten layers
        c = mix(c, vec3(.03, .04, .06), clamp(max(line * .8, major), 0.0, 1.0)); }
      gl_FragColor = vec4(c, 1.0); }`});
function gridBuild() { if (grid) { all.remove(grid); grid.geometry.dispose(); grid.material.dispose() }
  const w = P.bedX, d = P.bedY, pts = []; for (let x = -Math.floor(w / 20) * 10; x <= w / 2 + 1e-6; x += 10) pts.push(x, -d / 2, 0, x, d / 2, 0); for (let y = -Math.floor(d / 20) * 10; y <= d / 2 + 1e-6; y += 10) pts.push(-w / 2, y, 0, w / 2, y, 0);
  pts.push(-w / 2, -d / 2, 0, w / 2, -d / 2, 0, w / 2, -d / 2, 0, w / 2, d / 2, 0, w / 2, d / 2, 0, -w / 2, d / 2, 0, -w / 2, d / 2, 0, -w / 2, -d / 2, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); grid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color: new THREE.Color(Shell.color('--mut', root)), transparent: true, opacity: .28})); all.add(grid) }
function clear() { baseClear(); if (mesh) { all.remove(mesh); mesh = null } if (geo) { geo.dispose(); geo = null } buf = null; paint() }
function mount() { clear(); const M = MD.M, nrm = new Float32Array(M.n * 9);
  for (let t = 0; t < M.n; t++) for (let k = 0; k < 3; k++) { nrm[t * 9 + k * 3] = M.nrm[t * 3]; nrm[t * 9 + k * 3 + 1] = M.nrm[t * 3 + 1]; nrm[t * 9 + k * 3 + 2] = M.nrm[t * 3 + 2] }
  buf = new Float32Array(M.n * 9); geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(M.tris, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setAttribute('heat', new THREE.BufferAttribute(buf, 3)); geo.setAttribute('zn', new THREE.BufferAttribute(new Float32Array(M.n * 3), 1)); zn(true);
  mesh = new THREE.Mesh(geo, mat); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; all.add(mesh) }
function zn(all) { if (!geo || !MD) return; const a = geo.attributes.zn.array, z = MD.zone; if (all) for (let t = 0; t < MD.M.n; t++) { const v = z ? z[t] : 0; a[t * 3] = a[t * 3 + 1] = a[t * 3 + 2] = v } else a.fill(0), z && z.forEach((v, t) => { if (v) a[t * 3] = a[t * 3 + 1] = a[t * 3 + 2] = v }); geo.attributes.zn.needsUpdate = true; ask() }
function render() { raf = 0; if (!ren) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  const sz = MD && MD.pl ? MD.pl.size : [60, 60, 60], r = Math.max(Math.hypot(sz[0], sz[1], sz[2]) / 2 * 1.15, 25), f = cam.fov * Math.PI / 360, d = r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * cam.aspect))) * zoom, zc = sz[2] / 2;
  cam.position.set(Math.sin(yaw) * Math.cos(pit) * d, -Math.cos(yaw) * Math.cos(pit) * d, zc + Math.sin(pit) * d); cam.lookAt(0, 0, zc); cam.setViewOffset(w, h, 0, h * .03, w, h);
  ren.setClearColor(0x000000, 0); ren.render(scene, cam) }
const ask = () => { if (!raf) raf = requestAnimationFrame(render) };
{ const pts = new Map(); let pd = 0;
  let brushId = -1, strokeHit = false, pend2 = null;
  const painting = e => MD && P.brush !== 'off' && e.button === 0 && !e.shiftKey && pts.size === 0;
  function dab() { const e = pend2; pend2 = null; if (!e || !MD || !mesh) return; const b = host.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); mesh.updateMatrixWorld(true);
    const h = rc.intersectObject(mesh)[0]; if (!h) return; const M = MD.M, p = mesh.worldToLocal(h.point.clone()), t0 = h.faceIndex, nx = M.nrm[t0 * 3], ny = M.nrm[t0 * 3 + 1], nz = M.nrm[t0 * 3 + 2], r2 = P.rad * P.rad, v = P.brush === 'detail' ? 1 : P.brush === 'clear' ? 2 : 0;
    if (!MD.zone) { if (!v) return; MD.zone = new Uint8Array(M.n) } const z = MD.zone, a = geo.attributes.zn.array; let hit = false;
    for (let t = 0; t < M.n; t++) { if (!M.area[t] || z[t] === v) continue; const dx = M.cen[t * 3] - p.x, dy = M.cen[t * 3 + 1] - p.y, dz = M.cen[t * 3 + 2] - p.z; if (dx * dx + dy * dy + dz * dz > r2) continue; if (M.nrm[t * 3] * nx + M.nrm[t * 3 + 1] * ny + M.nrm[t * 3 + 2] * nz < .3) continue; z[t] = v; a[t * 3] = a[t * 3 + 1] = a[t * 3 + 2] = v; hit = true }
    if (hit) { strokeHit = true; geo.attributes.zn.needsUpdate = true; ask() } }
  const dabSoon = e => { if (!pend2) requestAnimationFrame(dab); pend2 = e };
  host.addEventListener('contextmenu', e => { if (MD && P.brush !== 'off') e.preventDefault() });
  host.addEventListener('pointerdown', e => { if (e.target.closest('.fold,button,.shine,label') || !host.classList.contains('on')) return; if (painting(e)) { brushId = e.pointerId; strokeHit = false; host.setPointerCapture(e.pointerId); return dabSoon(e) } pts.set(e.pointerId, e); host.setPointerCapture(e.pointerId) });
  host.addEventListener('pointermove', e => { if (e.pointerId === brushId) return dabSoon(e); const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) { yaw -= (e.clientX - o.clientX) * .008; pit = Math.min(1.55, Math.max(-1.55, pit + (e.clientY - o.clientY) * .008)) } pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pd) zoom = Math.min(4, Math.max(.2, zoom * pd / d)); pd = d } ask() });
  const up = e => { if (e.pointerId === brushId) { brushId = -1; if (strokeHit) zonesDone(); return } pts.delete(e.pointerId); pd = 0 }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('wheel', e => { if (!host.classList.contains('on')) return; e.preventDefault(); zoom = Math.min(4, Math.max(.2, zoom * Math.exp(e.deltaY * .001))); ask() }, {passive: false});
  host.addEventListener('dragover', e => { e.preventDefault() }); host.addEventListener('drop', e => { e.preventDefault(); openModel(e.dataTransfer.files[0]) }) }
new ResizeObserver(() => { slopes(); render() }).observe(host.parentNode); new ResizeObserver(() => render()).observe(host);
addEventListener('hashchange', () => { if (!root.hidden) { slopes(); ask() } });

/* the look of the model: mode, layer lines, section */
function paint() { const m = P.mode; U.uMode.value = m === 'shaded' ? 0 : 1; U.uLines.value = P.lines ? 1 : 0; U.uEdges.value = P.edges ? 1 : 0; U.uH.value = P.h; U.uClip.value = MD && !clipAll ? clipN * P.h - 1e-4 : 1e9;
  root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); $('al-lines').checked = P.lines; const pb = root.querySelector('[data-act=paint]'); if (pb) pb.setAttribute('aria-pressed', P.brush !== 'off'); $('al-edges').checked = P.edges;
  if (MD && m !== 'shaded' && buf) { AG.heat(MD.M, P, set(), m, buf); geo.attributes.heat.needsUpdate = true }
  const g = $('al-lgd'); g.hidden = !MD || m === 'shaded';
  if (m === 'steps') g.innerHTML = `Layer steps<i></i><span><span>none</span><span>tall</span></span><span style="display:block;margin-top:3px">Red: steps as tall as a ${AG.STEP_RED} mm layer</span>`;
  else if (m === 'over') g.innerHTML = `Overhangs<i></i><span><span>safe</span><span>over ${P.ovh}°</span></span><span style="display:block;margin-top:3px"><em></em>On the plate</span>`;
  ask() }
const clip = () => { const bar = $('al-clipbar'), n = $('al-clip'); bar.hidden = !MD || !MD.rep; if (!MD || !MD.rep) return; const L = Math.min(3000, MD.rep.layers); n.max = L; if (clipAll) clipN = L; clipN = Math.min(clipN, L); n.value = clipN; $('al-clipn').textContent = clipAll ? `all ${L}` : `${clipN} of ${L}` };
$('al-clip').oninput = e => { clipN = +e.target.value; clipAll = clipN >= +e.target.max; clip(); paint() };

/* ---------- base and fins: built a moment after the angle stops changing, and shown under the model ---------- */
let arrow = null, bgrp = null, bmat = null, bt0 = 0;
const bkey = () => JSON.stringify([P.tilt, P.azim, P.spin, P.up, MD.scale, P.h, P.base, P.nfin, P.fth, P.fgap, P.bt, P.bmargin, P.ears, P.earR, P.fdir, MD.zver || 0]);
function baseClear() { if (bgrp) { all.remove(bgrp); bgrp.traverse(o => o.geometry && o.geometry.dispose()); bgrp = null } if (MD) { MD.base = null; MD.bkey = '' } }
function baseMesh(tris, color) { const n = tris.length / 9, g = new THREE.BufferGeometry(), nm = new Float32Array(tris.length);
  for (let t = 0; t < n; t++) { const o = t * 9, ux = tris[o + 3] - tris[o], uy = tris[o + 4] - tris[o + 1], uz = tris[o + 5] - tris[o + 2], vx = tris[o + 6] - tris[o], vy = tris[o + 7] - tris[o + 1], vz = tris[o + 8] - tris[o + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; for (let k = 0; k < 3; k++) { nm[o + k * 3] = x; nm[o + k * 3 + 1] = y; nm[o + k * 3 + 2] = z } }
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(tris), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nm, 3)); g.setAttribute('heat', new THREE.BufferAttribute(new Float32Array(tris.length), 3)); g.setAttribute('zn', new THREE.BufferAttribute(new Float32Array(n * 3), 1));
  const m = new THREE.ShaderMaterial({uniforms: {uH: U.uH, uMode: {value: 0}, uLines: U.uLines, uEdges: {value: 0}, uClip: U.uClip, uBase: {value: new THREE.Color(color)}}, side: THREE.DoubleSide, vertexShader: mat.vertexShader, fragmentShader: mat.fragmentShader});
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; return me }
function baseBuild() { if (!MD || P.base === 'off' || !MD.M) return; const k = bkey(); if (MD.bkey === k) return;
  try { const o = AG.oriented(MD.M, P), b = AG.makeBase(o.tris, set(), {mode: P.base, margin: P.bmargin, bt: P.bt, fins: P.nfin, ft: P.fth, fgap: P.fgap, ears: !!P.ears, earR: P.earR, dir: P.fdir}, MD.M.zone);
    baseClear(); bgrp = new THREE.Group(); bgrp.add(baseMesh([...b.plate, ...b.ears], '#d9b86c')); const fa = [].concat(...b.fins); if (fa.length) bgrp.add(baseMesh(fa, '#e07a5f')); all.add(bgrp); MD.base = b; MD.bkey = k; update(); ask() }
  catch (x) { console.error(x); say('The base could not be made for this model.') } }
function loadArrow() { if (arrow) { all.remove(arrow); arrow = null } if (!MD || !MD.pl || P.smode === 'off') return ask(); const L = loads()[0], R = MD.pl.R, d = new THREE.Vector3(R[0] * L[0] + R[1] * L[1] + R[2] * L[2], R[3] * L[0] + R[4] * L[1] + R[5] * L[2], R[6] * L[0] + R[7] * L[1] + R[8] * L[2]).normalize(), sz = MD.pl.size, len = Math.max(sz[0], sz[1], sz[2]) * .7, c = new THREE.Vector3(0, 0, sz[2] / 2);
  arrow = new THREE.ArrowHelper(d, c.clone().addScaledVector(d, -len / 2), len, 0xffc83d, len * .22, len * .1); all.add(arrow); ask() }
function baseSoon() { clearTimeout(bt0); if (!MD || P.base === 'off') return baseClear(); if (MD.bkey !== bkey()) { if (bgrp) bgrp.visible = false; bt0 = setTimeout(baseBuild, 250) } else if (bgrp) bgrp.visible = true }
const baseNote = () => { const b = MD && MD.base; if (!b || P.base === 'off') return []; const z = MD.rep.size[2] + b.q.bt, w = b.size[0], d = b.size[1], fit = z <= P.bedZ && (w <= P.bedX && d <= P.bedY || w <= P.bedY && d <= P.bedX);
  return [`Base: plate ${mm(w)} × ${mm(d)} mm${b.ears.length ? ' with mouse ears' : ''}${P.base === 'fins' ? `, ${b.runs} fin pieces` : ''}. With the plate the print is ${mm(z)} mm tall. ${fit ? 'It fits the bed.' : 'The plate does not fit the bed.'}`] };

/* the coach: one tip for where you are now, and why */
function coach(r) { const el = $('al-coach'); el.hidden = P.coach === 'off'; if (el.hidden) return; let t, w;
  if (!MD) [t, w] = ['Open a model, or drop a file on the 3D view.', 'Align shows how each angle will print before you commit to one.'];
  else if (P.mode === 'shaded' && !SUG) [t, w] = ['Switch to Steps to see where layer steps will show.', 'Red means a step as tall as a full layer. Gentle slopes, like the top of a head or an arm, show them most. Walls and flat faces stay smooth.'];
  else if (!r.zones && !SUG) [t, w] = ['Paint the surfaces you care about with Detail, or press Guess detail areas.', 'Painted surfaces count five times as much when the best angles are chosen, so the angle favours them.'];
  else if (!SUG) [t, w] = ['Press Find the best angles and compare them.', 'Each angle trades smooth surfaces against supports and print time. There is no single best one.'];
  else if (r.zones && r.zones.detailSeen > .3) [t, w] = [`Steps still show on ${pct(r.zones.detailSeen)} of your detail areas. Try another angle.`, 'Tilting so the painted surface turns toward a wall, or toward the plate, hides the steps.'];
  else if (r.support > .15) [t, w] = [`${pct(r.support)} of the surface needs support. Check the Overhangs view.`, 'Supports leave marks where they touch. A different angle or a higher overhang limit can avoid them if your cooling is good.'];
  else [t, w] = ['This angle looks reasonable. Check Steps and Overhangs once more, then export.', 'Prints run from the plate up, so whatever is lowest on the plate and tallest in the air decides time and stability.'];
  el.innerHTML = esc(t) + (P.coach === 'full' ? `<small>${esc(w)}</small>` : '') }

/* everything that follows from the model, angle and settings */
function update() {
  const empty = $('al-empty'); empty.hidden = !!MD; if (!MD) { baseClear(); loadArrow(); $('al-st').textContent = ren ? 'No model yet' : 'This browser cannot show 3D.'; $('al-notes').textContent = ''; $('al-clipbar').hidden = true; slopes(); paint(); coach(null); Shell.tell('align'); return }
  const s = set(), pl = MD.pl = AG.place(MD.M, P), e = pl.R; mesh.matrix.set(e[0], e[1], e[2], pl.t[0], e[3], e[4], e[5], pl.t[1], e[6], e[7], e[8], pl.t[2], 0, 0, 0, 1); mesh.matrixWorldNeedsUpdate = true;
  const r = MD.rep = AG.report(MD.M, P, s); clip(); paint(); slopes();
  const ok = fits(r);
  const n = $('al-notes'); n.textContent = '';
  for (const t of [`${r.size.map(mm).join(' × ')} mm, ${r.layers.toLocaleString()} layers at ${P.h} mm. ${ok ? 'Fits the bed.' : 'Does not fit the bed at this angle. Fit to the bed under Model scales it down.'}`,
    `Layer steps show on ${pct(r.seen)} of the surface. About ${pct(r.support)} (${(r.supportMm2 / 100).toFixed(1)} cm²) leans out past ${P.ovh}° and needs support.`, `${pct(r.bed)} of the surface lies on the plate.`, ...baseNote(), ...(r.zones ? [`Painted detail areas: steps show on ${pct(r.zones.detailSeen)} of them.`, ...(r.zones.markedSupport > .005 ? [`${pct(r.zones.markedSupport)} of the painted surface leans out past ${P.ovh}° and would need support.`] : [])] : [])]) { const l = document.createElement('li'); l.textContent = t; n.append(l) }
  loadArrow(); baseSoon(); coach(r); $('al-st').textContent = `${r.size.map(mm).join(' × ')} mm, about ${(MD.M.vol * .00124).toFixed(0)} g`; Shell.tell('align'); sums(); ask() }

/* ---------- the slopes view: how much of the surface sits at each angle ---------- */
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join()})`;
function slopes() { const el = $('al-gslope'), w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  if (!MD || !MD.rep) { el.innerHTML = `<text x="${w / 2}" y="${h / 2}" text-anchor="middle" class="mut">Open a model to see its slopes.</text>`; return }
  const r = MD.rep, s = set(), pad = {l: 44, r: 20, t: 44, b: 40}, one = h < 300, ch = one ? h : (h - 20) / 2, cw = w - pad.l - pad.r; if (cw < 60 || ch < 90) { el.innerHTML = ''; return }
  const chart = (y0, title, note, arr, color, lim) => { const mx = Math.max(...arr, 1e-9), bw = cw / AG.BINS; let o = one ? '' : `<text x="${pad.l}" y="${y0 + 14}" style="font-weight:700;font-size:14px">${title}</text><text x="${pad.l}" y="${y0 + 31}" class="mut">${note}</text>`;
    const top = y0 + (one ? 26 : 40), bot = y0 + ch - (one ? 22 : 30), H = bot - top;
    arr.forEach((a, i) => { const bh = a / mx * H; o += `<rect x="${(pad.l + i * bw + 1).toFixed(1)}" y="${(bot - bh).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${css(color(i))}"><title>${i * 5}° to ${i * 5 + 5}°: ${pct(a / r.total)} of the surface</title></rect>` });
    o += `<path d="M${pad.l} ${bot}H${pad.l + cw}" stroke="var(--line)"/><text x="${pad.l}" y="${bot + 16}" class="mut">0°</text><text x="${pad.l + cw / 2}" y="${bot + 16}" text-anchor="middle" class="mut">45°</text><text x="${pad.l + cw}" y="${bot + 16}" text-anchor="end" class="mut">90°</text><text x="${pad.l - 6}" y="${top + 10}" text-anchor="end" class="mut">${pct(mx / r.total)}</text>`;
    if (lim !== undefined) o += `<path d="M${pad.l + lim / 90 * cw} ${top}V${bot}" stroke="var(--ink)" stroke-dasharray="4 4"/><text x="${pad.l + lim / 90 * cw + 5}" y="${top + 10}">limit ${lim}°</text>`; return o };
  el.innerHTML = chart(0, 'Slope of the surface', 'Flat is 0°, a wall is 90°. Red bars are where layer steps show.', r.stairs, i => AG.ramp(AG.steps(Math.cos((i + .5) * 5 * Math.PI / 180), s) / AG.STEP_RED))
    + (one ? '' : chart(ch + 20, 'Overhangs', 'Downward surfaces: 0° is a wall, 90° a ceiling. Past the limit they need support.', r.over, i => AG.ramp(((i + .5) * 5 - (P.ovh - 20)) / 20), P.ovh)) }

/* ---------- send a model here from another tool ---------- */
// Every tool already writes its plate as an STL when its STL button is pressed. Send to Align presses that button, catches the file instead of saving it, and opens it here.
const SENDERS = {stars: 'Stars', coins: 'Coins', plaques: 'Plaques', frames: 'Frames', art: 'Art', handles: 'Handles', knives: 'Knives', vessels: 'Vessels', bases: 'Bases', cases: 'Cases', wands: 'Wands', beads: 'Beads', crafting: 'Crafting', stamps: 'Stamps'};
async function receive(tool) { const r = $('tool-' + tool), stl = r && r.querySelector('.exp .row button[id$=stl]'); if (!stl || stl.disabled) return;
  const got = [], blobs = new Map(), orig = HTMLAnchorElement.prototype.click, mk = URL.createObjectURL; // the page may not fetch blob: addresses, so the blobs are kept as they are made
  URL.createObjectURL = b => { const u = mk.call(URL, b); blobs.set(u, b); return u }; HTMLAnchorElement.prototype.click = function () { if (this.download && blobs.has(this.href)) got.push({name: this.download, blob: blobs.get(this.href)}); else orig.call(this) };
  try { stl.click(); for (let i = 0; i < 100 && !got.length; i++) await new Promise(f => setTimeout(f, 50)); await new Promise(f => setTimeout(f, 300)) } finally { HTMLAnchorElement.prototype.click = orig; URL.createObjectURL = mk }
  if (!got.length) { const m = r.querySelector('.msg'); return m && (m.textContent = 'Nothing came out to send. Wait for the model to finish building and try again.') }
  try { const f = new File([got[0].blob], got[0].name), raw = await BaseModel.read(f); location.hash = '#align'; await new Promise(f => setTimeout(f, 60)); P.up = 'z'; SUG = null;
    adopt(raw, SENDERS[tool] + ' ' + got[0].name.replace(/\.stl$/i, '') + '.stl'); if (got.length > 1) say(`Sent plate 1 of ${got.length}. Each plate comes in on its own: pick the other plates in the tool and send again.`) }
  catch (x) { console.error(x); const m = r.querySelector('.msg'); if (m) m.textContent = 'Align could not read that model.' } }
for (const t in SENDERS) { const r = $('tool-' + t), stl = r && r.querySelector('.exp .row button[id$=stl]'); if (!stl) continue;
  const b = document.createElement('button'); b.id = 'send-align-' + t; b.textContent = 'To Align'; b.title = 'Open this model in Align to choose its print angle'; b.onclick = () => receive(t); stl.parentNode.append(b) }

/* ---------- the settings sheet ---------- */
function sheet() { if (!MD || !MD.rep) return say('Open a model first.');
  const r = MD.rep, a = AG.advise(r, {...set(), lw: P.nozzle * 1.05}, adviceOpts()), t = AG.timeEstimate(MD.M, r, set(), adviceOpts()), b = MD.base && P.base !== 'off' ? MD.base : null;
  const L = ['PLAyForge Align: settings sheet', '', `Model: ${MD.name}, size ${r.size.map(mm).join(' x ')} mm (${(MD.scale * 100).toFixed(1)}% of the file)`, `Angle: tilt ${P.tilt.toFixed(1)}, towards ${P.azim.toFixed(1)}, turn ${P.spin.toFixed(1)} degrees`,
    `Printer: ${P.tech === 'resin' ? 'resin' : 'FDM, ' + P.nozzle + ' mm nozzle'}, bed ${P.bedX} x ${P.bedY} x ${P.bedZ} mm`, `Layer height: ${P.h} mm (${r.layers} layers). Overhang limit ${P.ovh} degrees.`,
    `Layer steps show on ${pct(r.seen)} of the surface; ${pct(r.support)} needs support; ${pct(r.bed)} lies on the plate.`, ...(r.zones ? [`Painted detail: steps show on ${pct(r.zones.detailSeen)} of it.`] : []),
    ...(P.smode !== 'off' ? [`Strength: ${pct(AG.across(AG.upOf(P), loads()))} of the load pulls across the layers.`] : []), ...(b ? [`Base: plate ${mm(b.size[0])} x ${mm(b.size[1])} mm, ${b.runs} fin pieces, fin gap ${P.fgap} mm. Plate and fins are separate bodies in the file.`] : []),
    `Print time, about: ${AG.hms(t.seconds)} (plastic only, a rough guide).`, '', `Advice for quality ${P.quality} of 100:`, ...a.rows.map(([k, v, w]) => `- ${k}: ${v}. ${w}`), '', 'These are starting points from the shape, not tested presets. Trust a test print over this sheet.'];
  save(ascii(MD.name.replace(/\.[^.]+$/, '')) + '-settings.txt', L.join('\n') + '\n') }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('al-mf3').hidden = false;
const say = t => $('al-msg').textContent = t;
async function save(name, data) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const ascii = s => s.replace(/[æÆ]/g, 'ae').replace(/[øØ]/g, 'o').replace(/[åÅ]/g, 'a').replace(/[^\w -]/g, '').trim() || 'model', base = () => 'align';
// the model turned and standing on z = 0, with the plate and fins as their own bodies when a base is on
function exportParts() { if (P.base !== 'off') { clearTimeout(bt0); baseBuild() }
  const nm = ascii(MD.name.replace(/\.[^.]+$/, '')), o = AG.oriented(MD.M, P), bs = P.base !== 'off' && MD.base && MD.bkey === bkey() ? MD.base : null, lift = bs ? bs.q.bt : 0;
  if (lift) for (let i = 2; i < o.tris.length; i += 3) o.tris[i] += lift;
  const parts = [{name: nm, rgb: [.8, .8, .8], tris: o.tris}];
  if (bs) { const mv = a => { const t = Float32Array.from(a); for (let i = 2; i < t.length; i += 3) t[i] += lift; return t }; parts.push({name: 'base', rgb: [.85, .72, .42], tris: mv([...bs.plate, ...bs.ears])}); const fa = [].concat(...bs.fins); if (fa.length) parts.push({name: 'fins', rgb: [.88, .48, .37], tris: mv(fa)}) }
  const sz = bs ? [bs.size[0], bs.size[1], o.size[2] + lift] : o.size;
  return {parts, nm, f: nm + '-aligned', fits: sz[2] <= P.bedZ && (sz[0] <= P.bedX && sz[1] <= P.bedY || sz[0] <= P.bedY && sz[1] <= P.bedX)} }
function out(ext) { if (!MD) return say('Open a model first.'); if (!SG) return say('The modeller is still loading.');
  if (ext === '3mf' && MD.M.n > 300000) return say('A model this large is better as STL: a 3MF would be huge and slow to write.');
  const e = exportParts();
  save(ext === 'stl' ? e.f + '.stl' : e.f + '.3mf', ext === 'stl' ? SG.stl(e.parts) : SG.mf3(e.parts, [P.bedX, P.bedY])); if (!e.fits) setTimeout(() => say('Saved, but this angle does not fit the bed.'), 50) }
$('al-stl').onclick = () => out('stl'); $('al-step').onclick = () => {}; $('al-mf3').onclick = () => out('3mf');

panel(); gridBuild(); update();
Prefs.onChange(() => { gridBuild(); ask() });
Shell.add('align', {base, json: () => strip(P), load, undo, redo, reset: () => { load(DEF()) }, openFile: () => $('al-file').click(), say, save, vol: () => MD ? MD.M.vol : 0, bed: o => { Object.assign(P, {bedX: o.bedX, bedY: o.bedY, bedZ: o.bedZ}); gridBuild(); panel(); update() },
  home() { yaw = .5; pit = .6; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { gridBuild(); slopes(); render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); $('al-st').textContent = MD ? $('al-st').textContent : 'No model yet' }).catch(e => { console.error(e); $('al-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__align = {get ren() { return ren }, get mesh() { return mesh }, get cam() { return cam }, get P() { return P }, get MD() { return MD }, get SUG() { return SUG }, setModel: (tris, name = 'test') => { MD = {raw: tris, M: AG.prep(upFix(tris, P.up)), name, scale: 1}; SUG = null; mount(); hard() }, adopt, resize, set: o => { P = clean({...P, ...o}); SUG = null; if (MD) remount(); hard() }, find: () => { find(); return new Promise(r => { const t = setInterval(() => { if (!busy) { clearInterval(t); r(SUG) } }, 20) }) },
  out: ext => out(ext), mode: m => { P.mode = m; paint() }, get U() { return U }, bytes: ext => { const e = exportParts(); return ext === 'stl' ? SG.stl(e.parts) : SG.mf3(e.parts, [P.bedX, P.bedY]) }, get parts() { return exportParts().parts }, get arrow() { return arrow }};
}
