/* Sewing: templates and stiffener inserts for cloth patterns. Pieces, flat view, controls, 3D view, export. */
{
const $ = id => document.getElementById(id), root = $('tool-sewing'), LS = 'playforge-sewing';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- the design ---------- */
const DEF = () => { const d = SEW_DEFAULTS(); d.bedX = Prefs.v.bedX; d.bedY = Prefs.v.bedY; return d };
/* [label, min, max, step, kind]; kind: len (shown in cm or inches, stored in mm), mm, pct (stored 0 to 1), int */
const R = {w: ['Width', 10, 600, 1, 'len'], h: ['Height', 10, 600, 1, 'len'], rt: ['Round the top corners', 0, 150, 1, 'len'], rb: ['Round the bottom corners', 0, 150, 1, 'len'], size: ['Size of the drawing (longest side)', 10, 600, 1, 'len'], rot: ['Turn the drawing', -180, 180, 1, 'deg'],
  copies: ['Cut how many', 1, 40, 1, 'int'], allow: ['Seam allowance', 0, 60, .5, 'len'], aT: ['Top', 0, 120, .5, 'len'], aR: ['Right', 0, 120, .5, 'len'], aB: ['Bottom', 0, 120, .5, 'len'], aL: ['Left', 0, 120, .5, 'len'],
  at: ['Place', 0, 1, .005, 'pct'], fat: ['Distance from the top (or left edge)', -300, 600, .5, 'len'],
  fx0: ['From the left', 0, 1, .01, 'pct'], fx1: ['To the right', 0, 1, .01, 'pct'], fy0: ['From the top', 0, 1, .01, 'pct'], fy1: ['To the bottom', 0, 1, .01, 'pct'], n: ['Print how many', 1, 8, 1, 'int'],
  t: ['Template thickness', .4, 3, .1, 'mm'], rimH: ['Raised edge (0 = none)', 0, 4, .1, 'mm'], rimW: ['Raised edge width', .6, 3, .1, 'mm'], pinD: ['Pin hole', .6, 2.4, .1, 'mm'], pinGap: ['Pin hole spacing', 5, 60, 1, 'mm'], markW: ['Mark width', .6, 2, .1, 'mm'], notch: ['Notch mark size', 2, 8, .5, 'mm'],
  it: ['Insert thickness', .4, 3, .1, 'mm'], clr: ['Clearance inside the sewing line', 0, 1.5, .05, 'mm'], bw: ['Border with sewing holes', 2, 14, .5, 'mm'], sewD: ['Sewing hole', .6, 3, .1, 'mm'], sewGap: ['Sewing hole spacing', 2, 14, .5, 'mm'],
  cell: ['Hole spacing', 3, 24, .5, 'mm'], strut: ['Wall between holes', .6, 6, .1, 'mm'], hingeW: ['Hinge width', .8, 4, .1, 'mm'], hingeT: ['Thickness left at the hinge', .2, 1, .05, 'mm'],
  nozzle: ['Nozzle', .2, 1, .05, 'mm'], layer: ['Layer height', .05, .4, .01, 'mm'], bedX: ['Bed width', 100, 500, 1, 'mm'], bedY: ['Bed depth', 100, 500, 1, 'mm']};
const E = {shape: ['rect', 'ellipse', 'svg'], line: ['sew', 'cut'], grain: ['v', 'h', 'none'], make: ['both', 'templates', 'inserts'], scope: ['all', 'sel'], unit: ['cm', 'in'], hold: ['none', 'pins', 'dots', 'both'], mark: ['none', 'slots', 'groove'], surface: SEW_SURFACES, zsurface: ['default', ...SEW_SURFACES]};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const val = (k, v, d) => {
  if (typeof v !== typeof d) return d;
  if (typeof d === 'number') { const r = R[k]; return !Number.isFinite(v) ? d : r ? clamp(v, r[1], r[2]) : v }
  if (typeof d === 'string') { const o = E[k]; return o && !o.includes(v) ? d : v.slice(0, 40) }
  return v };
const hx = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d;
const polys = a => Array.isArray(a) ? a.filter(p => Array.isArray(p) && p.length > 2).slice(0, 4000).map(p => p.slice(0, 20000).map(q => [+q[0] || 0, +q[1] || 0])) : [];
const drawing = s => { if (!s || !Array.isArray(s.layers)) return null; const all = polys(s.all);
  return all.length ? {w: +s.w || 1, h: +s.h || 1, all, layers: s.layers.slice(0, 24).map(l => ({color: hx(l && l.color, '#000000'), polys: polys(l && l.polys)}))} : null };
const cleanZone = o => { const d = SEW_NEW_ZONE({}), z = {}; o = o && typeof o === 'object' ? o : {};
  for (const k of ['fx0', 'fx1', 'fy0', 'fy1', 'n', 'flex']) z[k] = val(k, o[k], d[k]);
  z.surface = E.zsurface.includes(o.surface) ? o.surface : 'default'; return z };
const cleanPiece = o => { const d = SEW_NEW_PIECE({}), p = {}; o = o && typeof o === 'object' ? o : {};
  for (const k in d) if (!['notches', 'folds', 'zones', 'svg'].includes(k)) p[k] = val(k, o[k], d[k]);
  for (const k of ['aT', 'aR', 'aB', 'aL']) p[k] = Number.isFinite(o[k]) && o[k] >= 0 ? clamp(o[k], 0, 120) : -1;
  p.name = String(o.name == null ? d.name : o.name).slice(0, 40);
  p.notches = (Array.isArray(o.notches) ? o.notches : []).slice(0, 12).map(n => ({at: clamp(+(n && n.at) || 0, 0, 1), label: String((n && n.label) || '').slice(0, 3)}));
  p.folds = (Array.isArray(o.folds) ? o.folds : []).slice(0, 8).map(f => ({axis: f && f.axis === 'v' ? 'v' : 'h', at: clamp(+(f && f.at) || 0, -300, 600)}));
  p.zones = (Array.isArray(o.zones) ? o.zones : []).slice(0, 8).map(cleanZone);
  p.svg = drawing(o.svg); return p };
function clean(o) {
  const d = DEF(); o = o && typeof o === 'object' ? o : {}; const p = {};
  for (const k in d) if (!['cols', 'pieces'].includes(k)) p[k] = val(k, o[k], d[k]);
  p.pieces = (Array.isArray(o.pieces) ? o.pieces : d.pieces).slice(0, 24).map(cleanPiece);
  p.sel = clamp(Math.round(p.sel), 0, Math.max(0, p.pieces.length - 1));
  p.cols = {}; for (const k in d.cols) { const c = o.cols && typeof o.cols === 'object' && o.cols[k] && typeof o.cols[k] === 'object' ? o.cols[k] : d.cols[k];
    p.cols[k] = {name: String(c.name || 'Colour').slice(0, 24), hex: hx(c.hex, d.cols[k].hex), finish: Finish.clean(c.finish, c.name)} }
  return p }
const strip = p => JSON.stringify(p);
let P = clean(); try { const s = localStorage.getItem(LS); if (s) P = clean(JSON.parse(s)) } catch (e) {}
let hist = [], fut = [], last = strip(P), G = null, CG = null, SG = null, X = null, tm = 0, ht = 0, colSel = '', mode = '';
const pc = () => P.pieces[P.sel];

/* ---------- units ---------- */
const UN = () => P.unit === 'in' ? 25.4 : 10, ULAB = () => P.unit === 'in' ? 'in' : 'cm';
const ustep = () => P.unit === 'in' ? .0625 : .1;
const toD = (kind, v) => kind === 'len' ? v / UN() : kind === 'pct' ? v * 100 : v, fromD = (kind, v) => kind === 'len' ? v * UN() : kind === 'pct' ? v / 100 : v;
const dig = x => +(+x).toFixed(P.unit === 'in' ? 3 : 2);
const fmt = mm => P.unit === 'in' ? (mm / 25.4).toFixed(2).replace(/\.?0+$/, '') + ' in' : (mm / 10).toFixed(1).replace(/\.0$/, '') + ' cm';
const tgt = t => { if (t === 'g') return P; if (t === 'p') return pc(); const [a, i] = t.split(':'); const c = pc(); if (!c) return null; return a === 'z' ? c.zones[+i] : a === 'n' ? c.notches[+i] : c.folds[+i] };

/* ---------- panel ---------- */
const fld = (t, k, label, o = {}) => { const o2 = tgt(t); if (!o2) return ''; const rk = o.r || k, [l, a, b, s, kind] = R[rk], id = `sw-${t.replace(':', '-')}-${k}`;
  const lo = dig(toD(kind, a)), hi = dig(toD(kind, b)), st = kind === 'len' ? ustep() : kind === 'pct' ? (rk === 'at' ? .5 : 1) : kind === 'deg' ? 1 : s, v = dig(toD(kind, o2[k])), u = kind === 'len' ? ULAB() : kind === 'pct' ? '%' : kind === 'deg' ? '°' : kind === 'mm' ? 'mm' : '';
  return `<div class="r"><label for="${id}">${label || l}</label><span class="num"><input type="number" id="${id}" data-t="${t}" data-k="${k}" data-r="${rk}" min="${lo}" max="${hi}" step="${st}" value="${v}">${u}</span><input type="range" data-t="${t}" data-k="${k}" data-r="${rk}" min="${lo}" max="${hi}" step="${st}" value="${v}" aria-label="${label || l}"></div>` };
const help = (t, live) => `<p class="h${live ? ' live' : ''}">${t}</p>`;
const seg = (k, label, o, t = 'g') => `<div class="seg">${label ? `<span>${label}</span>` : ''}<div>${o.map(([v, l]) => `<button data-seg="${k}" data-st="${t}" data-val="${v}" aria-pressed="${String(tgt(t)[k]) === String(v)}">${l}</button>`).join('')}</div></div>`;
const chk = (t, k, l) => `<label class="chk"><input type="checkbox" data-t="${t}" data-k="${k}" ${tgt(t)[k] ? 'checked' : ''}>${l}</label>`;
const pick = (t, k, label, o, id) => `<label class="pick"><span>${label}</span><select data-t="${t}" data-k="${k}" ${id ? `id="${id}"` : ''}>${o.map(([v, l]) => `<option value="${v}" ${tgt(t)[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const SURF = [['solid', 'Solid'], ['grid', 'Grid'], ['honey', 'Honeycomb'], ['holes', 'Round holes'], ['flex', 'Flexible slots']];
const letter = () => { const used = pc().notches.map(n => n.label); for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if (!used.includes(c)) return c; return '' };

const startBody = () => seg('make', 'Print', [['both', 'Templates and inserts'], ['templates', 'Templates'], ['inserts', 'Inserts']]) + seg('scope', 'Which pieces', [['all', 'All pieces'], ['sel', 'Selected piece only']])
  + seg('unit', 'Sizes in', [['cm', 'Centimetres'], ['in', 'Inches']]) + help('You can switch between centimetres and inches at any time. Print details such as thicknesses stay in millimetres.')
  + `<p class="sub">Examples</p><div class="add">${Object.keys(SEW_EXAMPLES).map(k => `<button data-pre="${esc(k)}">${esc(k)}</button>`).join('')}</div>`
  + help('A <b>template</b> is a thin flat plate in the shape of the cut line. Lay it on the cloth, hold the cloth with pins or the grip texture, and cut or mark round it. An <b>insert</b> is the part of a piece that must be stiff, printed a little smaller than the sewing line, with holes along the border so you can sew it in.');
const pieceBody = () => `<ul class="fils">${P.pieces.map((q, i) => `<li class="${i === P.sel ? 'sel' : ''}"><button data-sel="${i}" aria-pressed="${i === P.sel}"><b>${esc(q.name)}</b><small>cut ${q.copies}${q.zones.length ? ', ' + q.zones.length + (q.zones.length > 1 ? ' zones' : ' zone') : ''}</small></button></li>`).join('')}</ul>`
  + `<div class="add"><button data-act="add">Add a piece</button><button data-act="dup" ${P.pieces.length ? '' : 'disabled'}>Copy this piece</button><button data-act="del" ${P.pieces.length ? '' : 'disabled'}>Remove it</button></div>`
  + (pc() ? `<label class="pick"><span>Name</span><input class="txt" id="sw-name" maxlength="40" value="${esc(pc().name)}"></label>` + fld('p', 'copies') + chk('p', 'mirror', 'Half of them are mirrored (turn the template over)')
    + seg('shape', 'Outline', [['rect', 'Rectangle'], ['ellipse', 'Oval'], ['svg', 'My drawing']], 'p')
    + (pc().shape === 'svg' ? `<button class="wide full" data-act="svg">${pc().svg ? 'Replace the drawing (SVG)' : 'Choose a drawing (SVG)'}</button>` + fld('p', 'size') + fld('p', 'rot') + chk('p', 'flip', 'Flip it') + (pc().svg && pc().svg.layers.length > 1 ? pick('p', 'only', 'Colours of the drawing', [[-1, 'All of it'], ...pc().svg.layers.map((l, i) => [i, `Only colour ${i + 1} (${l.color})`])], 'sw-only') : '')
      + help('A pattern from a photo or scan: make an SVG in Trace first, send it here, then give the longest side its real size, for example from a measurement written on the pattern.')
      : fld('p', 'w') + fld('p', 'h') + (pc().shape === 'rect' ? fld('p', 'rt') + fld('p', 'rb') : ''))
    + seg('line', 'The outline is the', [['sew', 'Sewing line'], ['cut', 'Cut line (allowance included)']], 'p')
    + help('Many patterns show only the sewing line (add the allowance). Some say "seam allowance included": choose Cut line, and the sewing line is worked out inside it.') : help('There are no pieces. Add one, or open an example.'));
const sidesOn = () => pc() && pc().shape === 'rect' && [pc().aT, pc().aR, pc().aB, pc().aL].some(v => v >= 0);
const allowBody = () => !pc() ? '' : fld('p', 'allow') + (pc().shape === 'rect' ? `<label class="chk"><input type="checkbox" data-act="sides" ${sidesOn() ? 'checked' : ''}>A different allowance on some sides (a hem or casing)</label>` + (sidesOn() ? fld('p', 'aT') + fld('p', 'aR') + fld('p', 'aB') + fld('p', 'aL') : '') : '')
  + help('The cut line is the sewing line plus this distance. About 1 cm (3/8 in) is usual for dolls and small bags. Hems and drawstring casings need more along the top.');
const marksBody = () => !pc() ? '' : `<p class="sub">Notches</p>` + pc().notches.map((n, i) => `<div class="row2"><input class="txt sm" data-nl="${i}" maxlength="3" value="${esc(n.label)}" aria-label="Letter of notch ${i + 1}">${fld('n:' + i, 'at', 'Place on the outline', {r: 'at'})}<button class="ib" data-act="deln" data-i="${i}" aria-label="Remove notch" title="Remove">×</button></div>`).join('')
  + `<div class="add"><button data-act="addn">Add a notch</button><button data-fmode="notch" aria-pressed="${mode === 'notch'}">Click on the picture</button></div>`
  + help('A notch is a small mark on the cut line, with a letter, so you can match two edges: edge A on one piece sews to edge A on the other. The template gets a small tab where the notch goes and the letter engraved next to it.')
  + `<p class="sub">Fold lines</p>` + pc().folds.map((f, i) => `<div class="row2">${seg('axis', '', [['h', 'Across'], ['v', 'Down']], 'f:' + i)}${fld('f:' + i, 'at', 'From the top or left edge of the sewing line', {r: 'fat'})}<button class="ib" data-act="delf" data-i="${i}" aria-label="Remove fold line" title="Remove">×</button></div>`).join('')
  + `<div class="add"><button data-act="addf">Add a fold line</button></div>`
  + help('Fold lines are dashed grooves on the template and thin hinge lines on the insert. A negative distance puts the line in the allowance, for a hem or casing fold.')
  + seg('grain', 'Grain line (arrow)', [['v', 'Up and down'], ['h', 'Sideways'], ['none', 'None']], 'p');
const zoneBody = () => !pc() ? '' : pc().zones.map((z, i) => `<div class="zone"><p class="sub">Zone ${i + 1} <button class="ib" data-act="delz" data-i="${i}" aria-label="Remove zone" title="Remove">×</button></p>`
    + pick('z:' + i, 'surface', 'Surface', [['default', 'As in the Insert section'], ...SURF]) + chk('z:' + i, 'flex', 'Flexible: print it in TPU') + fld('z:' + i, 'n')
    + fld('z:' + i, 'fx0') + fld('z:' + i, 'fx1') + fld('z:' + i, 'fy0') + fld('z:' + i, 'fy1') + '</div>').join('')
  + `<div class="add"><button data-act="addz">Whole piece</button><button data-fmode="zone" aria-pressed="${mode === 'zone'}">Draw on the picture</button></div>`
  + help('A zone is a part of the piece that must be stiff, such as the brim of a cap, a pouch flap or the bottom of a bag. Draw it on the Flat picture. Each zone is printed as an insert, a little smaller than the sewing line.');
const tplBody = () => fld('g', 't') + seg('hold', 'Hold the cloth with', [['pins', 'Pin holes'], ['dots', 'Grip texture'], ['both', 'Both'], ['none', 'Nothing']])
  + (P.hold === 'pins' || P.hold === 'both' ? fld('g', 'pinD') + fld('g', 'pinGap') : '')
  + seg('mark', 'Sewing line', [['slots', 'Dashes cut through'], ['groove', 'Shallow groove'], ['none', 'Not marked']]) + (P.mark !== 'none' ? fld('g', 'markW') : '')
  + fld('g', 'rimH') + (P.rimH > 0 ? fld('g', 'rimW') : '') + fld('g', 'notch') + chk('g', 'label', 'Engrave the name of the piece and the notch letters')
  + help('Pin holes sit in the middle of the allowance, so a pin goes through cloth and template where it will be cut away. Dashes cut through let you draw the sewing line on the cloth with a pencil or chalk. A raised edge guides a marker or a rotary cutter.');
const insBody = () => fld('g', 'it') + fld('g', 'clr') + fld('g', 'bw') + fld('g', 'sewD') + fld('g', 'sewGap')
  + pick('g', 'surface', 'Surface (unless a zone says otherwise)', SURF) + (P.surface !== 'solid' ? fld('g', 'cell') + fld('g', 'strut') : '')
  + chk('g', 'hinge', 'Thin hinge lines at the fold lines') + (P.hinge ? fld('g', 'hingeW') + fld('g', 'hingeT') : '')
  + help('Print rigid inserts in PLA or PETG. Choose Flexible on a zone to print it in TPU instead. Solid and honeycomb are stiffest. Slots bend most. The border gets a row of holes so the insert can be stitched into the seam or onto the cloth.');
const colKeys = () => ['template', 'insert', ...(pc() && P.pieces.some(q => q.zones.some(z => z.flex)) ? ['flex'] : [])];
const LAB = {template: 'Templates', insert: 'Inserts', flex: 'Flexible inserts (TPU)'};
const colBody = () => `<ul class="fils">${colKeys().map(k => { const c = P.cols[k]; return `<li class="${colSel === k ? 'sel' : ''}"><button data-cs="${k}" aria-expanded="${colSel === k}"><i style="background:${c.hex}"></i><b>${esc(LAB[k])}: ${esc(c.name)}</b><small>${c.finish === 'basic' ? '' : Finish.label(c.finish)}</small></button>${colSel === k ? `<div class="slot"><input type="color" data-pc="${k}" value="${c.hex}" aria-label="Colour"><input class="txt" data-pname="${k}" maxlength="24" value="${esc(c.name)}" aria-label="Name of the colour"><select class="txt fin" data-pfin="${k}" aria-label="Finish">${Finish.options(c.finish)}</select><button data-fil="${k}">From my filaments</button></div>` : ''}</li>` }).join('')}</ul>`;
const secs = [
  ['start', 'Start', startBody, () => ({both: 'Templates and inserts', templates: 'Templates', inserts: 'Inserts'}[P.make])],
  ['pieces', 'Pieces', pieceBody, () => pc() ? `${pc().name}, ${pc().shape === 'svg' ? 'drawing' : fmt(pc().w) + ' × ' + fmt(pc().h)}` : 'None'],
  ['allow', 'Allowance', allowBody, () => pc() ? fmt(pc().allow) : '', () => !!pc()],
  ['marks', 'Marks', marksBody, () => pc() ? `${pc().notches.length} notches, ${pc().folds.length} folds` : '', () => !!pc()],
  ['zones', 'Zones', zoneBody, () => pc() ? (pc().zones.length ? pc().zones.length + (pc().zones.length > 1 ? ' zones' : ' zone') : 'None') : '', () => !!pc()],
  ['template', 'Template', tplBody, () => `${P.t} mm, ${{pins: 'pin holes', dots: 'grip texture', both: 'pins and grip', none: 'no holding'}[P.hold]}`],
  ['insert', 'Insert', insBody, () => `${P.it} mm, ${P.surface}`],
  ['colours', 'Colour', colBody, () => colKeys().map(k => P.cols[k].name).join(', ')],
  ['printer', 'Printer', () => fld('g', 'nozzle') + fld('g', 'layer') + fld('g', 'bedX') + fld('g', 'bedY'), () => `${P.layer} mm layers`]];
const ICON = {pieces: 'plaques', allow: 'frames', marks: 'art', zones: 'bases', template: 'cases', insert: 'handles', sewing: 'sewing'};
const colsOf = () => { const L = secs.filter(s => !s[4] || s[4]()).map(s => s[0]), n = Panels.n, per = Math.ceil(L.length / n), o = []; for (let i = 0; i < n; i++) o.push(L.slice(i * per, (i + 1) * per)); return o.filter(c => c.length) };
const opens = Panels.open('sewing-open', ['start', 'pieces', 'zones']); opens.watch(root);
const sums = () => secs.forEach(s => { const e = root.querySelector(`[data-sum="${s[0]}"]`); if (e) { const t = s[3](); if (e._t !== t) { e._t = t; e.textContent = t } } });
function whichList() { const o = []; if (X && !X.empty) { X.parts.forEach((p, i) => o.push(['p' + i, p.name])); if (X.parts.length > 1) o.unshift(['all', 'All parts together']) } return o.length ? o : [['all', 'All parts together']] }
function fillWhich() { const s = $('sw-which'), cur = s.value, o = whichList(); if (s._k === JSON.stringify(o)) return; s._k = JSON.stringify(o); s.innerHTML = o.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''); if (o.some(q => q[0] === cur)) s.value = cur }
function panel() {
  const c = $('sw-ctl'), ys = [...c.children].map(x => x.scrollTop), a = document.activeElement, f = a && root.contains(a) ? a.id : null;
  c.innerHTML = colsOf().map(col => `<div class="colm">${col.map(id => secs.find(s => s[0] === id)).map(([id, t, b]) => `<details ${Panels.attr(id)} ${opens.is(id) ? 'open' : ''}>${Panels.head(ICON[id] || id, t)}<small data-sum="${id}"></small></summary><div>${b()}</div></details>`).join('')}</div>`).join('');
  sums(); fillWhich(); [...c.children].forEach((x, i) => x.scrollTop = ys[i] || 0); if (f && $(f)) $(f).focus({preventScroll: true}); steps(); modeBtns() }
const steps = () => { $('sw-undo').disabled = !hist.length; $('sw-redo').disabled = !fut.length };
const modeBtns = () => { root.querySelectorAll('[data-fmode]').forEach(b => b.setAttribute('aria-pressed', mode === b.dataset.fmode)); if (mode) gf.dataset.mode = mode; else delete gf.dataset.mode };
function commit() { const s = strip(P); if (s === last) return; fut = []; hist.push(last); if (hist.length > 60) hist.shift(); last = s; try { localStorage.setItem(LS, s) } catch (e) {} steps() }
const later = () => { clearTimeout(ht); ht = setTimeout(commit, 500) }, kick = now => { clearTimeout(tm); tm = setTimeout(rebuild, now ? 0 : Math.max(250, X && X.ms > 300 ? X.ms * .6 : 0)) }, hard = () => { panel(); kick(1); commit() };
const load = o => { P = clean(o); mode = ''; hard() };

/* ---------- editing ---------- */
const setVal = (t, k, rk, disp) => { const o = tgt(t); if (!o) return; const [, a, b, , kind] = R[rk]; o[k] = clamp(fromD(kind, disp), a, b) };
root.addEventListener('input', e => { const t = e.target;
  if (t.dataset.pc) { P.cols[t.dataset.pc].hex = t.value; paint(); later(); return }
  if (t.dataset.pname) { P.cols[t.dataset.pname].name = t.value || 'Colour'; later(); return }
  if (t.id === 'sw-name') { pc().name = t.value.slice(0, 40) || 'Piece'; kick(); later(); const li = root.querySelector('.fils .sel b'); if (li) li.textContent = pc().name; return }
  if (t.dataset.nl != null) { const n = pc().notches[+t.dataset.nl]; if (n) { n.label = t.value.slice(0, 3); kick(); later() } return }
  const k = t.dataset.k; if (!k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
  const v = parseFloat(t.value), lo = parseFloat(t.min), hi = parseFloat(t.max); if (!Number.isFinite(v) || v < lo - 1e-9 || v > hi + 1e-9) return;
  setVal(t.dataset.t, k, t.dataset.r, v);
  root.querySelectorAll(`[data-t="${t.dataset.t}"][data-k="${k}"]`).forEach(x => { if (x !== t) x.value = v }); sums(); kick(); later() });
root.addEventListener('change', e => { const t = e.target, k = t.dataset.k;
  if (t.dataset.pc) return panel();
  if (t.dataset.pfin) { P.cols[t.dataset.pfin].finish = t.value; paint(); commit(); return }
  if (t.id === 'sw-which' || t.id === 'sw-name' || t.dataset.nl != null) return commit();
  if (t.id === 'sw-only') { pc().only = +t.value; return hard() }
  if (t.dataset.act === 'sides') { const c = pc(); if (t.checked) c.aT = c.aR = c.aB = c.aL = c.allow; else c.aT = c.aR = c.aB = c.aL = -1; return hard() }
  if (!k) return;
  const o = tgt(t.dataset.t); if (!o) return;
  if (t.type === 'checkbox') { o[k] = t.checked; return hard() }
  if (t.tagName === 'SELECT') { o[k] = isNaN(+t.value) || t.value === '' ? t.value : +t.value; return hard() }
  const v = parseFloat(t.value); if (Number.isFinite(v)) setVal(t.dataset.t, k, t.dataset.r, v); setTimeout(panel, 0); kick(); later() });
root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, c = pc();
  if (d.v) return focusView(d.v);
  if (d.cs) { colSel = colSel === d.cs ? '' : d.cs; return panel() }
  if (d.sel != null) { P.sel = +d.sel; mode = ''; return hard() }
  if (d.fmode) { mode = mode === d.fmode ? '' : d.fmode; modeBtns(); flatHelp(); if (mode) { const v = $('sw-vflat'); if (!v.classList.contains('on')) v.click() } return }
  if (d.act === 'add') { P.pieces.push(SEW_NEW_PIECE({name: 'Piece ' + (P.pieces.length + 1), copies: 1, w: 80, h: 80, allow: 10})); P.sel = P.pieces.length - 1; return hard() }
  if (d.act === 'dup' && c) { P.pieces.splice(P.sel + 1, 0, cleanPiece({...JSON.parse(JSON.stringify(c)), name: (c.name + ' copy').slice(0, 40)})); P.sel++; return hard() }
  if (d.act === 'del' && c) { P.pieces.splice(P.sel, 1); P.sel = clamp(P.sel, 0, Math.max(0, P.pieces.length - 1)); return hard() }
  if (d.act === 'svg') return $('sw-pic-svg').click();
  if (d.act === 'addn' && c) { if (c.notches.length < 12) c.notches.push({at: .25, label: letter()}); return hard() }
  if (d.act === 'deln' && c) { c.notches.splice(+d.i, 1); return hard() }
  if (d.act === 'addf' && c) { if (c.folds.length < 8) c.folds.push({axis: 'h', at: Math.round(c.h / 3)}); return hard() }
  if (d.act === 'delf' && c) { c.folds.splice(+d.i, 1); return hard() }
  if (d.act === 'addz' && c) { if (c.zones.length < 8) c.zones.push(SEW_NEW_ZONE({})); return hard() }
  if (d.act === 'delz' && c) { c.zones.splice(+d.i, 1); return hard() }
  if (d.seg) { const o = tgt(d.st); if (o) { o[d.seg] = d.val; return hard() } }
  if (d.fil) return Filaments.pick(f => { P.cols[d.fil] = {...f, name: f.name.slice(0, 24)}; hard() });
  if (d.pre) { const ex = SEW_EXAMPLES[d.pre]; if (ex) return load({...DEF(), ...ex(), cols: P.cols, bedX: P.bedX, bedY: P.bedY, layer: P.layer, nozzle: P.nozzle, unit: P.unit, make: P.make}) } });
$('sw-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const o = JSON.parse(await smallText(f)); if (!o || !Array.isArray(o.pieces)) throw 0; load(o); say(`Opened ${f.name}`) } catch (x) { say('That file is not a sewing design.') } };
$('sw-pic-svg').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!CG) return say('The modeller is still loading.');
  let s = null; try { s = f.size < 6e6 ? CG.parseSvg(await f.text()) : null } catch (x) { console.error(x) }
  if (!s || !s.all.length) return say('No filled shapes were found in that SVG. Turn text and lines into outlines and try again.');
  if (!pc()) P.pieces.push(SEW_NEW_PIECE({name: 'Piece 1'}));
  const c = pc(); c.svg = drawing(s); c.only = -1; c.shape = 'svg'; say(`Loaded ${f.name}`); hard() };
