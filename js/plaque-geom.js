/* Plaque maker geometry: an insert that snaps into a frame.
   Both parts are modelled with the back at z = 0 and the front facing +z. */
globalThis.PlaqueGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm, TAU = Math.PI * 2, H = CG.h;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = []; H.free() };
const cs = (p, r = 'NonZero') => K(new CS(p.filter(q => q.length > 2), r));
const ell = (a, b, n = 144) => [...Array(n)].map((_, i) => [a * Math.cos(i / n * TAU), b * Math.sin(i / n * TAU)]);
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 };
const ext = (c, z0, z1) => !c || c.isEmpty() || z1 <= z0 ? null : K(K(c.extrude(z1 - z0)).translate([0, 0, z0]));
const grow = (c, d) => Math.abs(d) < 1e-6 ? c : K(c.offset(d, 'Round', 2, 48));
const U = a => { a = a.filter(c => c && !c.isEmpty()); return a.length ? K(CS.union(a)) : cs([]) };
const minus = (a, b) => b && !b.isEmpty() ? K(a.subtract(b)) : a, and = (a, b) => K(a.intersect(b));

/* ---------- outlines ---------- */
const OUT = {round: {shape: 'circle'}, square: {shape: 'rect'}, diamond: {shape: 'poly', sides: 4}, hex: {shape: 'poly', sides: 6},
  oct: {shape: 'poly', sides: 8, turn: 22.5}, shield: {shape: 'own'}, own: {shape: 'own'}};
const outline = (kind, w, h, soft, own) => { const o = OUT[kind] || OUT.round;
  return H.outline({w, h, sides: o.sides || 8, wave: 0, turn: o.turn || 0, soft: kind === 'round' ? 0 : soft, shape: o.shape, own: kind === 'shield' ? null : own}) };
const reach = (kind, w, h) => kind === 'round' ? Math.max(w, h) / 2 : Math.hypot(w, h) / 2;

// narrow wedges from the centre, used for keys, bridges and light channels
const rays = (n, w, a0, R) => { const o = []; for (let i = 0; i < n; i++) { const a = (a0 + i * 360 / n) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  o.push([[0, -w / 2], [R, -w / 2], [R, w / 2], [0, w / 2]].map(([x, y]) => [x * c - y * s, x * s + y * c])) } return cs(o) };

