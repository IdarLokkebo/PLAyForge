/* Art maker geometry: flat stencil-style art that is hung on a wall, wrapped round a corner, hung from holes or stood up.
   The back of the art is at z = 0 and the front faces +z. Anything behind the art (rails, stand mounts) has z < 0.
   Everything is one flat plate that prints without supports, plus a stand leg and pin for the standing kind. */
/* the design and one layer of it, with the values a new design starts from */
globalThis.ART_ITEM = {name: 'Shape', kind: 'shape', shape: 'Sun', size: 90, x: 0, y: 0, rot: 0, flip: false, grow: 0, rep: 1, repR: 40, mode: 'solid', h: 1, slot: 0, hide: false, float: false,
  svg: null, only: -1, text: 'HELLO', font: 'Cinzel', arc: 'none', arcR: 50, space: 0};
globalThis.ART_DEFAULTS = () => ({
  mode: 'wall', style: 'cutout', t: 3, layer: .2, scale: 1, plate: 'fit', margin: 8, pw: 150, ph: 150, soft: 6, slot: 0, supSlot: 0,
  colors: [{name: 'White', hex: '#f1f0ea', finish: 'basic'}, {name: 'Black', hex: '#24262e', finish: 'matte'}, {name: 'Red', hex: '#b5282f', finish: 'basic'}, {name: 'Gold', hex: '#d9b45a', finish: 'metal'}],
  art: [{...ART_ITEM, id: 'a1'}],
  connect: 'auto', bw: 2, bridgeT: 0, bridgesPer: 1, bridgeMax: 30,
  edges: [],
  hang: {n: 2, span: 60, holeD: 5, wall: 4, where: 'above', keyhole: false, offx: 0, lift: 0},
  fold: {kind: 'none', axis: 'x', pos: 0, span: 60, a: 90, dir: 'back', n: 3, R: 6, hinge: .4},
  stand: {type: 'leg', foot: 40, strip: true, pivot: .6, offx: 0, legW: 12, legT: 5, psi: 30, lean: 12, pinD: 3, clr: .2},
  env: {on: '#6b4a2f', fore: '#ffffff', back: '#b7c3cf', mood: 'balanced', n: 3},
  bedX: 256, bedY: 256});
globalThis.ART_EDGE = () => ({side: 'bottom', place: 'inside', len: 0, off: 0, w: 10, d: 6, prof: 'chamfer', screws: 2, sd: 4});

globalThis.ArtGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm, TAU = Math.PI * 2, H = CG.h;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = []; H.free() };
// polygons in, or one polygon: a list of [x, y]
const cs = (p, r = 'NonZero') => { if (p.length && typeof p[0][0] === 'number') p = [p]; p = p.filter(q => q.length > 2); return K(new CS(p.length ? p : [[]], r)) };
const ext = (c, z0, z1) => !c || c.isEmpty() || z1 <= z0 + 1e-6 ? null : K(K(c.extrude(z1 - z0)).translate([0, 0, z0]));
const grow = (c, d) => Math.abs(d) < 1e-6 ? c : K(c.offset(d, 'Round', 2, 32));
const U = a => { a = a.filter(c => c && !c.isEmpty()); return a.length ? K(CS.union(a)) : cs([]) };
const MU = a => { a = a.filter(m => m && !m.isEmpty()); return a.length ? (a.length > 1 ? K(Manifold.union(a)) : a[0]) : null };
const minus = (a, b) => b && !b.isEmpty() ? K(a.subtract(b)) : a, and = (a, b) => K(a.intersect(b));
const circ = (x, y, r, n = 48) => [...Array(n)].map((_, i) => [x + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU)]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const pathsOf = c => c && !c.isEmpty() ? c.toPolygons() : [];
const OUT = {round: {shape: 'circle'}, square: {shape: 'rect'}, diamond: {shape: 'poly', sides: 4}, hex: {shape: 'poly', sides: 6}, oct: {shape: 'poly', sides: 8, turn: 22.5}};