ArtLib.target('sewing', 'Sewing', 'Uses it as the outline of the selected piece', (s, n) => ArtLib.feed($('sw-pic-svg'), s, n));
const goto = s => { last = s; P = clean(JSON.parse(s)); try { localStorage.setItem(LS, last) } catch (e) {} panel(); kick(1) },
  undo = () => { clearTimeout(ht); commit(); if (hist.length) { fut.push(last); goto(hist.pop()) } }, redo = () => { clearTimeout(ht); commit(); if (fut.length) { hist.push(last); goto(fut.pop()) } };
function focusView(id) { root.querySelectorAll('.v').forEach(v => v.classList.toggle('on', v.id === id)); root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); drawFlat(); ask() }
root.querySelectorAll('.v').forEach(v => v.addEventListener('click', () => { if (!v.classList.contains('on')) focusView(v.id) }));

/* ---------- the flat picture ---------- */
const gf = $('sw-gflat'), NS = 'http://www.w3.org/2000/svg';
const pathOf = pl => pl.map(p => 'M' + p.map(([x, y]) => x.toFixed(2) + ' ' + (-y).toFixed(2)).join('L') + 'Z').join('');
let drag = null;
const flatHelp = () => { $('sw-fh').textContent = mode === 'zone' ? 'Drag a rectangle over the part that must be stiff.' : mode === 'notch' ? 'Click on the outline where a notch goes.' : ''; $('sw-fh').hidden = !mode };
function drawFlat() {
  const f = X && X.flat && X.flat[P.sel]; if (!f) { gf.innerHTML = ''; return }
  const m = 16, c = f.cb, x0 = c.x0 - m, y0 = -(c.y1 + m), w = c.x1 - c.x0 + 2 * m, h = c.y1 - c.y0 + 2 * m + 12;
  gf.setAttribute('viewBox', `${x0} ${y0} ${w} ${h}`);
  const zones = f.zones.map(pl => `<path class="fl-zone" d="${pathOf(pl)}"/>`).join(''), folds = f.folds.map(([a, b]) => `<path class="fl-fold" d="M${a[0]} ${-a[1]}L${b[0]} ${-b[1]}"/>`).join('');
  const nots = f.notches.map(q => { const tx = -q.n[1], ty = q.n[0], s = 3.5, p = q.p, a = [p[0] - tx * 1.9, p[1] - ty * 1.9], b = [p[0] + tx * 1.9, p[1] + ty * 1.9], t = [p[0] + q.n[0] * s, p[1] + q.n[1] * s];
    return `<path class="fl-notch" d="M${a[0]} ${-a[1]}L${b[0]} ${-b[1]}L${t[0]} ${-t[1]}Z"/><text class="fl-text" x="${p[0] - q.n[0] * 6}" y="${-(p[1] - q.n[1] * 6)}" text-anchor="middle" dominant-baseline="middle">${esc(q.label)}</text>` }).join('');
  const sb = f.sb, cx = (sb.x0 + sb.x1) / 2, cy = (sb.y0 + sb.y1) / 2;
  gf.innerHTML = `<path class="fl-cut" fill-rule="evenodd" d="${pathOf(f.cut)}"/>${zones}<path class="fl-sew" fill-rule="evenodd" d="${pathOf(f.sew)}"/>${folds}${nots}`
    + `<text class="fl-text" x="${cx}" y="${-cy}" text-anchor="middle" dominant-baseline="middle">${esc(f.name)}</text>`
    + `<text class="fl-dim" x="${(c.x0 + c.x1) / 2}" y="${-(c.y0 - 9)}" text-anchor="middle">Sewing line ${fmt(sb.x1 - sb.x0)} × ${fmt(sb.y1 - sb.y0)}, cut line ${fmt(c.x1 - c.x0)} × ${fmt(c.y1 - c.y0)}</text><g id="sw-rub"></g>` }