/* ---------- football: a truncated icosahedron seen from straight above ---------- */
let ball = null;
function ballFaces() {
  if (ball) return ball;
  const F = (1 + Math.sqrt(5)) / 2, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nz = v => { const l = Math.hypot(...v); return v.map(x => x / l) };
  const cyc = v => [v, [v[1], v[2], v[0]], [v[2], v[0], v[1]]];
  const sg = v => { const o = []; for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) o.push([v[0] * a, v[1] * b, v[2] * c]); return o };
  const uniq = a => { const m = new Map(); a.forEach(v => m.set(v.map(x => (x + 0).toFixed(6)).join(), v)); return [...m.values()] };
  const V = uniq([[0, 1, 3 * F], [1, 2 + F, 2 * F], [F, 2, 2 * F + 1]].flatMap(b => cyc(b).flatMap(sg))).map(nz);
  const pc = uniq(cyc([0, 1, F]).flatMap(sg)), hc = uniq([...sg([1, 1, 1]), ...cyc([0, F, 1 / F]).flatMap(sg)]), faces = [];
  for (const [C, n] of [[pc, 5], [hc, 6]]) for (let c of C) {
    c = nz(c); const id = V.map((v, i) => [dot(v, c), i]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
    const v0 = V[id[0]], k = dot(v0, c), r = nz(v0.map((x, j) => x - k * c[j])), r2 = [c[1] * r[2] - c[2] * r[1], c[2] * r[0] - c[0] * r[2], c[0] * r[1] - c[1] * r[0]];
    id.sort((a, b) => Math.atan2(dot(V[a], r2), dot(V[a], r)) - Math.atan2(dot(V[b], r2), dot(V[b], r)));
    faces.push({c, n, id})
  }
  return ball = {V, faces, nz}
}
function football(q, Rb) {
  const {V, faces, nz} = ballFaces(), t = faces.find(f => f.n === (q.centre === 'hex' ? 6 : 5)).c;
  // turn the chosen panel to the top, then spin the ball
  const ax = [t[1], -t[0], 0], s = Math.hypot(ax[0], ax[1]), co = t[2], k = s > 1e-9 ? [ax[0] / s, ax[1] / s, 0] : [1, 0, 0];
  const a = (q.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const turn = v => { const kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2], x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
    const r = s > 1e-9 ? v.map((c, j) => c * co + x[j] * s + k[j] * kv * (1 - co)) : co > 0 ? v : [v[0], -v[1], -v[2]];
    return [r[0] * ca - r[1] * sa, r[0] * sa + r[1] * ca, r[2]] };
  const pent = [], hex = [];
  for (const f of faces) {
    const p = f.id.map(i => turn(V[i])); if (Math.max(...p.map(v => v[2])) <= 0) continue;
    const d = [];
    for (let j = 0; j < p.length; j++) { const A = p[j], B = p[(j + 1) % p.length];
      for (let m = 0; m < 10; m++) { const v = nz(A.map((x, i) => x * (1 - m / 10) + B[i] * m / 10));
        if (v[2] < 0) { const l = Math.hypot(v[0], v[1]); d.push([v[0] / l * Rb, v[1] / l * Rb]) } else d.push([v[0] * Rb, v[1] * Rb]) } }
    if (area(d) < 0) d.reverse();
    const c = grow(cs([d]), -q.groove / 2); if (!c.isEmpty()) (f.n === 5 ? pent : hex).push(c)
  }
  const P5 = U(pent), P6 = U(hex);
  return {pent: P5, hex: P6, groove: K(cs([ell(Rb, Rb, 240)]).subtract(K(P5.add(P6))))}
}

/* ---------- one layer as a flat shape ---------- */
function itemCS(q, R, clip, Rb) {
  let c;
  if (q.kind === 'pattern') c = H.pattern(q, R);
  else if (q.kind === 'football') { const f = football(q, q.ballR || Rb); c = f[q.part] || f.groove }
  else {
    if (q.kind === 'text') c = H.textCS(q);
    else { const s = q.svg || H.builtin(q.shape), pl = q.svg && q.only >= 0 && s.layers[q.only] ? s.layers[q.only].polys : s.all; c = K(cs(pl).scale([q.size, q.size])) }
    if (q.flip) c = K(c.mirror([1, 0])); if (q.rot) c = K(c.rotate(q.rot)); if (q.grow) c = grow(c, q.grow);
    const n = q.rep | 0; if (n > 1) { const a = []; for (let i = 0; i < n; i++) a.push(K(K(c.translate([0, q.repR])).rotate(-i * 360 / n))); c = K(CS.union(a)) }
    if (q.x || q.y) c = K(c.translate([q.x, q.y]))
  }
  return and(c, clip)
}

/* ---------- a part: bodies per colour, painted in order ---------- */
function Part() {
  const B = new Map(), cuts = [];
  return {B, cuts,
    paint(m, slot) { if (!m || m.isEmpty()) return; for (const [s, b] of B) B.set(s, K(b.subtract(m))); B.set(slot, B.has(slot) ? K(B.get(slot).add(m)) : m) },
    cut(m, keep) { if (!m || m.isEmpty()) return; for (const [s, b] of B) B.set(s, K(b.subtract(m))); if (keep) cuts.push(m) },
    redo() { cuts.forEach(m => this.cut(m)) }}
}
const pathsOf = c => c && !c.isEmpty() ? c.toPolygons() : [];

