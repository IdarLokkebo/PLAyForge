/* Wand maker geometry. Kind "box": a long box with a lid for one wand.
   Four lid types (lift off, hinged, sliding, end cap), three body shapes, bands, a raised lid panel, ribs and a label recess.
   Printed as is (each part in one piece, long parts in sections), as separate flat plates, or flat-packed with thin hinges that fold up.
   While building, a = across (becomes y), b = up (becomes z) and c = along the wand (becomes x). */
globalThis.WAND_DEFAULTS = () => ({
  kind: 'box',                          // box or stand
  sm: 'wall', ss: 'cradles', n: 1,      // stand: wall mounted or standing; cradles or socket; how many wands
  sp: 0, ang: 0, look: 'classic',       // distance between the two cradles (0 = auto), angle, simple / classic / stylish
  play: .8, aw: 4, pt: 5, we: 18, wt: 6, screw: 4,   // play round the wand, wall round it, plate thickness, wand width where it stands in a socket, tip width, screw size
  wl: 340, wd: 22, rm: 5,               // wand length, thickest part of the wand, room all round the wand
  shape: 'rect', cs: 8,                 // rect, chamfer or hex; size of the chamfered corners
  t: 2.4, clr: .3,                      // wall thickness, play between lid and body
  lid: 'lift', split: .5, sk: 14,       // lift, hinged, slide or cap; share of the inside height that is body; how far the lid skirt reaches down
  cd: 40, hinge: .5, grip: 6,           // cap depth, strap thickness of the hinged lid, thumb notch radius of the sliding lid
  mode: 'one', sections: 0, diag: true, // one, sep or fold; sections along the length (0 = as few as needed); allow the diagonal of the plate
  bands: 3, bw: 6, bh: 1.2, ends: true, ew: 10,   // rings round the box, rings at the ends
  panel: true, pm: 8, ph: .8, ribs: 2, label: true, lw: 70, lh: 16, ld: .8,
  material: 'pla', layer: .2, colors: [{name: 'Walnut', hex: '#6b4a32', finish: 'matte'}],
  bedX: 256, bedY: 256});

globalThis.WAND_MATERIALS = {pla: ['PLA', 50], petg: ['PETG', 70], asa: ['ASA or ABS', 90]};

globalThis.WandGeom = (THREE, wasm, tris) => {
const {Manifold, CrossSection: CS} = wasm;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const EPS = .01, RAD = Math.PI / 180, BIG = 1e4;

/* ---------- 2D helpers on convex polygons, counter-clockwise, points [a, b] ---------- */
const offsetPoly = (p, d) => p.map((v, i) => { const u = p[(i + p.length - 1) % p.length], w = p[(i + 1) % p.length];
  const n = (x, y) => { const dx = y[0] - x[0], dy = y[1] - x[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l] }, n1 = n(u, v), n2 = n(v, w), k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
  return [v[0] + (n1[0] + n2[0]) * k, v[1] + (n1[1] + n2[1]) * k] });
const clip = (p, y0, below) => { const o = [], inside = q => below ? q[1] <= y0 + 1e-9 : q[1] >= y0 - 1e-9;
  for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length], ia = inside(A), ib = inside(B);
    if (ia) o.push(A);
    if (ia !== ib) { const k = (y0 - A[1]) / (B[1] - A[1]); o.push([A[0] + (B[0] - A[0]) * k, y0]) } }
  return o.filter((q, i) => { const r = o[(i + 1) % o.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 1e-6 }) };
const topWidth = p => { const m = Math.max(...p.map(q => q[1])), r = p.filter(q => q[1] > m - 1e-6).map(q => q[0]); return Math.max(...r) - Math.min(...r) };
const botWidth = p => { const m = Math.min(...p.map(q => q[1])), r = p.filter(q => q[1] < m + 1e-6).map(q => q[0]); return Math.max(...r) - Math.min(...r) };
const perim = p => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + Math.hypot(q[0] - r[0], q[1] - r[1]) }, 0);
const halfW = p => Math.max(...p.map(q => Math.abs(q[0])));
const innerPoly = (iw, ih, t, shape, cs0) => { const w = iw / 2, b0 = t, T = t + ih, cs = Math.max(0, Math.min(cs0, w - 2, ih / 2 - 1));
  if (shape === 'chamfer' && cs > .5) return [[-w + cs, b0], [w - cs, b0], [w, b0 + cs], [w, T - cs], [w - cs, T], [-w + cs, T], [-w, T - cs], [-w, b0 + cs]];
  if (shape === 'hex') { const m = (b0 + T) / 2, h = iw * .275; return [[-h, b0], [h, b0], [w, m], [h, T], [-h, T], [-w, m]] }
  return [[-w, b0], [w, b0], [w, T], [-w, T]] };

/* ---------- 3D helpers ---------- */
const poly = p => K(new CS([p.map(q => [q[0], q[1]])], 'Positive'));
const exs = (cs, c0, c1) => K(K(cs.extrude(c1 - c0)).translate([0, 0, c0]));
const ex = (p, c0, c1) => exs(poly(p), c0, c1);
const box = (a0, a1, b0, b1, c0, c1) => K(K(Manifold.cube([a1 - a0, b1 - b0, c1 - c0], false)).translate([a0, b0, c0]));
const toWorld = m => K(m.transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1]));   // (a, b, c) -> (y, z, x)
const sq = (w, h) => K(CS.square([w, h], true));
const rrect = (w, h, r) => { r = Math.max(.01, Math.min(r, w / 2 - .01, h / 2 - .01)); return K(K(CS.square([w - 2 * r, h - 2 * r], true)).offset(r, 'Round', 2, 28)) };
const sub = (a, ...r) => { let m = a; for (const x of r) if (x) m = K(m.subtract(x)); return m };
const uni = (...r) => { const l = r.filter(Boolean); return l.length === 1 ? l[0] : K(Manifold.union(l)) };
const centres = (n, a, b) => Array.from({length: n}, (_, i) => a + (b - a) * (i + 1) / (n + 1));
const lowest = m => { const bb = m.boundingBox(); return K(m.translate([0, 0, -bb.min[2]])) };