const toMm = e => { const pt = gf.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(gf.getScreenCTM().inverse()); return [q.x, -q.y] };
gf.addEventListener('pointerdown', e => { if (!mode || !$('sw-vflat').classList.contains('on') || !X || !X.flat) return; const f = X.flat[P.sel]; if (!f) return; const p = toMm(e);
  if (mode === 'notch') { let k = 0, bd = 1e18; f.ring.forEach((q, i) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; k = i } });
    if (pc().notches.length < 12) { pc().notches.push({at: k / f.ring.length, label: letter()}); hard() } return }
  drag = {a: p, b: p}; gf.setPointerCapture(e.pointerId); e.preventDefault() });
gf.addEventListener('pointermove', e => { if (!drag) return; drag.b = toMm(e); const g = $('sw-rub'), [a, b] = [drag.a, drag.b]; if (g) g.innerHTML = `<rect class="fl-rub" x="${Math.min(a[0], b[0])}" y="${-Math.max(a[1], b[1])}" width="${Math.abs(a[0] - b[0])}" height="${Math.abs(a[1] - b[1])}"/>` });
gf.addEventListener('pointerup', e => { if (!drag) return; const {a, b} = drag; drag = null; const f = X && X.flat && X.flat[P.sel]; if (!f) return; const sb = f.sb, W = sb.x1 - sb.x0, H = sb.y1 - sb.y0;
  if (Math.abs(a[0] - b[0]) < 3 || Math.abs(a[1] - b[1]) < 3) return drawFlat();
  const z = SEW_NEW_ZONE({fx0: clamp((Math.min(a[0], b[0]) - sb.x0) / W, 0, 1), fx1: clamp((Math.max(a[0], b[0]) - sb.x0) / W, 0, 1), fy0: clamp((sb.y1 - Math.max(a[1], b[1])) / H, 0, 1), fy1: clamp((sb.y1 - Math.min(a[1], b[1])) / H, 0, 1)});
  if (pc().zones.length < 8) pc().zones.push(z); mode = ''; flatHelp(); hard() });