function build(P) { try { return run(P) } finally { free() } }
function run(P) {
  const notes = [], lh = P.layer, sn = (v, min = lh) => Math.max(min, Math.round(v / lh) * lh), r4 = v => Math.round(v * 1e4) / 1e4;
  const T = r4(sn(P.t)), bk = P.backT > 0 ? r4(Math.min(sn(P.backT), T - 2 * lh)) : 0, clr = P.clr, type = P.frame;
  const I = outline(P.shape, P.w, P.h, P.soft, P.own), Ri = reach(P.shape, P.w, P.h);
  const lip = type === 'ring' ? Math.max(.4, P.lipW) : 0, win = lip ? grow(I, -lip) : I; // what shows of the insert from the front
  const glow = new Set();
  /* key positions: on the halo bridges when there are some */
  const halo = type !== 'none' && P.halo > 0, nK = halo ? P.haloN : P.skN, a0 = 90;
  const lightSlotOf = q => (glow.add(q.slot), q.slot);

  /* ===== insert ===== */
  const ins = Part(), Ivis = [], inner = grow(I, -.01), lights = [];
  ins.paint(ext(I, 0, T), P.slot); if (bk) ins.paint(ext(I, 0, bk), P.slotB);
  Ivis.push({slot: P.slot, polys: pathsOf(I), mode: 'base'});
  let raised = false;
  for (const q of P.ins) {
    if (q.hide) continue;
    let c = itemCS(q, Ri + 2, inner, Ri * 1.08); if (c.isEmpty()) continue;
    const d = r4(sn(q.d)), h = r4(sn(q.h));
    switch (q.mode) {
      case 'light': { const lt = P.lightT > 0 && P.lightT < T ? r4(sn(P.lightT)) : T; ins.paint(ext(c, T - lt, T), lightSlotOf(q)); if (lt < T) ins.cut(ext(c, -1, T - lt), true); lights.push(c); break }
      case 'flush': ins.paint(ext(c, T - Math.min(d, T), T), q.slot); break;
      case 'raise': c = and(c, win); ins.paint(ext(c, T, T + h), q.slot); raised = raised || !c.isEmpty(); break;
      case 'engrave': ins.cut(ext(c, T - Math.min(d, T - lh), T + 5), true); break;
      case 'hole': ins.cut(ext(c, -1, T + 5), true); break;
    }
    Ivis.push({slot: q.slot, polys: pathsOf(c), mode: q.mode, id: q.id, kind: q.kind})
  }
  const L = U(lights);
  // a black wall around the light, so it cannot spread sideways into lighter colours
  if (P.edgeW > 0 && !L.isEmpty()) {
    const E = and(minus(grow(L, P.edgeW), L), inner), z1 = P.edgeFront ? T : Math.max(bk, T - 2 * lh);
    ins.paint(ext(E, 0, z1), P.slotB); if (P.edgeFront) Ivis.push({slot: P.slotB, polys: pathsOf(E), mode: 'edge'})
  }
  // light channels on the back, from the edge inwards
  let Ch = null;
  if (P.chan !== 'none') {
    const d = r4(Math.min(sn(P.chanD), T - lh)), band = minus(I, grow(I, -P.chanIn));
    Ch = and(rays(P.chanN, P.chanW, a0 + 180 / P.chanN, Ri * 2 + 10), band);
    if (P.chan === 'open') ins.cut(ext(Ch, -1, d), true); else { ins.paint(ext(Ch, 0, d), P.glow); glow.add(P.glow) }
    if (!lights.length && P.chan === 'light') notes.push('The light channels end inside the insert. Add a light layer for them to lead into.')
  }
  // snap groove round the edge of the insert
  let zc = T / 2;
  const keyOK = type !== 'none' && P.sk !== 'none' && T >= 4 * lh;
  if (keyOK) {
    zc = r4(Math.round(T / 2 / lh) * lh);
    const mk = P.sk === 'nubs' || halo ? rays(nK, halo ? P.haloB : P.skW, a0, Ri * 2 + 10) : null;
    let g = minus(I, grow(I, -(P.skP + .05))); if (mk) g = and(g, grow(mk, .3));
    ins.cut(ext(g, zc - P.skH / 2 - clr, zc + P.skH / 2 + clr), true)
  } else if (type !== 'none' && P.sk !== 'none') notes.push('The insert is too thin for snap keys. Make it at least 4 layers thick.');
  ins.redo();

  /* ===== frame ===== */
  let frm = null, Fvis = [], F = null, Rf = Ri, zI0 = 0, ft = T, Go = null, Hc = null;
  if (type !== 'none') {
    F = outline(P.fShape, P.fw, P.fh, P.fSoft, P.fOwn); Rf = reach(P.fShape, P.fw, P.fh);
    const zP = type === 'tray' ? r4(sn(P.plateT)) : 0, behind = P.behind > 0 ? r4(sn(P.behind)) : 0;
    zI0 = r4(zP + behind); const zI1 = r4(zI0 + T); ft = r4(zI1 + (type === 'ring' ? sn(P.lipT) : P.rec > 0 ? sn(P.rec) : 0));
    Go = grow(I, clr);
    if (!K(Go.subtract(grow(F, -1.5))).isEmpty()) notes.push('The frame is too small for the insert. Make it larger or the insert smaller.');
    frm = Part(); frm.paint(ext(F, 0, ft), P.fSlot);
    // halo: a gap round the insert, bridged so the frame holds together
    let tabs = null;
    if (halo) { const ring = minus(grow(I, clr + P.halo), Go), br = rays(P.haloN, P.haloB, a0, Rf * 2 + 10); Hc = minus(ring, br); tabs = and(ring, br) }
    const face = minus(minus(F, type === 'ring' ? win : Go), Hc), fin = grow(face, -.01), Rb = P.ballR > 0 ? P.ballR : Rf * 1.08;
    Fvis.push({slot: P.fSlot, polys: pathsOf(face), mode: 'base'});
    let fRaised = false;
    for (const q of P.frm) {
      if (q.hide) continue;
      const c = itemCS(q, Rf + 2, fin, Rb); if (c.isEmpty()) continue;
      const d = r4(sn(q.d)), h = r4(sn(q.h));
      switch (q.mode) {
        case 'light': frm.paint(ext(c, 0, ft), lightSlotOf(q)); break;
        case 'flush': frm.paint(ext(c, ft - Math.min(d, ft), ft), q.slot); break;
        case 'raise': frm.paint(ext(c, ft, ft + h), q.slot); fRaised = true; break;
        case 'engrave': frm.cut(ext(c, ft - Math.min(d, ft - lh), ft + 5), true); break;
        case 'hole': frm.cut(ext(c, -1, ft + 5), true); break;
      }
      Fvis.push({slot: q.slot, polys: pathsOf(c), mode: q.mode, id: q.id, kind: q.kind})
    }
    // the pocket for the insert
    if (type === 'ring') { frm.cut(ext(Go, -1, zI1), true); frm.cut(ext(win, zI1 - .01, ft + 1), true) }
    else if (type === 'open') frm.cut(ext(Go, -1, ft + 1), true);
    else { frm.cut(ext(Go, zI0, ft + 1), true); if (behind) frm.cut(ext(grow(I, -Math.max(1.5, P.lipW)), zP - .01, zI0 + .01), true);
      // windows in the back plate
      let w = P.win === 'big' ? grow(I, -Math.max(1, P.winM)) : P.win === 'logo' ? and(grow(L, 1), grow(I, -.8)) : null;
      if (w && Ch && P.fChan) w = U([w, and(Ch, grow(I, -.8))]);
      if (w && !w.isEmpty()) frm.cut(ext(w, -1, zP + .01), true);
      else if (P.win === 'logo') notes.push('There are no light layers in the insert, so the back plate has no windows.') }
    if (Hc) { frm.cut(ext(Hc, -1, ft + 1), true); Fvis.push({slot: -1, polys: pathsOf(Hc), mode: 'halo'}) }
    // channels through the frame, lined up with the ones in the insert
    if (Ch && P.fChan) { const fc = and(rays(P.chanN, P.chanW, a0 + 180 / P.chanN, Rf * 2 + 10), minus(grow(F, 1), grow(I, clr - .5)));
      frm.cut(ext(fc, type === 'tray' ? zI0 : -1, zI0 + Math.min(sn(P.chanD), T - lh)), true) }
    frm.redo();
    // snap ridge on the wall of the pocket
    if (keyOK) { let r = minus(Go, grow(I, clr - P.skP)); if (tabs) r = and(r, grow(tabs, .2)); else if (P.sk === 'nubs') r = and(r, rays(nK, P.skW, a0, Rf * 2 + 10));
      frm.paint(ext(r, zI0 + zc - P.skH / 2, zI0 + zc + P.skH / 2), P.fSlot);
      if (P.skP <= clr) notes.push('The snap keys stick out less than the clearance, so they will not hold. Make the bite larger.') }
    if (type === 'ring' && fRaised) notes.push('Raised layers on the frame mean it prints with the back down, so the lip hangs over the pocket. Use supports under the lip, or make the layers flush.');
    if (type === 'tray' && P.win === 'none' && !halo) notes.push('The back plate is closed, so no light reaches the insert from behind.');
    frm.fRaised = fRaised
  }

  /* ===== collect ===== */
  const parts = [], sec = [], wantDown = {ins: raised ? 'back' : P.insDown, frm: !frm ? 'back' : type === 'tray' || frm.fRaised ? 'back' : 'front'};
  if (raised && P.insDown === 'front') notes.push('The insert has raised layers, so it prints with its back on the plate.');
  const each = (part, name, key, z0, top, vis) => {
    const bodies = [];
    for (const [slot, m] of part.B) { if (m.isEmpty()) continue; const t = tris(m); if (!t.length) continue;
      bodies.push({slot, tris: t, vol: m.volume()});
      const s = K(K(K(m.translate([0, 0, z0])).rotate([90, 0, 0])).slice(P.cutY || 0)).toPolygons().map(p => p.map(([x, y]) => [x, -y]));
      if (s.length) sec.push({slot, polys: s, part: key}) }
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (const o of bodies) for (let i = 0; i < o.tris.length; i += 3) for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], o.tris[i + j]); b[j] = Math.max(b[j], o.tris[i + j]) }
    parts.push({name, key, bodies, z0, down: wantDown[key], top: b[2], bb: {min: a, max: b}, vis})
  };
  each(ins, 'Insert', 'ins', zI0, T, Ivis);
  if (frm) each(frm, 'Frame', 'frm', 0, ft, Fvis);

  // one part per plate, laid out on the bed
  const place = [];
  parts.forEach((p, i) => { const w = p.bb.max[0] - p.bb.min[0], h = p.bb.max[1] - p.bb.min[1];
    if (w > P.bedX - 2 || h > P.bedY - 2) notes.push(`The ${p.name.toLowerCase()} is ${Math.ceil(w)} × ${Math.ceil(h)} mm, larger than the bed.`);
    place.push({u: i, plate: i, x: 0, y: 0}) });
  const W = frm ? P.fw : P.w, Ht = frm ? P.fh : P.h;
  const thin = [...P.ins, ...P.frm].find(q => !q.hide && ((q.kind === 'pattern' && (q.line < .42 || (q.gap - q.line < .42 && q.pat !== 'dots'))) || (q.kind === 'football' && q.groove < .42)));
  if (thin) notes.push(`${thin.name}: lines or gaps under 0.42 mm may vanish with a 0.4 mm nozzle.`);
  if (glow.size && bk === 0 && P.edgeW <= 0) notes.push('Without a black backing or black edge, light will also shine through the lighter colours.');
  return {parts, place, plates: parts.length, notes, sec, W, H: Ht, T, ft, zI0, glow: [...glow], halo: !!Hc,
    vol: parts.reduce((s, p) => s + p.bodies.reduce((a, b) => a + b.vol, 0), 0)}
}
const parse = t => { try { return CG.parseSvg(t) } finally { free() } };
return {build, parseSvg: parse, builtin: H.builtin};
};