/* ---------- the plate: where each part goes ---------- */
const fitOf = (w, d, P) => { const X = P.bedX - 4, Y = P.bedY - 4;
  if (w <= X && d <= Y) return {rot: 0};
  if (w <= Y && d <= X) return {rot: 90};
  if (P.diag) for (let a = 1; a < 90; a++) { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); if (w * c + d * s <= X && w * s + d * c <= Y) return {rot: a, alone: true} }
  return null };
function pack(items, P) {
  const X = P.bedX - 4, Y = P.bedY - 4, gap = 5, plates = [], big = [];
  const prep = [];
  for (const it of items) { const b0 = it.m.boundingBox(), f = fitOf(b0.max[0] - b0.min[0], b0.max[1] - b0.min[1], P);
    if (!f) { big.push(it); continue }
    const m = f.rot ? K(it.m.rotate([0, 0, f.rot])) : it.m, bb = m.boundingBox();
    prep.push({name: it.name, m: K(m.translate([-bb.min[0], -bb.min[1], 0])), w: bb.max[0] - bb.min[0], d: bb.max[1] - bb.min[1], alone: !!f.alone}) }
  prep.sort((p, q) => q.w - p.w);
  for (const it of prep.filter(p => p.alone)) plates.push({alone: true, rows: [], items: [{...it, x: 0, y: 0}]});
  for (const it of prep.filter(p => !p.alone)) {
    let done = false;
    for (const pl of plates) { if (pl.alone) continue;
      for (let i = 0; i < pl.rows.length && !done; i++) { const r = pl.rows[i], last = i === pl.rows.length - 1;
        if (r.x + it.w <= X && (it.d <= r.d || (last && r.y + it.d <= Y))) { pl.items.push({...it, x: r.x, y: r.y}); r.x += it.w + gap; r.d = Math.max(r.d, it.d); done = true } }
      if (done) break;
      const lr = pl.rows[pl.rows.length - 1], y = lr ? lr.y + lr.d + gap : 0;
      if (y + it.d <= Y) { pl.rows.push({x: it.w + gap, y, d: it.d}); pl.items.push({...it, x: 0, y}); done = true; break } }
    if (!done) plates.push({rows: [{x: it.w + gap, y: 0, d: it.d}], items: [{...it, x: 0, y: 0}]}) }
  return {big, plates: plates.map(pl => ({names: pl.items.map(i => i.name), m: K(Manifold.compose(pl.items.map(it => K(it.m.translate([it.x - P.bedX / 2 + 2, it.y - P.bedY / 2 + 2, 0])))))}))} }

function build(P) { try { return P.kind === 'stand' ? buildStand(P) : buildBox(P) } finally { free() } }