addEventListener('keydown', e => { if (e.key === 'Escape' && mode && !root.hidden) { mode = ''; modeBtns(); flatHelp() } });

/* ---------- 3D ---------- */
const host = $('sw-v3d'); let ren = null;
try { ren = new THREE.WebGLRenderer({antialias: true, alpha: true}); ren.setPixelRatio(Math.min(2, devicePixelRatio)); host.prepend(ren.domElement) } catch (e) {}
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 8000); cam.up.set(0, 0, 1);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8d92, 1.3); scene.add(cam, hemi);
const key1 = new THREE.DirectionalLight(0xffffff, 2.5); key1.position.set(-1, 1.1, .5); cam.add(key1); const key2 = new THREE.DirectionalLight(0xffe2c8, .9); key2.position.set(1, -.3, .6); cam.add(key2);
if (ren) scene.environment = Finish.light(ren, 'z'); Finish.onChange(() => { tint(); ask() });
const all = new THREE.Group(); scene.add(all);
let yaw = -.25, pit = 1.0, zoom = 1, raf = 0, junk = [], mats = [], span = [0, 0, 0];
const tint = () => { hemi.intensity = 1.3; mats.forEach(([m, key]) => { const c = P.cols[key] || P.cols.template; m.color.set(c.hex); Finish.apply(m, c.finish, [.5, .05, 0]) }) };
function scene3() {
  all.clear(); junk.forEach(j => j.dispose()); junk = []; mats = [];
  X.parts.forEach(p => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p.tris, 3)); geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({roughness: .5, metalness: .05, side: THREE.DoubleSide}); mats.push([m, p.key]); junk.push(geo, m); all.add(new THREE.Mesh(geo, m)) });
  const bx = P.bedX / 2, by = P.bedY / 2, g = new THREE.BufferGeometry().setFromPoints([[-bx, -by], [bx, -by], [bx, by], [-bx, by]].map(([x, y]) => new THREE.Vector3(x, y, -.05))), mt = new THREE.LineBasicMaterial({color: 0x8a8f96});
  junk.push(g, mt); all.add(new THREE.LineLoop(g, mt));
  span = [P.bedX, P.bedY, Math.max(...X.parts.map(p => p.H))]; tint() }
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
addEventListener('hashchange', () => { if (!root.hidden) { ask(); drawFlat() } });