/* one layer of the art as a flat shape */
function layerCS(q, scale) {
  let c;
  if (q.kind === 'text') c = H.textCS(q);
  else { const s = q.kind === 'svg' && q.svg ? q.svg : H.builtin(q.shape), pl = q.svg && q.only >= 0 && s.layers[q.only] ? s.layers[q.only].polys : s.all; c = K(cs(pl).scale([q.size, q.size])) }
  if (q.flip) c = K(c.mirror([1, 0])); if (q.rot) c = K(c.rotate(q.rot)); if (q.grow) c = grow(c, q.grow);
  const n = q.rep | 0; if (n > 1) { const a = []; for (let i = 0; i < n; i++) a.push(K(K(c.translate([0, q.repR])).rotate(-i * 360 / n))); c = K(CS.union(a)) }
  if (q.x || q.y) c = K(c.translate([q.x, q.y]));
  return scale !== 1 ? K(c.scale([scale, scale])) : c;
}

/* ---------- loose pieces: find them, join them to the rest ---------- */
// points along the edges of a shape, never more than `cap` of them
function samples(c, step, cap) {
  const pts = []; for (const p of pathsOf(c)) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < n; j++) pts.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]) }
  if (pts.length <= cap) return pts; const k = pts.length / cap; return Array.from({length: cap}, (_, i) => pts[Math.floor(i * k)]);
}
const closest = (A, B, ok) => { let best = null; for (const a of A) for (const b of B) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if ((!best || d < best.d) && (!ok || ok(a, b))) best = {d, a, b} } return best };
// a strip of the given width from a to b, reaching a little into both sides so that it fuses
function strip(a, b, w, reach) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, p = [a[0] - dx * reach, a[1] - dy * reach], q = [b[0] + dx * reach, b[1] + dy * reach], nx = -dy * w / 2, ny = dx * w / 2;
  return [[p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], [q[0] - nx, q[1] - ny], [p[0] - nx, p[1] - ny]];
}

/* ---------- folds: where the grooves go ---------- */
function foldPlan(P, B, zone) {
  const f = P.fold, lines = [];
  if (P.mode === 'standing') {
    if (P.stand.type === 'L') lines.push({axis: 'y', pos: B.min[1] - 1 - zone / 2});
    else if (P.stand.type === 'U') { lines.push({axis: 'x', pos: B.min[0] - 1 - zone / 2, sign: -1}, {axis: 'x', pos: B.max[0] + 1 + zone / 2, sign: 1}) }
  } else if (f.kind !== 'none') {
    const c = f.axis === 'x' ? (B.min[0] + B.max[0]) / 2 : (B.min[1] + B.max[1]) / 2;
    if (f.kind === 'one') lines.push({axis: f.axis, pos: c + f.pos});
    else lines.push({axis: f.axis, pos: c + f.pos - f.span / 2}, {axis: f.axis, pos: c + f.pos + f.span / 2});
  }
  return lines;
}
// the grooves needed for a bend of `a` degrees in `n` steps in a plate T thick that keeps `hinge` of it
function grooveShape(f, T, lh) {
  const d = Math.max(0, T - f.hinge), a1 = f.a / f.n, w0 = 2 * d * Math.tan(Math.min(80, a1 / 2) * Math.PI / 180) + .2, zone = f.R * f.a * Math.PI / 180, sp = Math.max(w0 + .8, f.n > 1 ? zone / f.n : 0);
  return {d, a1, w0, sp, width: w0 + sp * (f.n - 1)};
}