/* ---------- the stands ---------- */
function buildStand(P) {
  const notes = [], wall = P.sm === 'wall', sock = !wall && P.ss === 'socket', look = P.look, st = look === 'stylish', cl = look !== 'simple';
  const r = P.wd / 2 + P.play, aw = P.aw, pt = P.pt, ar = 14, n = Math.max(1, Math.round(P.n));
  const sp = Math.max(60, Math.min(P.sp > 0 ? P.sp : Math.round(P.wl * .6), P.wl - 40)), th = P.ang * RAD;
  const rad = look === 'simple' ? 0 : look === 'classic' ? 3 : 5, flare = look === 'simple' ? 0 : look === 'classic' ? 3 : 5, topE = Math.max(8, r * .7);
  const E = (cs, h) => K(cs.extrude(h));                                      // extrude along z
  const armSolid = (prof, x0, x1) => K(K(prof.extrude(x1 - x0)).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, x0, 0, 0, 1]));   // section (a = y, b = z), along c = x
  /* the profile of one or more cradle slots: a block with U shaped slots open at the top */
  const slotBlock = (y0, y1, z0, z1, slots) => { let b = K(K(CS.square([y1 - y0, z1 - z0], false)).translate([y0, z0]));
    if (rad) b = K(K(K(b.offset(-rad, 'Round', 2, 16)).offset(rad, 'Round', 2, 16)));
    for (const [cy, cz] of slots) { const top = z1 + 1, c = K(K(CS.circle(r, 48)).translate([cy, cz]));
      let slot = K(K(CS.square([2 * r, top - cz], false)).translate([cy - r, cz]));
      if (flare) slot = K(CS.union([slot, K(new CS([[[cy - r, z1 - flare - 2], [cy + r, z1 - flare - 2], [cy + r + flare, top], [cy - r - flare, top]]], 'Positive'))]));
      b = K(b.subtract(c)); b = K(b.subtract(slot)) }
    return b };
  const outlineCS = (w, h) => look === 'simple' ? sq(w, h) : look === 'classic' ? rrect(w, h, Math.min(8, w / 3, h / 3)) : rrect(w, h, Math.min(w, h) / 2 - .01);
  const border = (cs, w, h) => { const o = K(cs.offset(-3, 'Round', 2, 24)), i = K(cs.offset(-4.4, 'Round', 2, 24)); return K(o.subtract(i)) };
  const items = [], pieces = [];
  let wands = [], section = null;
  const cyl = (h, r0, r1, seg = 40) => K(Manifold.cylinder(h, r0, r1, seg, false));

  if (wall || (!sock)) {
    /* ----- cradles: a bracket on the wall (staggered when there are several wands) or a foot on a desk ----- */
    const stag = n > 1 && wall, pitchV = 2 * r + 2 * aw + 2, stepU = ar + 4;
    if (wall) {
      const yc = pt + aw + r, uc = Array.from({length: n}, (_, i) => stag ? i * stepU : 0), vc = Array.from({length: n}, (_, i) => i * pitchV);
      const u0 = Math.min(...uc) - ar / 2, u1 = Math.max(...uc) + ar / 2, v0 = Math.min(...vc) - r - aw, v1 = Math.max(...vc) + r + topE;
      const pw = (u1 - u0) + 2 * 18, ph = (v1 - v0) + 2 * 12, pcx = (u0 + u1) / 2, pcz = (v0 + v1) / 2;
      let plate = K(E(outlineCS(pw, ph), pt).rotate([90, 0, 0])); plate = K(plate.translate([pcx, pt, pcz]));
      if (st) plate = uni(plate, K(K(E(border(outlineCS(pw, ph), pw, ph), 1).rotate([90, 0, 0])).translate([pcx, pt + 1, pcz])));
      const arms = vc.map((v, i) => armSolid(slotBlock(0, yc + r + aw, v - r - aw, v + r + topE, [[yc, v]]), uc[i] - ar / 2, uc[i] + ar / 2));
      let br = uni(plate, ...arms);
      const hr = P.screw / 2 + .2, hh = P.screw * 1.9 / 2;
      for (const sgn of [-1, 1]) { const hx = pcx + sgn * (pw / 2 - 9);
        const hole = K(K(Manifold.cylinder(pt + 2, hr, hr, 24, false)).rotate([-90, 0, 0])); const cone = K(K(Manifold.cylinder(hh - hr + .01, hr, hh, 24, false)).rotate([-90, 0, 0]));
        br = sub(br, K(hole.translate([hx, -1, pcz])), K(cone.translate([hx, pt - (hh - hr) + .01, pcz]))) }
      pieces.push({name: 'Bracket', m: br, count: 2, kind: 'wall'});
      const dx = sp * Math.cos(th), dz = sp * Math.sin(th);
      const place = k => K(K(br.rotate([0, -P.ang, 0])).translate([(k - .5) * dx, 0, (k - .5) * dz]));
      const asm = uni(place(0), place(1));
      for (let i = 0; i < n; i++) { const loc = [uc[i], yc, vc[i]], rot = q => [q[0] * Math.cos(th) - q[2] * Math.sin(th), q[1], q[0] * Math.sin(th) + q[2] * Math.cos(th)];
        const a = rot(loc), c0 = [a[0] - dx / 2, a[1], a[2] - dz / 2], c1 = [a[0] + dx / 2, a[1], a[2] + dz / 2]; wands.push({p: [(c0[0] + c1[0]) / 2, yc, (c0[2] + c1[2]) / 2], d: [Math.cos(th), 0, Math.sin(th)], len: P.wl, show: 'all'}) }
      pieces.assembled = asm; section = {polys: slotBlock(0, yc + r + aw, -r - aw, r + topE, [[yc, 0]]).toPolygons(), plate: [0, pt], circle: [yc, 0, P.wd / 2], title: 'Side view of a cradle, wall at the left'};
      notes.push(`Two brackets, ${(sp).toFixed(0)} mm apart along the wand${P.ang ? `. At ${P.ang}° the second bracket sits ${dx.toFixed(0)} mm along and ${dz.toFixed(0)} mm up from the first` : ''}. Fix each with 2 countersunk ${P.screw} mm screws.`);
      if (P.ang > 45) notes.push('Above 45° a wand can slide out of the cradle. Use a lower angle.');
      if (n > 1) notes.push(`The ${n} cradles step along the bracket so every wand lifts straight out.`);
    } else {
      const pitchY = 2 * r + aw, ys = Array.from({length: n}, (_, i) => (i - (n - 1) / 2) * pitchY), zc = pt + aw + r;
      const by0 = ys[0] - r - aw, by1 = ys[n - 1] + r + aw, fw = ar + 28, fd = (by1 - by0) + 28;
      let foot = K(E(outlineCS(fw, fd), pt));
      if (st) foot = uni(foot, K(K(E(border(outlineCS(fw, fd), fw, fd), 1)).translate([0, 0, pt])));
      const post = armSolid(slotBlock(by0, by1, pt - 1, zc + r + topE, ys.map(y => [y, zc])), -ar / 2, ar / 2);
      const fm = uni(foot, post); pieces.push({name: 'Foot', m: fm, count: 2, kind: 'foot'});
      pieces.assembled = uni(K(fm.translate([-sp / 2, 0, 0])), K(fm.translate([sp / 2, 0, 0])));
      ys.forEach(y => wands.push({p: [0, y, zc], d: [1, 0, 0], len: P.wl, show: 'all'}));
      section = {polys: slotBlock(by0, by1, 0, zc + r + topE, ys.map(y => [y, zc])).toPolygons(), plate: null, circles: ys.map(y => [y, zc, P.wd / 2]), title: 'End view of a foot'};
      notes.push(`Two feet, ${sp.toFixed(0)} mm apart, each with ${n} slot${n > 1 ? 's' : ''}. The wands lie across them. Glue a felt or rubber pad under each foot if the desk is slippery.`);
    }
  } else {
    /* ----- sockets: a base with tilted holes for the end of the wand ----- */
    const ho = P.we + 2 * P.play, ro = ho / 2 + aw + 1, bh = 26, bt = st ? 12 : 14, sink = Math.round(bt * .6);
    const pitch = ho + 2 * aw + 6, W = Math.max(.22 * P.wl, n * pitch + 26, 70), D = Math.max(.2 * P.wl, 56, 2 * (ro + 14)) + (P.ang > 0 ? 20 : 0);
    let base = K(E(outlineCS(W, D), bt));
    if (st) base = uni(base, K(K(E(outlineCS(W - 16, D - 16), 5)).translate([0, 0, bt])), K(K(E(border(outlineCS(W - 16, D - 16), W, D), 1)).translate([0, 0, bt + 5])));
    const z0 = st ? bt + 5 : bt, xs = Array.from({length: n}, (_, i) => (i - (n - 1) / 2) * pitch), ay = P.ang ? -(D / 2 - ro - 10) / 1 * 0 : 0;
    const axis = (m, x) => K(K(m.rotate([-P.ang, 0, 0])).translate([x, ay, z0]));
    const bosses = [], holes = [];
    for (const x of xs) { let b = cyl(bh, ro, ro - (cl ? 1 : 0)); if (st) for (const s of [.28, .55]) b = uni(b, K(K(cyl(2.4, ro + 1.2, ro + 1.2)).translate([0, 0, bh * s])));
      if (cl) b = uni(b, K(K(cyl(3, ro + 2.5, ro - 1)).translate([0, 0, 0]))); bosses.push(axis(b, x));
      const h = uni(K(K(cyl(bh + sink + 1, ho / 2, ho / 2)).translate([0, 0, -sink])), ...(cl ? [K(K(cyl(3, ho / 2, ho / 2 + 2.5)).translate([0, 0, bh - 2]))] : []));
      holes.push(axis(h, x)) }
    let sb = sub(uni(base, ...bosses), ...holes);
    pieces.push({name: 'Base', m: sb, count: 1, kind: 'base'}); pieces.assembled = sb;
    xs.forEach(x => { const d = [0, Math.sin(th), Math.cos(th)], from = [x + 0, ay + 0, z0]; const lo = [from[0] - d[0] * sink, from[1] - d[1] * sink, from[2] - d[2] * sink];
      wands.push({p: [lo[0] + d[0] * P.wl / 2, lo[1] + d[1] * P.wl / 2, lo[2] + d[2] * P.wl / 2], d, len: P.wl, show: 'all'}) });
    const sec = K(K(sb.rotate([-90, 0, 0])).slice(0)); section = {polys: sec.toPolygons(), plate: null, circles: [], title: 'Cut through the middle of the base', mirror: false};
    notes.push(`The wand stands in a ${ho.toFixed(1)} mm hole, ${(bh + sink).toFixed(0)} mm deep, ${P.ang ? `leaning ${P.ang}° back` : 'upright'}. The base is ${W.toFixed(0)} × ${D.toFixed(0)} mm.`);
    if (P.we > P.wd) notes.push('The hole is wider than the thickest part of the wand, so the wand would not reach the bottom. Set the width at the end to the thickest part or less.');
    if (Math.min(W, D) < .18 * P.wl) notes.push('The base is narrow for a tall wand. Add weight (coins, sand under a lid) or lean the wand less.');
  }
  const rawMain = pieces[0];
  /* ----- print plate ----- */
  const flat = pc => { // the way up each piece prints
    if (pc.kind === 'wall') return lowest(K(pc.m.rotate([90, 0, 0])));
    return lowest(pc.m) };
  for (const pc of pieces) for (let i = 0; i < pc.count; i++) items.push({name: pc.count > 1 ? `${pc.name} ${i + 1}` : pc.name, m: flat(pc)});
  const pk = pack(items, P);
  if (pk.big.length) notes.push(`Too big for the ${P.bedX} × ${P.bedY} mm bed: ${pk.big.map(b => b.name).join(', ')}. Use a shorter spacing or fewer wands.`);
  if (look === 'simple') notes.push('Simple: plain blocks, no rounding.'); else if (look === 'classic') notes.push('Classic: rounded corners and a flared mouth on the cradles or the socket.'); else notes.push('Stylish: pill shaped plates with a raised border, a flared mouth, and a stepped base with rings on the sockets.');
  notes.push(`Printed plastic is not food safe. Wall ${P.aw} mm round the wand, play ${P.play} mm. Untested in plastic.`);
  const closed = pieces.assembled, cb = closed.boundingBox(), dims = `${(cb.max[0] - cb.min[0]).toFixed(0)} × ${(cb.max[1] - cb.min[1]).toFixed(0)} × ${(cb.max[2] - cb.min[2]).toFixed(0)} mm`;
  const plates = pk.plates.map((pl, i) => ({name: `Plate ${i + 1}`, parts: pl.names, tris: tris(pl.m), top: K(pl.m.project()).toPolygons(), m: pl.m}));
  const row = plates.length ? uni(...plates.map((pl, i) => K(pl.m.translate([i * (P.bedX + 20), 0, 0])))) : null;
  return {empty: false, kind: 'stand', notes, tris: tris(closed), trisOpen: tris(closed), trisPlates: row ? tris(row) : new Float32Array(0), plates, vol: closed.volume(), dims, bb: cb, wands, standSection: section,
    L: P.wl, iw: P.wd, ih: P.wd, sections: 1, lid: P.ss, mode: 'one', partVol: {}, overlap: 0, bodyVol: 0, lidVol: 0}
}