/* ---------- build ---------- */
const notesOf = n => { const e = $('sw-notes'); e.textContent = ''; n.forEach(t => { const l = document.createElement('li'); l.textContent = t; e.append(l) }) };
function rebuild() { if (!G) return; const t0 = performance.now();
  try { X = G.build(P) } catch (e) { console.error(e); X = null; $('sw-st').textContent = 'This combination could not be built. Try Undo.'; return }
  X.ms = performance.now() - t0; drawFlat();
  if (X.empty) { all.clear(); render(); $('sw-st').textContent = 'Nothing to print'; Shell.tell('sewing'); sums(); fillWhich(); notesOf(X.notes); return }
  refresh(); render();
  $('sw-st').textContent = `${X.dims}, about ${(X.vol * .00124).toFixed(0)} g`; Shell.tell('sewing'); sums(); fillWhich(); notesOf(X.notes) }

/* ---------- files ---------- */
const inClaude = !!(window.claude && window.claude.use); let dl = null;
if (inClaude) window.claude.use('downloads').then(d => dl = d).catch(() => {}); else $('sw-mf3').hidden = false;
const say = t => $('sw-msg').textContent = t;
async function save(name, data, type) { try { if (dl) await dl.save({filename: name, data}); else if (inClaude) return say('Saving is not available in this view. Open PLAyForge in claude.ai.');
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], type ? {type} : {})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3) } say(`Saved ${name}`) }
  catch (e) { say(e && e.code === 'declined' ? 'Not saved.' : e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'The file could not be saved here.') } }