function build(P) { try { return run(P) } finally { free() } }
function run(P) {
  const notes = [], lh = P.layer, sn = (v, min = lh) => Math.max(min, Math.round(v / lh) * lh), r4 = v => Math.round(v * 1e4) / 1e4;
  const T = r4(sn(P.t)), sup = P.supSlot, mode = P.mode, S0 = P.scale, hingeT = r4(sn(P.fold.hinge));
  const gs = grooveShape({...P.fold, hinge: hingeT}, T, lh);

  /* ===== the art itself, one shape per colour ===== */
  const R = new Map(), raise = [], keep = [], cuts = [];
  const paint = (c, slot) => { if (!c || c.isEmpty()) return; for (const [s, r] of R) R.set(s, minus(r, c)); R.set(slot, R.has(slot) ? K(R.get(slot).add(c)) : c) };
  const layers = P.art.filter(q => !q.hide), shapes = [];
  for (const q of layers) { const c = layerCS(q, S0); if (c.isEmpty()) continue; shapes.push([q, c]); if (q.float) keep.push(c) }
  if (P.style === 'stencil') {
    const cut = U(shapes.filter(([q]) => q.mode !== 'raise').map(s => s[1]));
    let plate;
    if (P.plate === 'fit') { const b = U(shapes.map(s => s[1])); plate = b.isEmpty() ? cs(rect(-40, -40, 40, 40)) : (() => { const bb = b.bounds(), m = P.margin, r = Math.min(P.soft, m + Math.min(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1]) / 2);
      return grow(cs(rect(bb.min[0] + r - m, bb.min[1] + r - m, bb.max[0] - r + m, bb.max[1] - r + m)), r) })() }
    else { const o = OUT[P.plate] || OUT.round; plate = H.outline({w: P.pw, h: P.ph, sides: o.sides || 8, wave: 0, turn: o.turn || 0, soft: P.plate === 'round' ? 0 : P.soft, shape: o.shape, own: null}) }
    R.set(P.slot, minus(plate, cut));
    if (new Set(shapes.map(s => s[0].slot)).size > 1) notes.push('A stencil is printed in one colour. The colours of the layers are not used here.');
  } else for (const [q, c] of shapes) { if (q.mode === 'solid') paint(c, q.slot); else if (q.mode === 'hole') { for (const [s, r] of R) R.set(s, minus(r, c)); cuts.push(c) } }
  for (const [q, c] of shapes) if (q.mode === 'raise') raise.push({c, slot: q.slot, h: r4(sn(q.h))});
  const art = U([...R.values()]);
  if (art.isEmpty()) return {parts: [], notes: ['There is no art yet. Add a shape, a text or an SVG file.'], empty: true, W: 100, H: 100, T, vol: 0, plates: 0, shapes: {}};
  const B = art.bounds(), W0 = B.max[0] - B.min[0], H0 = B.max[1] - B.min[1], cx = (B.min[0] + B.max[0]) / 2, cy = (B.min[1] + B.max[1]) / 2;

  /* ===== things added to the art: rails along edges, rings round hanging holes, strips that become feet ===== */
  const extra = [], flange = [], screws = [], rails = [], holes = [];
  let folded = false;
  const zoneW = gs.width;
  const lines = P.fold.n > 0 ? foldPlan(P, B, zoneW) : [];
  if (mode === 'standing' && (P.stand.type === 'L' || P.stand.type === 'U') && P.stand.strip) {
    const sl = P.stand.foot + zoneW + 2;
    if (P.stand.type === 'L') extra.push(cs(rect(B.min[0], B.min[1] - sl, B.max[0], B.min[1] + .6)));
    else { extra.push(cs(rect(B.min[0] - sl, B.min[1], B.min[0] + .6, B.max[1])), cs(rect(B.max[0] - .6, B.min[1], B.max[0] + sl, B.max[1]))) }
  }
  P.edges.forEach((e, i) => {
    const ov = .8, w = e.w, horiz = e.side === 'bottom' || e.side === 'top', span = horiz ? W0 : H0, len = e.len > 0 ? e.len : span, mid = (horiz ? cx : cy) + e.off;
    const across = e.side === 'bottom' ? [B.min[1] - (e.place === 'outside' ? w : 0), B.min[1] + (e.place === 'outside' ? ov : w)] : e.side === 'top' ? [B.max[1] - (e.place === 'outside' ? ov : w), B.max[1] + (e.place === 'outside' ? w : 0)]
      : e.side === 'left' ? [B.min[0] - (e.place === 'outside' ? w : 0), B.min[0] + (e.place === 'outside' ? ov : w)] : [B.max[0] - (e.place === 'outside' ? ov : w), B.max[0] + (e.place === 'outside' ? w : 0)];
    const along = [mid - len / 2, mid + len / 2], r = horiz ? rect(along[0], across[0], along[1], across[1]) : rect(across[0], along[0], across[1], along[1]);
    extra.push(cs(r)); rails.push({polys: [r], side: e.side});
    const d = r4(sn(e.d, 0)); if (d > 0) {
      const N = e.prof === 'square' ? 1 : Math.max(3, Math.min(10, Math.round(d / (lh * 2)))), sl = [];
      for (let k = 0; k < N; k++) { const t = (k + .5) / N, ins = e.prof === 'chamfer' ? w * .4 * t : e.prof === 'round' ? w / 2 * (1 - Math.sqrt(Math.max(0, 1 - t * t))) : 0, a0 = across[0] + ins, a1 = across[1] - ins;
        const p = horiz ? rect(along[0], a0, along[1], a1) : rect(a0, along[0], a1, along[1]); sl.push(ext(cs(p), -d * (k + 1) / N - (k === N - 1 ? 0 : 0), -d * k / N + .001)) }
      flange.push({m: MU(sl), poly: r});
    }
    if (e.screws > 0) { const n = e.screws, sd = e.sd, ac = (across[0] + across[1]) / 2; if (w < sd + 3) notes.push(`Anchor ${i + 1}: the rail is too narrow for ${sd} mm screw holes.`);
      for (let k = 0; k < n; k++) { const t = along[0] + len * (k + .5) / n; screws.push({x: horiz ? t : ac, y: horiz ? ac : t, r: sd / 2}) } }
  });
  if (mode === 'hanging' && P.hang.n > 0) {
    const h = P.hang, r = h.holeD / 2, rt = r + h.wall, n = h.n, y0 = h.where === 'above' ? B.max[1] + rt * .3 + h.lift : B.max[1] - rt - 1 + h.lift;
    for (let i = 0; i < n; i++) { const x = cx + h.offx + (n === 1 ? 0 : (i / (n - 1) - .5) * h.span);
      extra.push(cs(circ(x, y0, rt, 40))); if (h.keyhole) extra.push(cs(rect(x - r * .45 - h.wall * .6, y0 - r * 2.4 - h.wall * .6, x + r * .45 + h.wall * .6, y0)));
      holes.push({x, y: y0, r, key: h.keyhole}) }
  }
  const sup0 = U(extra), ex = minus(sup0, art);
  if (!ex.isEmpty()) R.set(sup, R.has(sup) ? K(R.get(sup).add(ex)) : ex);
  let S = U([art, sup0]);

  /* ===== loose pieces ===== */
  const bridges = [], floating = [], allowed = [];
  const comps = S.decompose().map(K);
  let joined = 0;
  if (comps.length > 1) {
    const info = comps.map(c => ({c, a: c.area()})).sort((x, y) => y.a - x.a), keepU = keep.length ? U(keep) : null;
    // the main piece is the one fixed to a rail if there is one, else the largest
    let main = info[0]; if (rails.length || (mode === 'standing' && lines.length)) { const rr = U(extra); const hit = info.find(o => !and(o.c, rr).isEmpty()); if (hit) main = hit }
    const rest = info.filter(o => o !== main).filter(o => { if (keepU && and(o.c, keepU).area() > o.a * .5) { allowed.push(o.c); return false } return true });
    const joinable = []; let M = main.c, Ms = samples(M, 1, 1600);
    if (P.connect === 'auto') {
      const todo = rest.map(o => ({...o, s: samples(o.c, 1, 260)}));
      for (const o of todo) o.best = closest(o.s, Ms);
      while (todo.length) {
        todo.sort((x, y) => x.best.d - y.best.d); const o = todo[0];
        if (o.best.d > P.bridgeMax) break;
        todo.shift();
        // one or more strips from this piece to what is already joined
        const picks = [o.best]; const cenA = o.s.reduce((s, p) => [s[0] + p[0] / o.s.length, s[1] + p[1] / o.s.length], [0, 0]);
        for (let k = 1; k < P.bridgesPer; k++) { const ang = p => Math.atan2(p[1] - cenA[1], p[0] - cenA[0]), far = picks.map(p => ang(p.a)); const b2 = closest(o.s, Ms, (a, b) => far.every(f => Math.abs(Math.atan2(Math.sin(ang(a) - f), Math.cos(ang(a) - f))) > 1.3) && Math.hypot(a[0] - b[0], a[1] - b[1]) < Math.max(o.best.d * 2.5, o.best.d + 6)); if (b2) picks.push(b2) }
        const bs = picks.map(p => strip(p.a, p.b, P.bw, Math.min(P.bw * .6, 1.2)));
        const bc = U(bs.map(p => cs(p))), lost = minus(bc, S);
        const slot = Array.from(R.entries()).map(([s, r]) => [s, and(o.c, r).area()]).sort((x, y) => y[1] - x[1])[0][0];
        bridges.push({polys: pathsOf(lost), slot, len: o.best.d, own: minus(bc, U([...R].filter(([s]) => s !== slot).map(([, r]) => r)))});
        S = K(S.add(bc)); M = K(M.add(o.c)); joined++; const add = samples(K(o.c.add(bc)), 1, 400);
        Ms = Ms.concat(add).slice(-3000);
        for (const t of todo) { const b = closest(t.s, add); if (b && b.d < t.best.d) t.best = b }
      }
      for (const o of todo) { floating.push(o.c); }
    } else rest.forEach(o => floating.push(o.c));
    if (floating.length) notes.push(`${floating.length} piece${floating.length === 1 ? ' is' : 's are'} still loose${P.connect === 'auto' ? ', too far from the rest to join' : ''}. They would fall off the wall as separate bits.`);
  }
  const bridgeT = P.bridgeT > 0 ? r4(Math.min(T, sn(P.bridgeT))) : T;
  const full = S;

  /* ===== solid bodies ===== */
  const body = new Map(), add = (slot, m) => { if (!m || m.isEmpty()) return; for (const [s, b] of body) if (s !== slot) body.set(s, K(b.subtract(m))); body.set(slot, body.has(slot) ? K(body.get(slot).add(m)) : m) };
  for (const [slot, r] of R) if (!r.isEmpty()) add(slot, ext(r, 0, T));
  // bridges reach into the art they join, so they fuse with it. They never cut into another colour.
  for (const b of bridges) if (b.own) add(b.slot, ext(b.own, 0, bridgeT));
  for (const q of raise) { const c = and(q.c, full); if (!c.isEmpty()) add(q.slot, ext(c, T, T + q.h)) }
  const behind = [];
  for (const f of flange) if (f.m) { behind.push(f.m); add(sup, f.m) }
  // stand mount: two ears behind the art with a hole across them
  let leg = null, stand = null;
  if (mode === 'standing' && P.stand.type === 'leg') {
    const s = P.stand, W = s.legW, D = Math.max(W + 1.5, s.pinD + 6), pr = s.pinD / 2, clr = s.clr, slotW = r4(s.legT + 2 * clr), ew = Math.max(3, s.pinD + 1);
    const yP = B.min[1] + s.pivot * H0, xc = cx + s.offx, ears = [[xc - slotW / 2 - ew, xc - slotW / 2], [xc + slotW / 2, xc + slotW / 2 + ew]];
    const foot = and(full, grow(cs(rect(xc - slotW / 2 - ew, yP - D / 2, xc + slotW / 2 + ew, yP + D / 2)), -.01)), cover = foot.area() / (D * (slotW + 2 * ew));
    if (cover < .75) notes.push(`The stand mount sits over a gap in the art (${Math.round(cover * 100)} % solid). Move it with "Mount: left – right" or "Mount height".`);
    const fz = ext(foot, -D - 1, 1), ms = fz ? ears.map(([a, b]) => K(K(Manifold.cube([b - a, D, D])).translate([a, yP - D / 2, -D]).intersect(fz))) : [];
    const bar = MU(ms); if (bar) { const pin = K(K(Manifold.cylinder(slotW + 2 * ew + 4, pr + clr, pr + clr, 32)).rotate([0, 90, 0])).translate([xc - slotW / 2 - ew - 2, yP, -D / 2]); behind.push(bar); add(sup, K(bar.subtract(pin))); stand = {x: xc, y: yP, z: -D / 2, D, slotW, ew, W, T: s.legT, pr} }
    // the leg, drawn in the plane of the art's side: u backwards from the art, v upwards, pivot at 0,0
    if (stand) {
      const psi = s.psi * Math.PI / 180, phi = s.lean * Math.PI / 180, hp = yP - B.min[1], e = [Math.sin(psi), -Math.cos(psi)], up = [-Math.sin(phi), Math.cos(phi)];
      const Bk = [-D / 2, -hp], den = e[0] * up[0] + e[1] * up[1], len = (Bk[0] * up[0] + Bk[1] * up[1]) / den;
      if (!(len > W * .8) || psi - phi < .05) notes.push('The leg would be too short. Increase the stand angle or the mount height.');
      else {
        const L = len, bar2 = strip([0, 0], [e[0] * (L + W * 2), e[1] * (L + W * 2)], W, 0), top = circ(0, 0, W / 2, 48), g = [Math.cos(phi), Math.sin(phi)], n = up;
        // keep what is on the art's side of the floor line through the bottom back edge
        const floor = [[Bk[0] - g[0] * 500, Bk[1] - g[1] * 500], [Bk[0] + g[0] * 500, Bk[1] + g[1] * 500], [Bk[0] + g[0] * 500 + n[0] * 500, Bk[1] + g[1] * 500 + n[1] * 500], [Bk[0] - g[0] * 500 + n[0] * 500, Bk[1] - g[1] * 500 + n[1] * 500]];
        let prof = and(U([cs(bar2), cs(top)]), cs(floor)); prof = minus(prof, cs(circ(0, 0, pr + clr, 32)));
        leg = {prof: pathsOf(prof), L, psi: s.psi, phi: s.lean, W, T: s.legT, m: ext(prof, -s.legT / 2, s.legT / 2)};
        // does it tip over?
        const x = q => ((q[0] - Bk[0]) * g[0] + (q[1] - Bk[1]) * g[1]), foot2 = [e[0] * L, e[1] * L], com = [-D / 2 - T / 2, -hp + H0 * .45], front = [-D / 2 - T, -hp];
        const lo = Math.min(x(Bk), x(front)), hi = x(foot2), xc2 = x(com);
        stand.foot = hi; stand.hold = xc2 > lo + 2 && xc2 < hi - 2; if (!stand.hold) notes.push('The art would tip over. Make the leg angle larger or the lean smaller.');
        stand.pin = K(Manifold.cylinder(slotW + 2 * ew + 3, pr - .05, pr - .05, 32));
      }
    }
  }
  // holes: through everything
  const sub = [];
  for (const c of cuts) sub.push(ext(c, -50, T + 50));
  for (const h of holes) { sub.push(ext(cs(circ(h.x, h.y, h.r, 40)), -50, T + 50)); if (h.key) sub.push(ext(cs(rect(h.x - h.r * .45, h.y - h.r * 2.4, h.x + h.r * .45, h.y)), -50, T + 50)) }
  for (const s of screws) sub.push(ext(cs(circ(s.x, s.y, s.r, 32)), -50, T + 50));
  /* ===== grooves ===== */
  const gl = [], fo = [];
  if (lines.length && gs.d >= 3 * lh - 1e-6 && P.fold.n > 0) {
    const dirBack = mode === 'standing' ? true : P.fold.dir === 'back', wide = Math.max(W0, H0) + 400;
    for (const ln of lines) {
      const cen = []; for (let i = 0; i < P.fold.n; i++) cen.push(ln.pos + (i - (P.fold.n - 1) / 2) * gs.sp);
      fo.push({axis: ln.axis, pos: ln.pos, centres: cen, w0: gs.w0, a1: gs.a1, sign: ln.sign || 1});
      const N = Math.max(3, Math.min(14, Math.round(gs.d / lh)));
      for (const c of cen) for (let k = 0; k < N; k++) {
        const t0 = gs.d * k / N, t1 = gs.d * (k + 1) / N, w = gs.w0 * (1 - (k + .5) / N) + .05, z0 = dirBack ? t0 - .001 : T - t1, z1 = dirBack ? t1 : T - t0 + .001;
        const p = ln.axis === 'x' ? rect(c - w / 2, B.min[1] - wide, c + w / 2, B.max[1] + wide) : rect(B.min[0] - wide, c - w / 2, B.max[0] + wide, c + w / 2);
        gl.push(ext(cs(p), dirBack ? (k ? t0 - .001 : -1) : T - t1, dirBack ? t1 : (k ? T - t0 + .001 : T + 1)))
      }
    }
    folded = true;
    if (gs.a1 > 62) notes.push(`Each groove bends ${Math.round(gs.a1)}°. Use more grooves for a smoother and stronger bend.`);
    if (hingeT < 2 * lh - 1e-6) notes.push('The hinge is thinner than two layers. It will not print or will snap.');
    if (P.fold.n > 1 && gs.sp < gs.w0 + 1) notes.push('The grooves are close together. A larger bend radius gives them more room.');
    if (P.mode === 'standing' && !P.stand.strip) notes.push('Without the foot strip, the fold only works where the art reaches the fold line.');
  } else if (lines.length) notes.push(`The plate is too thin for grooves. Make it at least ${r4(hingeT + 3 * lh)} mm thick.`);
  const cutM = MU([...sub.filter(Boolean), ...gl.filter(Boolean)]);
  if (cutM) for (const [s, b] of body) body.set(s, K(b.subtract(cutM)));

  /* ===== check the whole thing hangs together, in 3D ===== */
  const bodies = [];
  let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (const [slot, m] of body) { if (m.isEmpty()) continue; const t = tris(m); if (!t.length) continue; bodies.push({slot, tris: t, vol: m.volume()});
    for (let i = 0; i < t.length; i += 3) for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], t[i + j]); b[j] = Math.max(b[j], t[i + j]) } }
  const needBack = raise.length > 0 || (folded && !(mode === 'standing' || P.fold.dir === 'back')), hasBehind = behind.length > 0;
  const down = hasBehind ? 'front' : needBack ? 'back' : 'front';
  if (hasBehind && needBack) notes.push('Raised layers or front grooves and parts behind the art cannot both face the plate. It prints front down, so the raised parts need supports.');
  const parts = [{name: 'Art', key: 'art', bodies, down, top: b[2], bb: {min: a, max: b}}];
  if (leg && leg.m) { const t = tris(leg.m); parts.push({name: 'Stand leg', key: 'leg', bodies: [{slot: sup, tris: t, vol: leg.m.volume()}], down: 'back', top: leg.T / 2, bb: {min: [-1, -1, -leg.T / 2], max: [1, 1, leg.T / 2]}, zmin: -leg.T / 2}) }
  if (stand && stand.pin) { const t = tris(stand.pin); parts.push({name: 'Stand pin', key: 'pin', bodies: [{slot: sup, tris: t, vol: stand.pin.volume()}], down: 'back', top: stand.pin.boundingBox().max[2], bb: {min: [-1, -1, 0], max: [1, 1, 1]}, zmin: 0}) }
  for (const p of parts.slice(1)) { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const o of p.bodies) for (let i = 0; i < o.tris.length; i += 3) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], o.tris[i + j]); hi[j] = Math.max(hi[j], o.tris[i + j]) } p.bb = {min: lo, max: hi}; p.top = hi[2] }
  const place = [];
  for (const [i, p] of parts.entries()) { const w = p.bb.max[0] - p.bb.min[0], h = p.bb.max[1] - p.bb.min[1]; place.push({u: i, plate: i});
    if (w > P.bedX - 2 || h > P.bedY - 2) notes.push(`The ${p.name.toLowerCase()} is ${Math.ceil(w)} × ${Math.ceil(h)} mm, larger than the bed.`) }
  const frontSlots = new Map(); for (const [s, r] of R) frontSlots.set(s, pathsOf(r));
  const shapesOut = {layers: shapes.map(([q, c]) => ({id: q.id, polys: pathsOf(c)})), art: pathsOf(art), full: pathsOf(full), slots: [...frontSlots].map(([slot, polys]) => ({slot, polys})), bridges: bridges.map(x => ({polys: x.polys, slot: x.slot, len: x.len})), floating: floating.map(pathsOf), allowed: allowed.map(pathsOf),
    rails: rails.map(r => r.polys), holes: [...holes, ...screws.map(s => ({x: s.x, y: s.y, r: s.r, screw: true}))], raise: raise.map(q => ({slot: q.slot, polys: pathsOf(and(q.c, full))})),
    mount: stand ? {x: stand.x, y: stand.y, w: stand.slotW + 2 * stand.ew, h: stand.D} : null, bb: B};
  return {parts, place, plates: parts.length, notes, T, W: Math.max(W0 + 20, 40), H: Math.max(H0 + 20, 40), W0, H0, shapes: shapesOut, folds: fo, groove: gs, hinge: hingeT, stand, leg: leg ? {L: leg.L, psi: leg.psi, W: leg.W, T: leg.T, prof: leg.prof, m: undefined} : null,
    loose: floating.length, joined, comps: comps.length, zmin: a[2], vol: parts.reduce((s, p) => s + p.bodies.reduce((q, o) => q + o.vol, 0), 0)};
}
const parse = t => { try { return CG.parseSvg(t) } finally { free() } };
return {build, parseSvg: parse, builtin: H.builtin};
};