function buildBox(P) {
  const notes = [], t = P.t, c = P.clr;
  const iw = P.wd + 2 * P.rm, ih = iw, L = P.wl + 2 * P.rm;
  if (t < 1.2 || iw < 6 || L < 20) return {empty: true, notes: ['The box is too small or too thin to build.']};
  let lid = P.lid; const mode = P.mode, one = mode === 'one';
  if (lid === 'slide' && P.shape !== 'rect') { notes.push('The sliding lid needs the rectangle shape, so a lift-off lid is used.'); lid = 'lift' }
  if (!one && (lid === 'hinged' || lid === 'slide')) { notes.push(`The ${lid === 'hinged' ? 'hinged' : 'sliding'} lid is only made in one piece, so a lift-off lid is used here.`); lid = 'lift' }
  const cap = lid === 'cap', slide = lid === 'slide', hinged = lid === 'hinged';
  if (t < 1.6) notes.push('Walls under 1.6 mm are weak. 2.4 mm or more is better for a long box.');

  /* ----- outlines ----- */
  const I = innerPoly(iw, ih, t, P.shape, P.cs), O = offsetPoly(I, t), Htot = 2 * t + ih, hs = t + Math.max(.2, Math.min(.8, P.split)) * ih;
  const sk = Math.max(6, Math.min(P.sk, hs - t - 2)), zl = hs - sk;
  Of0 = offsetPoly(I, 2 * t + c), Of = cap ? Of0 : clip(Of0, Htot, true), cavL = cap ? offsetPoly(I, t + c) : clip(offsetPoly(I, t + c), t + ih, true);
  const Lb = cap ? L + t : L + 2 * t;                                   // length of the body
  const lidC0 = cap ? Lb - P.cd : -(t + c), lidC1 = cap ? Lb + c + t : Lb + c + t;
  let bodyOut, bodyHole, lidOut, lidHole, slideD = null;
  if (slide) { const lip = Math.max(1.6, t * .8), tp = Math.max(1.6, t * .7), gd = Math.min(1.8, t - .8), zg = t + ih, Hs = zg + tp + 2 * c + lip, w = iw / 2;
    slideD = {lip, tp, gd, zg, Hs}; bodyOut = [[-w - t, 0], [w + t, 0], [w + t, Hs], [-w - t, Hs]]; bodyHole = [[-w, t], [w, t], [w, Hs + 1], [-w, Hs + 1]] }
  else if (cap) { bodyOut = O; bodyHole = I }
  else { bodyOut = clip(O, hs, true); bodyHole = clip(I, hs + 1, true) }
  if (!slide) { lidOut = cap ? Of : clip(Of, zl, false); lidHole = cap ? cavL : clip(cavL, zl - 1, false) }

  /* ----- the bare parts ----- */
  let body = sub(ex(bodyOut, 0, Lb), ex(bodyHole, t, cap ? Lb + 1 : Lb - t));
  let lidM;
  if (slide) { const {tp, gd, zg, Hs} = slideD, w = iw / 2;
    for (const s of [-1, 1]) body = sub(body, box(s > 0 ? w - 1 : -w - gd, s > 0 ? w + gd : -w + 1, zg, zg + tp + 2 * c, -1, t + L));
    body = sub(body, box(-w - gd, w + gd, zg, Hs + 1, -1, t + .01));
    const pw = iw + 2 * gd - 2 * c; lidM = box(-pw / 2, pw / 2, zg + c, zg + c + tp, 0, L + t - c);
    if (P.grip > 1) lidM = sub(lidM, K(K(Manifold.cylinder(tp + 2, P.grip, P.grip, 32, true)).translate([0, zg + c + tp / 2, 0]))) }
  else lidM = sub(ex(lidOut, lidC0, lidC1), ex(lidHole, cap ? lidC0 - 1 : -c, cap ? lidC1 - t : Lb + c));

  /* ----- bands and rings (part of the print in one piece mode) ----- */
  const bandC = [...centres(P.bands, 0, Lb), ...(P.ends ? [P.ew / 2, Lb - P.ew / 2] : [])], bh = P.bh, bw = P.bw;
  const rings = (outer, base, c0, c1, list) => { const r = K(poly(outer).subtract(poly(base)));
    return list.map(m => [Math.max(c0, m - bw / 2), Math.min(c1, m + bw / 2)]).filter(q => q[1] - q[0] > .5).map(q => exs(r, q[0], q[1])) };
  let bodyBands = [], lidBands = [];
  if (one && (P.bands > 0 || P.ends) && bh > 0) {
    if (slide) bodyBands = rings(offsetPoly(bodyOut, bh), bodyOut, 0, Lb, bandC);
    else if (cap) { bodyBands = rings(offsetPoly(O, bh), O, 0, Lb, bandC.filter(m => m < Lb - P.cd - bw)); if (P.cd > 3 * bw) lidBands = rings(offsetPoly(Of0, bh), Of0, lidC0, lidC1, [lidC0 + P.cd / 2]) }
    else { if (zl - .5 > t + 3) bodyBands = rings(clip(offsetPoly(O, bh), zl - .5, true), clip(O, zl - .5, true), 0, Lb, bandC);
      lidBands = rings(clip(clip(offsetPoly(Of0, bh), Htot + bh, true), zl, false), lidOut, lidC0, lidC1, bandC) } }

  /* ----- lid top: raised panel, ribs, label recess ----- */
  const topZ = slide ? slideD.zg + c + slideD.tp : Htot, aHalf = slide ? (iw + 2 * slideD.gd - 2 * c) / 2 : topWidth(Of) / 2;
  const tc0 = slide ? 0 : lidC0, tc1 = slide ? L + t - c : lidC1, pm = P.pm, pa = aHalf - pm, cc0 = tc0 + pm, cc1 = tc1 - pm;
  const deco = !cap && pa > 6 && cc1 - cc0 > 20 && (P.panel || P.ribs > 0 || P.label);
  const ribAt = () => { const out = [], a0 = P.label ? P.lh / 2 + 4 : 2.5; if (P.ribs > 0 && cc1 - cc0 > 30) for (let k = 0; k < P.ribs; k++) for (const s of [-1, 1]) { const a = s * (a0 + k * 3.6); if (Math.abs(a) < pa - 2.5) out.push(a) } return out };
  const labelBox = (z0, z1) => { const lw = Math.min(P.lw, cc1 - cc0 - 12), lh = Math.min(P.lh, 2 * pa - 6), cm = (tc0 + tc1) / 2; return P.label && lw > 12 && lh > 6 ? box(-lh / 2, lh / 2, z0, z1, cm - lw / 2, cm + lw / 2) : null };
  let lidD = lidM, bodyD = body, topPlate = null;
  if (one) {
    if (bodyBands.length) bodyD = uni(body, ...bodyBands);
    if (lidBands.length) lidD = uni(lidD, ...lidBands);
    if (deco) { const add = [];
      if (P.panel) add.push(box(-pa, pa, topZ - .01, topZ + P.ph, cc0, cc1));
      const zr = topZ + (P.panel ? P.ph : 0); for (const a of ribAt()) add.push(box(a - .7, a + .7, zr - .01, zr + .8, cc0 + 6, cc1 - 6));
      lidD = sub(uni(lidD, ...add), labelBox(zr - P.ld, zr + 2)) }
  } else if (deco) { // flat modes: the top decoration is a plate to glue on the lid
    const pt = Math.max(1.6, P.ph + 1.2); let tp = box(-pa, pa, 0, pt, cc0, cc1);
    for (const a of ribAt()) tp = uni(tp, box(a - .7, a + .7, pt - .01, pt + .8, cc0 + 6, cc1 - 6));
    tp = sub(tp, labelBox(pt - Math.min(P.ld, pt - .8), pt + 2)); topPlate = tp; lidD = uni(lidD, K(tp.translate([0, topZ, 0]))) }

  /* ----- the hinged lid lies open beside the body, joined by straps ----- */
  let hingedPiece = null;
  if (hinged) {
    const hb = botWidth(O) / 2, hr = topWidth(Of) / 2, wl = halfW(Of), Of00 = clip(Of0, Htot, true);
    const gapw = Math.max(8, (perim(Of00) - topWidth(Of00) - botWidth(Of00)) / 2 - (2 * t + c));
    const lw = K(K(toWorld(lidD).rotate([180, 0, 0])));
    const yc = hb + gapw + hr, lf = lowest(K(lw.translate([0, yc, 0]))), nS = Math.max(2, Math.min(5, Math.round(Lb / 80))), straps = [];
    for (const x of centres(nS, 0, Lb)) straps.push(K(K(Manifold.cube([14, gapw + 6, P.hinge], false)).translate([x - 7, hb - 3, 0])));
    hingedPiece = uni(toWorld(bodyD), lf, ...straps);
    notes.push(`The hinged lid prints open beside the box, joined by ${nS} thin straps (${P.hinge} mm) that bend round the back when it closes. Untested. PETG bends best.`) }

  /* ----- the closed and the open box for the 3D view ----- */
  const closed = uni(toWorld(bodyD), toWorld(lidD));
  const move = cap ? [P.cd + 30, 0, 0] : slide ? [L * .55, 0, 0] : [0, 0, Htot * .9];
  const open = uni(toWorld(bodyD), K(toWorld(lidD).translate(move)));

  /* ----- pieces to print ----- */
  const items = [], tab = Math.max(10, 3 * t), bwid = halfW(O) * 2, lwid = halfW(Of) * 2;
  let n = Math.max(0, Math.floor(P.sections));
  if (hinged || slide) n = 1;
  if (one) { if (!n) { n = 1; while (n < 8 && !(fitOf(Lb / n + (n > 1 ? tab : 0), bwid, P) && (cap || fitOf((lidC1 - lidC0) / n + (n > 1 ? tab : 0), lwid, P)))) n++ } }
  const sect = (name, solid, tabRing, cutRing, c0, c1, place) => { // solid is local; split along c with a stepped overlap
    if (n === 1) { items.push({name, m: place(toWorld(solid))}); return }
    for (let i = 0; i < n; i++) { const ci = c0 + (c1 - c0) * i / n, cj = c0 + (c1 - c0) * (i + 1) / n;
      let s = K(solid.intersect(box(-BIG, BIG, -BIG, BIG, ci, cj)));
      if (i < n - 1) s = uni(s, exs(tabRing, cj, cj + tab));
      if (i > 0) s = sub(s, exs(cutRing, ci - EPS, ci + tab + c));
      items.push({name: `${name} ${i + 1}`, m: place(toWorld(s))}) } };
  const turned = m => lowest(K(m.rotate([180, 0, 0]))), standing = m => lowest(K(m.rotate([0, -90, 0])));
  let strips = [], flatN = 1, X_mitre = null;
  if (one) {
    if (hinged) items.push({name: 'Box with hinged lid', m: lowest(hingedPiece)});
    else {
      const tubeHalf = cap ? offsetPoly(I, t / 2) : clip(offsetPoly(I, t / 2), hs + 1, true), tubeShr = cap ? offsetPoly(I, t / 2 - c) : clip(offsetPoly(I, t / 2 - c), hs + 1, true);
      const bodyBig = cap ? offsetPoly(O, 6) : slide ? bodyOut : clip(offsetPoly(O, 6), hs, true);
      sect('Body', bodyD, K(poly(bodyOut).subtract(poly(tubeHalf))), K(poly(bodyBig).subtract(poly(tubeShr))), 0, Lb, lowest);
      if (slide) items.push({name: 'Sliding lid', m: lowest(toWorld(lidD))});
      else if (cap) items.push({name: 'Cap', m: standing(toWorld(lidD))});
      else { const lh = clip(offsetPoly(I, 1.5 * t + c), Htot - t / 2, true), ls = clip(offsetPoly(I, 1.5 * t), Htot - t / 2 - c, true);
        const lbig = clip(offsetPoly(Of0, 6), zl, false), lhr = clip(lh, zl - 1, false), lsr = clip(ls, zl - 1, false);
        sect('Lid', lidD, K(poly(lidOut).subtract(poly(lhr))), K(poly(lbig).subtract(poly(lsr))), lidC0, lidC1, turned) } }
  } else {
    /* flat parts: the faces of the outline become plates, mitred, and hinged when folded */
    const chain = (p, openAt) => {
      const N = p.length, E = p.map((A, i) => { const B = p[(i + 1) % N]; return {A, len: Math.hypot(B[0] - A[0], B[1] - A[1]), ang: Math.atan2(B[1] - A[1], B[0] - A[0])} });
      let start = 0;
      if (openAt) { const y = openAt === 'top' ? Math.max(...p.map(q => q[1])) : Math.min(...p.map(q => q[1]));
        const k = p.findIndex((A, i) => { const B = p[(i + 1) % N]; return Math.abs(A[1] - y) < 1e-6 && Math.abs(B[1] - y) < 1e-6 && (openAt === 'top' ? B[0] < A[0] : B[0] > A[0]) });
        start = k >= 0 ? (k + 1) % N : 0 }
      const m = openAt ? N - 1 : N, F = []; for (let i = 0; i < m; i++) F.push({...E[(start + i) % N]});
      F.forEach((f, i) => { let d = F[(i + 1) % F.length].ang - f.ang; while (d < 0) d += 2 * Math.PI; while (d > 2 * Math.PI) d -= 2 * Math.PI; f.turn = d });
      return F };
    const tn = a => Math.tan(a / 2);
    const platePts = (len, tl, tr) => [[0, 0], [len, 0], [len - t * tn(tr), t], [t * tn(tl), t]];
    const stripPts = (F, closedC) => { const us = []; let u = 0; for (const f of F) { us.push(u); u += f.len }
      const hh = Math.min(.4, t * .3), top = [[u - (closedC ? t * tn(F[F.length - 1].turn) : 0), t]];
      for (let i = F.length - 2; i >= 0; i--) { const uc = us[i + 1], k = tn(F[i].turn); top.push([uc + t * k, t], [uc + hh * k, hh], [uc - hh * k, hh], [uc - t * k, t]) }
      top.push([closedC ? t * tn(F[F.length - 1].turn) : 0, t]);
      return {pts: [[0, 0], [u, 0], ...top], U: u, centres: F.map((f, i) => us[i] + f.len / 2)} };
    const bodyF = chain(cap ? O : clip(O, hs, true), cap ? null : 'top'), lidF = chain(cap ? Of : clip(Of, zl, false), cap ? null : 'bottom');
    const wide = Math.max(...[bodyF, lidF].map(F => mode === 'fold' ? F.reduce((s, f) => s + f.len, 0) : Math.max(...F.map(f => f.len))));
    if (!P.sections) { n = 1; while (n < 8 && !fitOf(Math.max(Lb, lidC1 - lidC0) / n + (n > 1 ? 8 : 0), wide, {...P, diag: false})) n++ }
    flatN = n;
    const cutLong = (solid, us, name, c0, len) => { // solid is in the world: x along the wand, y across, z up
      if (n === 1) { items.push({name, m: lowest(solid)}); return }
      for (let i = 0; i < n; i++) { const xi = c0 + len * i / n, xj = c0 + len * (i + 1) / n, ell = 8, tw = 8, tw2 = 12;
        const dove = (x0, g) => us.map(u => K(K(K(new CS([[[x0, u - tw / 2], [x0 + ell, u - tw2 / 2], [x0 + ell, u + tw2 / 2], [x0, u + tw / 2]]], 'Positive')).offset(g, 'Miter', 2, 8)).extrude(t + 4)).translate([0, 0, -2]));
        let s = K(solid.intersect(K(K(Manifold.cube([xj - xi, BIG, BIG], false)).translate([xi, -BIG / 2, -BIG / 2]))));
        if (i < n - 1) s = uni(s, ...dove(xj, 0).map(d => K(solid.intersect(d))));
        if (i > 0) s = sub(s, ...dove(xi, c));
        items.push({name: `${name} ${i + 1}`, m: lowest(s)}) } };
    const make = (name, F, closedC, len, c0) => {
      if (mode === 'fold') { const s = stripPts(F, closedC); cutLong(toWorld(ex(s.pts, c0, c0 + len)), s.centres.filter((_, i) => F[i].len > 24), name + ' strip', c0, len) }
      else F.forEach((f, i) => { const tl = (i > 0 || closedC) ? F[(i + F.length - 1) % F.length].turn : 0, tr = (i < F.length - 1 || closedC) ? f.turn : 0;
        cutLong(toWorld(ex(platePts(f.len, tl, tr), c0, c0 + len)), f.len > 24 ? [f.len / 2] : [], `${name} wall ${i + 1}`, c0, len) }) };
    make('Body', bodyF, cap, Lb, 0); make('Lid', lidF, cap, lidC1 - lidC0, lidC0);
    const fit2 = (F, ringOut, ringIn, closedC) => { // the wall plates, put back where they belong, must fill the wall without overlapping
      const parts = F.map((f, i) => { const tl = (i > 0 || closedC) ? F[(i + F.length - 1) % F.length].turn : 0, tr = (i < F.length - 1 || closedC) ? f.turn : 0, cs_ = Math.cos(f.ang), sn = Math.sin(f.ang);
        return K(new CS([platePts(f.len, tl, tr).map(([u, z]) => [f.A[0] + cs_ * u - sn * z, f.A[1] + sn * u + cs_ * z])], 'Positive')) });
      const area = parts.reduce((a, q) => a + q.area(), 0), un = K(CS.union(parts)), want = K(poly(ringOut).subtract(poly(ringIn)));
      return {over: area - un.area(), gap: want.subtract(un).area(), want: want.area()} };
    if (mode === 'sep') X_mitre = [fit2(bodyF, cap ? O : bodyOut, cap ? I : clip(I, hs, true), cap), fit2(lidF, cap ? Of : lidOut, cap ? cavL : clip(cavL, zl, false), cap)];
    const endP = p => K(poly(offsetPoly(p, -.1)).extrude(t));
    for (let i = 0; i < (cap ? 1 : 2); i++) items.push({name: 'Body end', m: endP(cap ? I : clip(I, hs, true))});
    for (let i = 0; i < (cap ? 1 : 2); i++) items.push({name: 'Lid end', m: endP(cap ? cavL : clip(cavL, zl, false))});
    if (topPlate) { const tl = cc1 - cc0, nt = Math.ceil(tl / (Math.max(P.bedX, P.bedY) - 8)); const sv = n; n = Math.max(1, nt); cutLong(toWorld(topPlate), [], 'Top plate', cc0, tl); n = sv } }

  const vol = {Body: 0, Lid: 0, Top: 0, Sliding: 0, Cap: 0, Box: 0}; for (const it of items) vol[Object.keys(vol).find(k => it.name.startsWith(k)) || 'Box'] += it.m.volume();
  const overlap = K(toWorld(bodyD).intersect(toWorld(lidD))).volume();
  const pk = pack(items, one ? P : {...P, diag: false});
  const cb = closed.boundingBox(), dims = `${(cb.max[0] - cb.min[0]).toFixed(0)} × ${(cb.max[1] - cb.min[1]).toFixed(0)} × ${(cb.max[2] - cb.min[2]).toFixed(0)} mm`;
  if (pk.big.length) notes.push(`Too long for the ${P.bedX} × ${P.bedY} mm bed, even on the diagonal: ${pk.big.map(b => b.name).join(', ')}. ${hinged || slide ? 'Use a lift-off or end cap lid, which can be cut into sections.' : 'Raise the number of sections.'}`);
  notes.push(`The box is ${dims} outside, with room for a wand up to ${P.wl} mm long and ${P.wd} mm thick.`);
  if (one && n > 1) notes.push(`The box is ${Lb.toFixed(0)} mm long, longer than the bed, so the body${cap ? '' : ' and the lid are'} printed in ${n} sections that slide together and are glued, with a ${tab.toFixed(0)} mm overlap.`);
  else if (one && !hinged && !slide && fitOf(Lb, bwid, P) && fitOf(Lb, bwid, P).rot > 0 && fitOf(Lb, bwid, P).rot < 90) notes.push(`The box is ${Lb.toFixed(0)} mm long, longer than the bed, so each part lies on the diagonal of its plate.`);
  if (!one && flatN > 1) notes.push(`The long plates are printed in ${flatN} lengths that lock together with dovetails and are glued.`);
  if (mode === 'fold') notes.push('Flat-packed: print the strips with the outside face down. The thin hinges (0.4 mm) fold the walls up like origami. Glue the end plates in and the lengths together. Untested.');
  if (mode === 'sep') notes.push('Separate plates: each wall is a flat plate with mitred edges. Glue them into a box. Untested.');
  if (!one && (P.bands > 0 || P.ends)) notes.push('Bands and end rings are only made in one-piece mode.');
  if (!one && topPlate) notes.push('The lid panel, ribs and label recess are a separate top plate to glue on the lid.');
  if (cap && deco === false && (P.panel || P.label || P.ribs)) notes.push('The end cap lid has no panel, ribs or label.');
  if (one && !cap && !slide && !hinged) notes.push('The body prints open side up and the lid upside down, so neither needs supports.');
  if (cap && one) notes.push('The cap prints standing on its closed end, rim up. The tube prints lying on its bottom face.');
  if (P.shape === 'hex' && one) notes.push('The hexagon box lies on one flat side. Print it with a brim.');
  notes.push(`Printed plastic is not food safe. Wall ${P.t} mm, lid play ${P.clr} mm. Untested in plastic.`);

  const plates = pk.plates.map((pl, i) => ({name: `Plate ${i + 1}`, parts: pl.names, tris: tris(pl.m), top: K(pl.m.project()).toPolygons(), m: pl.m}));
  const row = plates.length ? uni(...plates.map((pl, i) => K(pl.m.translate([i * (P.bedX + 20), 0, 0])))) : null;
  const wandsBox = [{p: [(cap ? (t + Lb) / 2 : Lb / 2), 0, t + P.rm + P.wd / 2], d: [1, 0, 0], len: P.wl, show: 'open'}];
  return {empty: false, kind: 'box', wands: wandsBox, notes, tris: tris(closed), trisOpen: tris(open), trisPlates: row ? tris(row) : new Float32Array(0), plates, vol: closed.volume(), dims,
    bb: closed.boundingBox(), L, iw, ih, Htot, lid, mode, sections: n, partVol: vol, bodyVol: bodyD.volume(), lidVol: lidD.volume(), overlap, mitre: X_mitre,
    section: {body: {out: bodyOut, hole: clip(bodyHole, slide ? 1e9 : hs, true)}, lid: slide ? null : {out: lidOut, hole: clip(lidHole, cap ? 1e9 : zl, false)}, I, c, t, Htot, wd: P.wd, iw}}
}
return {build, free};
};
