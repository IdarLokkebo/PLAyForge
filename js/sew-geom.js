/* Sewing geometry: thin printed templates for cutting and marking cloth, and stiffener inserts that go inside a sewn piece.
   A design is a set of pieces. Each piece has an outline (a rectangle, an ellipse or your own SVG drawing), a seam allowance, and optionally
   notches, fold lines and zones. From that the tool prints
   - a TEMPLATE per piece: a thin flat plate in the shape of the cut line, with the sewing line as dashes you can mark through, fold lines,
     notch marks, a grain arrow, a label, and ways to hold the cloth (pin holes along the allowance, a grip texture)
   - an INSERT per zone: the part of the piece that must be stiff (a cap brim, a pouch flap, a bag bottom), a little smaller than the sewing
     line, solid or open (grid, honeycomb, holes, flexible slots), with sewing holes along its border and thin hinge lines at the folds
   Everything prints flat on the plate (z = 0), face up. The outline maths is in js/pattern-core.js, shared with other cloth tools.
   Defaults and the example designs are plain JavaScript and also run in Node. Nothing here is printed yet, so every size and clearance is untested. */
{
globalThis.SEW_SURFACES = ['solid', 'grid', 'honey', 'holes', 'flex'];

const mkPiece = o => ({name: 'Piece', copies: 2, mirror: false, shape: 'rect', w: 100, h: 120, rt: 0, rb: 0, svg: null, size: 100, only: -1, rot: 0, flip: false,
  line: 'sew', allow: 10, aT: -1, aR: -1, aB: -1, aL: -1, grain: 'v', notches: [], folds: [], zones: [], ...o});
const mkZone = o => ({fx0: 0, fy0: 0, fx1: 1, fy1: 1, surface: 'default', flex: false, n: 1, ...o});
globalThis.SEW_NEW_PIECE = mkPiece; globalThis.SEW_NEW_ZONE = mkZone;

/* the example designs: sizes are the finished (sewing line) sizes in mm */
globalThis.SEW_EXAMPLES = {
  'Mini drawstring bag': () => ({pieces: [mkPiece({name: 'Bag panel', copies: 2, w: 100, h: 120, rb: 14, allow: 10, aT: 30,
      notches: [{at: .36, label: 'A'}, {at: .86, label: 'A'}], folds: [{axis: 'h', at: -14}],
      zones: [mkZone({fy0: .78, fy1: 1, surface: 'grid', n: 1})]})]}),
  'Pouch with a stiff flap': () => ({pieces: [mkPiece({name: 'Pouch front', copies: 1, w: 90, h: 110, rb: 22, rt: 4, allow: 8,
      notches: [{at: .61, label: 'B'}], folds: [{axis: 'h', at: 34}],
      zones: [mkZone({fy0: 0, fy1: .31, surface: 'honey', n: 1})]}),
    mkPiece({name: 'Pouch back', copies: 1, w: 90, h: 110, rb: 22, allow: 8, notches: [{at: .61, label: 'B'}]})]}),
  'Round ear with an insert': () => ({pieces: [mkPiece({name: 'Ear', copies: 4, mirror: true, shape: 'ellipse', w: 46, h: 64, allow: 7, grain: 'v',
      notches: [{at: 0, label: 'C'}], zones: [mkZone({fx0: .1, fx1: .9, fy0: .12, fy1: 1, surface: 'holes', flex: true, n: 2})]})]})};

globalThis.SEW_DEFAULTS = () => ({
  unit: 'cm', sel: 0, make: 'both', scope: 'all',
  pieces: SEW_EXAMPLES['Mini drawstring bag']().pieces,
  // template
  t: 1, rimH: 0, rimW: 1.2, hold: 'pins', pinD: 1, pinGap: 15, mark: 'slots', markW: 1, label: true, notch: 3.5,
  // insert
  it: .8, clr: .4, bw: 4, sewD: 1.2, sewGap: 4, surface: 'grid', cell: 7, strut: 1.4, hinge: true, hingeW: 1.6, hingeT: .4,
  nozzle: .4, layer: .2, bedX: 256, bedY: 256,
  cols: {template: {name: 'Light grey', hex: '#c9ced6', finish: 'matte'}, insert: {name: 'Plum', hex: '#7b5ea7', finish: 'matte'}, flex: {name: 'Teal TPU', hex: '#2fa59b', finish: 'matte'}}});

globalThis.SewGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const core = PatternCore(wasm, K), {U, grow, bbox} = core;
const ext = (c, h, z0 = 0) => K(K(c.extrude(h)).translate([0, 0, z0]));
const mU = a => K(a.length === 1 ? a[0] : Manifold.union(a));
const rectCS = (x0, y0, x1, y1) => core.polyCS([core.rectPoly(x0, y0, x1, y1, 0)]);
const polysOf = c => c.toPolygons().map(p => p.map(q => [+q[0].toFixed(2), +q[1].toFixed(2)]));

/* text as a flat shape, centred; null where the fonts are not loaded (Node) */
function text(str, size, maxW) {
  if (!str || !CG || !CG.h || !CG.h.textCS) return null;
  try { const c = CG.h.textCS({text: str, size, font: 'Grotesk', arc: 'none', arcR: 45, space: 0}); const pl = c.toPolygons(); CG.h.free(); if (!pl.length) return null;
    let r = core.polyCS(pl); const b = bbox(r), w = b.x1 - b.x0; if (maxW && w > maxW) r = K(r.scale([maxW / w, maxW / w]));
    const b2 = bbox(r); return K(r.translate([-(b2.x0 + b2.x1) / 2, -(b2.y0 + b2.y1) / 2])) } catch (e) { return null } }

/* ---------- one piece: sewing line, cut line ---------- */
const sides = pc => { const a = pc.allow; return {t: pc.aT >= 0 ? pc.aT : a, r: pc.aR >= 0 ? pc.aR : a, b: pc.aB >= 0 ? pc.aB : a, l: pc.aL >= 0 ? pc.aL : a} };
function outline(pc, notes) {
  const a = sides(pc), z = {t: 0, r: 0, b: 0, l: 0}, neg = {t: -a.t, r: -a.r, b: -a.b, l: -a.l};
  let sew, cut;
  if (pc.shape === 'rect') {
    const b = {x0: -pc.w / 2, x1: pc.w / 2, y0: -pc.h / 2, y1: pc.h / 2}, r = [pc.rt, pc.rt, pc.rb, pc.rb];
    if (pc.line === 'cut') { cut = core.rectSides(b, z, r); sew = core.rectSides(b, neg, r) } else { sew = core.rectSides(b, z, r); cut = core.rectSides(b, a, r) } }
  else {
    const base = core.shape({shape: pc.shape, w: pc.w, h: pc.h, svg: pc.svg, size: pc.size, only: pc.only, rot: pc.rot, mirror: pc.flip});
    if (pc.shape === 'svg' && !pc.svg) notes.push(`${pc.name}: no drawing is loaded. Choose an SVG file for this piece.`);
    if (pc.line === 'cut') { cut = base; sew = grow(base, -pc.allow) } else { sew = base; cut = grow(base, pc.allow) }
    if (pc.shape !== 'rect' && (pc.aT >= 0 || pc.aR >= 0 || pc.aB >= 0 || pc.aL >= 0)) notes.push(`${pc.name}: a different allowance per side works for rectangles only. The same allowance is used all round.`) }
  if (sew.isEmpty()) notes.push(`${pc.name}: the allowance is bigger than the piece, so nothing is left of the sewing line.`);
  return {sew, cut, sb: sew.isEmpty() ? bbox(cut) : bbox(sew), cb: bbox(cut), a} }

const zoneBox = (g, z) => { const W = g.sb.x1 - g.sb.x0, H = g.sb.y1 - g.sb.y0, f = Math.min, M = Math.max;
  return {x0: g.sb.x0 + f(z.fx0, z.fx1) * W, x1: g.sb.x0 + M(z.fx0, z.fx1) * W, y1: g.sb.y1 - f(z.fy0, z.fy1) * H, y0: g.sb.y1 - M(z.fy0, z.fy1) * H} };
const foldLine = (g, f) => f.axis === 'v' ? [[g.sb.x0 + f.at, g.cb.y0], [g.sb.x0 + f.at, g.cb.y1]] : [[g.cb.x0, g.sb.y1 - f.at], [g.cb.x1, g.sb.y1 - f.at]];

/* ---------- template ---------- */
function template(P, pc, g, notes) {
  const t = P.t, W = g.cb.x1 - g.cb.x0, H = g.cb.y1 - g.cb.y0;
  const marks = pc.notches.map(n => ({o: core.onOutline(g.cut, n.at), n})).filter(q => q.o);
  const outline = U([g.cut, ...marks.map(q => core.tab(q.o, P.notch))]);
  let m = ext(outline, t);
  const adds = [];
  if (P.rimH > 0) { const ring = K(g.cut.subtract(grow(g.cut, -P.rimW))); adds.push(ext(ring, P.rimH, t - .01)) }
  const minA = pc.shape === 'rect' ? Math.min(g.a.t, g.a.r, g.a.b, g.a.l) : pc.allow;
  if ((P.hold === 'dots' || P.hold === 'both')) {
    const band = K(grow(g.cut, -.8).subtract(grow(g.sew, 1.5)));
    if (band.area() < 30) notes.push(`${pc.name}: the allowance is too narrow for a grip texture.`);
    else { const lat = core.lattice('holes', g.cb, 2.8, 1.6, 2600); adds.push(ext(K(lat.cs.intersect(band)), .35, t - .01));
      if (lat.cell > 2.9) notes.push(`${pc.name}: the grip dots are spaced ${lat.cell.toFixed(1)} mm because there would be too many.`) } }
  if (adds.length) m = mU([m, ...adds]);
  const thru = [], eng = [];
  if (P.hold === 'pins' || P.hold === 'both') {
    if (minA < 4) notes.push(`${pc.name}: the allowance (${minA.toFixed(1)} mm) is too narrow for pin holes. Use at least 4 mm.`);
    else { const h = core.holesAlong(g.cut, minA / 2, P.pinGap, P.pinD); thru.push(h); if (h.cut) notes.push(`${pc.name}: too many pin holes, some were left out. Widen the spacing.`) } }
  if (P.mark !== 'none' && !g.sew.isEmpty()) {
    const dashes = U(g.sew.toPolygons().map(p => core.dashesAlong(p, 6, 3, P.markW)));
    if (P.mark === 'slots') thru.push(dashes); else eng.push(dashes) }
  const inner = K(grow(g.cut, -(P.rimH > 0 ? P.rimW + .6 : .8)));
  pc.folds.forEach(f => { const [a, b] = foldLine(g, f); eng.push(K(core.dashLine(a, b, 10, 2.5, P.markW).intersect(inner))) });
  let engLabels = 0;
  if (P.label) {
    const sw = g.sb.x1 - g.sb.x0, sh = g.sb.y1 - g.sb.y0, cx = (g.sb.x0 + g.sb.x1) / 2, cy = (g.sb.y0 + g.sb.y1) / 2;
    const size = Math.max(3, Math.min(7, Math.min(sw, sh) * .1)), lab = `${pc.name}  x${pc.copies}${pc.mirror && pc.copies > 1 ? ' (half mirrored)' : ''}`;
    const tx = text(lab, size, sw * .85); if (tx) { eng.push(K(tx.translate([cx, cy + size]))); engLabels++ }
    pc.notches.forEach((n, i) => { const o = marks.find(q => q.n === n); if (!o || !n.label) return; const tl = text(n.label, 3.6, 6); if (tl) { eng.push(K(tl.translate([o.o.p[0] - o.o.n[0] * 5.5, o.o.p[1] - o.o.n[1] * 5.5]))); engLabels++ } });
    if (!engLabels && CG && CG.h) notes.push(`${pc.name}: the label could not be made.`) }
  if (pc.grain !== 'none') {
    const cx = (g.sb.x0 + g.sb.x1) / 2, cy = (g.sb.y0 + g.sb.y1) / 2, L = Math.min(70, Math.max(0, (pc.grain === 'v' ? g.sb.y1 - g.sb.y0 : g.sb.x1 - g.sb.x0) * .45));
    if (L > 20) eng.push(K(core.arrow(pc.grain === 'v' ? [cx, cy - L / 2 - 16] : [cx - L / 2, cy - 16], pc.grain === 'v' ? [cx, cy + L / 2 - 16] : [cx + L / 2, cy - 16], .8, 5).intersect(inner))) }
  const cutAway = [];
  if (thru.length) cutAway.push(ext(U(thru), t + P.rimH + 2, -1));
  if (eng.length) cutAway.push(ext(U(eng), 1.2, t - .4));
  if (cutAway.length) m = K(m.subtract(mU(cutAway)));
  if (W > 150 && t < 1.2) notes.push(`${pc.name}: a flat plate ${W.toFixed(0)} mm wide can lift at the corners. Use a brim or a little more thickness, or print it in PETG.`);
  return m }

/* ---------- inserts ---------- */
function insert(P, pc, g, z, zi, notes) {
  const box = zoneBox(g, z), zc = K(g.sew.intersect(rectCS(box.x0, box.y0, box.x1, box.y1)));
  const ins = K(grow(zc, -P.clr));
  const nm = `${pc.name} insert${pc.zones.length > 1 ? ' ' + (zi + 1) : ''}`;
  if (ins.isEmpty() || ins.area() < 25) { notes.push(`${nm}: the zone is too small or outside the piece, so no insert is made.`); return null }
  const surf = z.surface === 'default' ? P.surface : z.surface, t = P.it, inner = K(grow(ins, -P.bw)), sub = [];
  const sewHoles = core.holesAlong(ins, P.bw / 2, P.sewGap, P.sewD);
  if (P.bw < P.sewD + 1.6) notes.push(`${nm}: the border (${P.bw} mm) is narrow for ${P.sewD} mm sewing holes. Make it at least ${(P.sewD + 1.6).toFixed(1)} mm.`);
  sub.push(sewHoles);
  let lat = null;
  if (surf !== 'solid') { if (inner.isEmpty()) notes.push(`${nm}: the border leaves no room for the open surface, so it is made solid.`); else { lat = core.lattice(surf, bbox(inner), P.cell, P.strut); sub.push(K(lat.cs.intersect(inner)));
    if (lat.cell > P.cell * 1.01) notes.push(`${nm}: the holes are spaced ${lat.cell.toFixed(1)} mm because there would be too many.`) } }
  if (surf !== 'solid' && P.strut < P.nozzle * 2) notes.push(`${nm}: struts thinner than two lines of a ${P.nozzle} mm nozzle (${(P.nozzle * 2).toFixed(1)} mm) may print weakly.`);
  let m = ext(ins, t);
  m = K(m.subtract(ext(U(sub), t + 2, -1)));
  if (P.hinge && t > P.hingeT + .15) { const hs = [];
    pc.folds.forEach(f => { const [a, b] = foldLine(g, f), band = K(core.line(a, b, P.hingeW).intersect(ins)); if (!band.isEmpty()) hs.push(ext(band, t, P.hingeT)) });
    if (hs.length) { m = K(m.subtract(mU(hs))); notes.push(`${nm}: thin hinge lines (${P.hingeW} mm wide, ${P.hingeT} mm left) at the fold lines, so the insert folds there.`) } }
  const flex = !!z.flex;
  return {name: nm, key: flex ? 'flex' : 'insert', m, n: Math.max(1, Math.min(8, Math.round(z.n || 1))), flex, surf, shape: ins} }

/* ---------- build ---------- */
function build(P) { try { return build2(P) } finally { free() } }
function build2(P) {
  const notes = [], parts = [], flat = [], gs = [];
  const list = P.pieces.map((pc, i) => [pc, i]).filter(([pc, i]) => P.scope === 'all' || i === P.sel);
  P.pieces.forEach((pc, i) => {
    const g = outline(pc, notes); g.i = i; gs[i] = g;
    const zs = pc.zones.map(z => { const b = zoneBox(g, z); const c = K(g.sew.intersect(rectCS(b.x0, b.y0, b.x1, b.y1))); return polysOf(c) });
    const ring = core.ring(g.cut);
    flat[i] = {name: pc.name, cut: polysOf(g.cut), sew: polysOf(g.sew), sb: g.sb, cb: g.cb, zones: zs, zboxes: pc.zones.map(z => zoneBox(g, z)),
      folds: pc.folds.map(f => foldLine(g, f)), notches: pc.notches.map(n => { const o = core.onOutline(g.cut, n.at); return o ? {p: o.p, n: o.n, label: n.label} : null }).filter(Boolean),
      ring: ring.map(o => o.p) } });
  for (const [pc, i] of list) {
    const g = gs[i];
    if (P.make !== 'inserts') parts.push({name: `${pc.name} template`, key: 'template', m: template(P, pc, g, notes), piece: i});
    if (P.make !== 'templates') pc.zones.forEach((z, zi) => { const r = insert(P, pc, g, z, zi, notes); if (r) { for (let k = 0; k < r.n; k++) parts.push({name: r.name + (r.n > 1 ? ` ${k + 1}` : ''), key: r.key, m: r.m, piece: i, copy: k}) } }) }
  P.pieces.forEach(pc => { if (pc.shape === 'svg' && !pc.svg) return; const a = pc.copies; if (pc.mirror && a > 1) notes.push(`${pc.name}: cut ${a}, half of them mirrored. Turn the template over for the mirrored ones.`); else notes.push(`${pc.name}: cut ${a}.`) });
  if (!parts.length) return {empty: true, notes: [...notes, 'Nothing to print. Add a piece, or turn on templates or inserts.'], flat};
  const bb = parts.map(p => { const b = p.m.boundingBox(); return {w: b.max[0] - b.min[0], h: b.max[1] - b.min[1], b} });
  bb.forEach((b, i) => { if (b.w > P.bedX || b.h > P.bedY) notes.push(`${parts[i].name} is ${b.w.toFixed(0)} × ${b.h.toFixed(0)} mm, bigger than the ${P.bedX} × ${P.bedY} mm bed. Make the piece smaller, or ask for splitting in a later version.`) });
  const pk = core.pack(bb, P.bedX, P.bedY, 5);
  if (!pk.fits && !bb.some(b => b.w > P.bedX || b.h > P.bedY)) notes.push('Not everything fits on one bed. Show only this piece, or print templates and inserts in turns.');
  const out = parts.map((p, i) => { const q = pk.pos[i], b = bb[i].b, m = K(p.m.translate([-P.bedX / 2 + q.x - b.min[0], P.bedY / 2 - q.y - b.max[1], 0]));
    const mb = m.boundingBox();
    return {name: p.name, key: p.key, piece: p.piece, tris: tris(m), vol: m.volume(), bb: mb, W: bb[i].w, D: bb[i].h, H: mb.max[2]} });
  if (P.make !== 'inserts' && P.hold === 'none') notes.push('No cloth holding is on. Hold the cloth with clips or tape, or turn on pin holes or the grip texture.');
  notes.push('Nothing here is printed yet, so every size and clearance is untested. Print one small piece first and check the sewing line against a ruler.');
  const dims = out.length + (out.length === 1 ? ' part' : ' parts') + ', ' + out.map(p => `${p.name} ${p.W.toFixed(0)} × ${p.D.toFixed(0)}`).join(', ') + ' mm';
  return {empty: false, parts: out, notes, dims, vol: out.reduce((a, p) => a + p.vol, 0), flat, fits: pk.fits,
    pieceSet: pieceSet(P, flat)} }

/* the pieces of a design in a plain form other tools can read: outlines in mm, notch marks and fold lines */
function pieceSet(P, flat) {
  return {format: 'playforge-pieces', version: 1, unit: 'mm', pieces: P.pieces.map((pc, i) => ({name: pc.name, copies: pc.copies, mirror: pc.mirror, sewLine: flat[i].sew, cutLine: flat[i].cut, allowance: pc.allow,
    notches: pc.notches.map((n, k) => ({label: n.label, at: n.at, point: (flat[i].notches[k] || {}).p || null})), folds: flat[i].folds, zones: flat[i].zones})) } }
return {build, parseSvg: CG && CG.parseSvg};
};
}