const base = () => 'sewing';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ascii = s => s.toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
function onPlate() { const w = $('sw-which').value, ps = w === 'all' || !X.parts[+w.slice(1)] ? X.parts : [X.parts[+w.slice(1)]], keys = [...new Set(X.parts.map(p => p.key))];
  return ps.map(p => { const c = P.cols[p.key] || P.cols.template; return {slot: keys.indexOf(p.key), name: ascii(p.name) || 'part', rgb: rgb(c.hex), tris: p.tris, list: [p.tris], file: ps.length > 1 ? 'all-parts' : ascii(p.name)} }) }
function out(ext) { clearTimeout(tm); rebuild(); if (!X || X.empty) return; const L = onPlate(), b = `${base()}-${L[0].file}`;
  if (ext === 'stl') save(b + '.stl', SG.stl(L)); else if (ext === 'step') save(b + '.step', SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'Sewing', .06, .9999999, 2e-4)); else save(b + '.3mf', SG.mf3(L, [P.bedX, P.bedY])) }
$('sw-stl').onclick = () => out('stl'); $('sw-step').onclick = () => out('step'); $('sw-mf3').onclick = () => out('3mf');
/* the outlines on paper at full size, and the piece set for other tools */
function outlinesSvg() {
  if (!X || !X.flat || !X.flat.length) return ''; const g = 12; let y = g, W = 0, body = '';
  P.pieces.forEach((q, i) => { const f = X.flat[i]; if (!f) return; const c = f.cb, w = c.x1 - c.x0, h = c.y1 - c.y0, dx = g - c.x0, dy = y + h + c.y0; // y is down in the picture
    const pa = pl => pl.map(p => 'M' + p.map(([a, b]) => (a + dx).toFixed(2) + ' ' + (dy - b).toFixed(2)).join('L') + 'Z').join('');
    body += `<g><path d="${pa(f.cut)}" fill="none" stroke="#000" stroke-width=".4" fill-rule="evenodd"/><path d="${pa(f.sew)}" fill="none" stroke="#c00" stroke-width=".3" stroke-dasharray="3 1.5" fill-rule="evenodd"/>`
      + f.folds.map(([a, b]) => `<path d="M${a[0] + dx} ${dy - a[1]}L${b[0] + dx} ${dy - b[1]}" stroke="#06c" stroke-width=".3" stroke-dasharray="6 1.5"/>`).join('')
      + f.notches.map(n => { const tx = -n.n[1], ty = n.n[0], p = n.p; return `<path d="M${p[0] - tx * 1.9 + dx} ${dy - (p[1] - ty * 1.9)}L${p[0] + tx * 1.9 + dx} ${dy - (p[1] + ty * 1.9)}L${p[0] + n.n[0] * 3.5 + dx} ${dy - (p[1] + n.n[1] * 3.5)}Z" fill="#000"/><text x="${p[0] - n.n[0] * 6 + dx}" y="${dy - (p[1] - n.n[1] * 6)}" font-size="4" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${esc(n.label)}</text>` }).join('')
      + `<text x="${g}" y="${y - 3}" font-size="4" font-family="sans-serif">${esc(q.name)}, cut ${q.copies}${q.mirror && q.copies > 1 ? ' (half mirrored)' : ''}. Black: cut line. Red dashes: sewing line.</text></g>`;
    y += h + 14; W = Math.max(W, w + 2 * g) });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${y}mm" viewBox="0 0 ${W} ${y}">${body}</svg>` }
$('sw-outl').onclick = () => { clearTimeout(tm); rebuild(); const s = outlinesSvg(); if (!s) return say('There is nothing to save yet.'); save('sewing-outlines.svg', s, 'image/svg+xml') };
$('sw-set').onclick = () => { clearTimeout(tm); rebuild(); if (!X || !X.pieceSet) return say('There is nothing to save yet.'); save('sewing-pieces.json', JSON.stringify(X.pieceSet), 'application/json') };

panel();
Shell.add('sewing', {base, json: () => strip(P), load, undo, redo, reset: () => load({...DEF(), cols: P.cols}), openFile: () => $('sw-file').click(), say, save, vol: () => X && !X.empty ? X.vol : 0, bed: o => { P.bedX = o.bedX; P.bedY = o.bedY; hard() },
  home() { yaw = -.25; pit = 1; zoom = 1; ask() }, canvas() { render(); return ren && ren.domElement }, draw() { render() }});
sharedManifold().then(w => { SG = StarGeom(THREE, w); CG = CoinGeom(THREE, w, SG.getTris); G = SewGeom(THREE, w, CG, SG.getTris); panel(); rebuild() })
  .catch(e => { console.error(e); $('sw-st').textContent = 'The modeller could not start in this browser.' });
globalThis.__sew = {rebuild: () => { clearTimeout(tm); rebuild() }, set: o => { P = clean({...P, ...o}); hard() }, pre: k => load({...DEF(), ...SEW_EXAMPLES[k]()}), EX: Object.keys(SEW_EXAMPLES), DEF,
  out: ext => { const L = onPlate(); return ext === 'stl' ? [...SG.stl(L)] : SG.step(L.map(c => ({name: c.name, rgb: c.rgb, tris: c.tris})), 'c', .06, .9999999, 2e-4) }, outlines: outlinesSvg, get P() { return P }, get X() { return X }};
}
