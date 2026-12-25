/* Vessel maker geometry: bottles (drawn as a profile and turned round) and containers (round, square, rect, hex), with the closures that go with them.
   Every part is built the way it prints. A closure is built head down: z = 0 is the face you see, and the plug or skirt rises from there.
   `asm.dz` turns a closure upside down (rotate 180° round X, then lift by dz) to put it where it sits on the bottle or container. */
globalThis.VESSEL_DEFAULTS = () => ({
  kind: 'bottle', layer: .2, clr: .2, bedX: 256, bedY: 256, tests: false,
  colors: [{name: 'Body', hex: '#6fa9bd', finish: 'basic'}, {name: 'Closure', hex: '#c9a46b', finish: 'matte'}],
  bottle: {preset: 'Apothecary flask', pts: [[20, 0], [27, 3], [30, 12], [30, 40], [27, 56], [18, 66], [12, 72]], smooth: true, neckLen: 14, wall: 2.4, floor: 2.4, solid: false,
    closure: 'screw', cork: {len: 14, taper: .8, rings: 2, over: 4, ht: 6, top: 'plain'},
    screw: {thread: 'custom', pitch: 3.5, depth: 1.4, len: 9, top: 'knurled', wall: 2, ht: 4, over: 4},
    snap: {depth: 9, bead: .4, pos: 4, wall: 2, ht: 4, top: 'plain'}},
  cont: {preset: 'Round 60 mm', shape: 'round', w: 60, d: 60, h: 50, wall: 2, floor: 2, corner: 8, lid: 'screw', thread: 'custom', lidT: 3, lidWall: 2, lipH: 8, plugH: 6, pitch: 4, depth: 1.5, thLen: 9, top: 'knurled'}});

/* Standard thread sizes: T is the outside of the thread, E the neck under it, both in mm. They come from published bottle and jar finish charts
   (SPI/GPI 400 and 410 series, PCO 1881, Mason jars) and are nominal: untested against real caps. */
globalThis.VESSEL_THREADS = {
  '18-415': {label: '18-415, small dropper or spray', T: 17.7, E: 15.5, pitch: 3.175}, '20-410': {label: '20-410', T: 19.7, E: 17.5, pitch: 3.175}, '24-410': {label: '24-410, pump or spray', T: 23.7, E: 21.5, pitch: 3.175},
  '28-400': {label: '28-400, common bottle cap', T: 27.4, E: 25, pitch: 4.23}, '38-400': {label: '38-400, wide bottle cap', T: 37.2, E: 34.8, pitch: 4.23}, 'PCO-1881': {label: 'PCO 1881, soda bottle', T: 27.4, E: 24.9, pitch: 2.7},
  'Mason-70': {label: 'Mason jar, regular mouth (70-450)', T: 69.85, E: 66.25, pitch: 6.35}, 'Mason-86': {label: 'Mason jar, wide mouth (86-450)', T: 85.85, E: 82.25, pitch: 6.35}};

globalThis.VesselGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm, TAU = Math.PI * 2, r4 = v => Math.round(v * 1e4) / 1e4;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const cs = (p, r = 'NonZero') => K(new CS(p, r));
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const circ = (r, n = 96) => [...Array(n)].map((_, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)]);
const grow = (c, d) => Math.abs(d) < 1e-6 ? c : K(c.offset(d, 'Round', 2, 48));
const ext = (c, z0, z1) => !c || c.isEmpty() || z1 <= z0 + 1e-6 ? null : K(K(c.extrude(z1 - z0)).translate([0, 0, z0]));
const rev = (poly, n = 96) => K(Manifold.revolve(cs(poly), n));        // polygon in (radius, height)
const uni = (...a) => { a = a.filter(m => m && !m.isEmpty()); return a.length ? K(a.length > 1 ? Manifold.union(a) : a[0]) : null };
const sub = (a, ...b) => { b = b.filter(m => m && !m.isEmpty()); return b.length ? K(a.subtract(b.length > 1 ? K(Manifold.union(b)) : b[0])) : a };
const and = (a, b) => K(a.intersect(b));
const V = m => m ? m.volume() : 0;
// a thread starts at a different angle on each part: turn the closure to where it would screw on
const turn = (pitch, z0b, z0c, dz) => ((-360 / pitch * (z0b + z0c - dz)) % 360 + 360) % 360;

/* ---------- threads ----------
   A round shape with one lobe, twisted as it is extruded, makes a helical ridge. grow = 0 makes the screw, grow = clearance makes the
   space it turns in (a little wider all round, and a little wider along the axis too). */
function thread(rc, depth, pitch, z0, len, grow_, tip) {
  const N = 72, frac = Math.min(.92, .52 + 2 * grow_ / pitch), pts = [];
  for (let i = 0; i < N; i++) { const t = i / N, u = Math.max(0, 1 - Math.abs(2 * (t - .5)) / frac), p = Math.min(1, u * 1.8), r = rc + grow_ + depth * p, a = t * TAU; pts.push([r * Math.cos(a), r * Math.sin(a)]) }
  const turns = len / pitch, c = cs(pts), m = K(K(c.extrude(len, Math.max(8, Math.ceil(turns * 48)), turns * 360)).translate([0, 0, z0]));
  if (grow_ > 0 || !tip) return m;
  // ends of a screw fade out at 45° so that they print and so that a cap finds the start
  const R = rc + depth + .3, d = depth + .3, z1 = z0 + len, lo = tip === 'both' || tip === 'low';
  return and(m, rev(lo ? [[0, z0], [rc, z0], [R, z0 + d], [R, z1 - d], [rc, z1], [0, z1]] : [[0, z0], [R, z0], [R, z1 - d], [rc, z1], [0, z1]]));
}

/* ---------- shapes for caps, lids and containers ---------- */
const hexPoly = R => [...Array(6)].map((_, i) => [R * Math.cos(i / 6 * TAU + Math.PI / 6), R * Math.sin(i / 6 * TAU + Math.PI / 6)]);
function capShape(R, style) {
  if (style === 'hex') return cs(hexPoly(R / Math.cos(Math.PI / 6)));
  const c = cs(circ(R, 120)); if (style !== 'knurled') return c;
  const n = Math.max(14, Math.round(R * 1.6)), notch = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; notch.push(cs(circ(.9, 16)).translate([(R + .25) * Math.cos(a), (R + .25) * Math.sin(a)])) }
  return K(c.subtract(K(CS.union(notch.map(K)))));
}
// a 1 mm chamfer round the edge that sits on the plate, so the first layer does not flare
const chamfer = (m, Rx, Z, c = 1) => and(m, rev([[0, 0], [Rx - c, 0], [Rx, c], [Rx, Z + 1], [0, Z + 1]], 120));
const boxShape = (shape, w, d, corner) => {
  const r = Math.max(0, Math.min(corner, Math.min(w, d) / 2 - .5));
  if (shape === 'round') return cs(circ(w / 2, 120));
  if (shape === 'hex') return r < .1 ? cs(hexPoly(w / 2 / Math.cos(Math.PI / 6))) : grow(cs(hexPoly((w / 2 - r) / Math.cos(Math.PI / 6))), r);
  const dd = shape === 'square' ? w : d;
  return r < .1 ? cs(rect(-w / 2, -dd / 2, w / 2, dd / 2)) : grow(cs(rect(-w / 2 + r, -dd / 2 + r, w / 2 - r, dd / 2 - r)), r);
};

// the space inside a container, narrowed by `gap` near the top at 45°, so that a collar or a lid step can sit on solid wall and still print without supports
function narrowing(inner0, fl, zb, gap, top) {
  if (gap < .05) return ext(inner0, fl, top);
  const N = Math.max(2, Math.ceil(gap / .3)), hh = gap / N, a = [ext(inner0, fl, zb - gap)];
  for (let k = 1; k <= N; k++) a.push(ext(grow(inner0, -k * hh), zb - gap + (k - 1) * hh - .01, zb - gap + k * hh));
  a.push(ext(grow(inner0, -gap), zb - .01, top));
  return uni(...a);
}

/* ---------- the profile of a bottle ---------- */
// radius as a smooth function of height that never overshoots
function smoothR(pts, step = 1.2) {
  const n = pts.length; if (n < 3) return pts.map(p => p.slice());
  const x = pts.map(p => p[1]), y = pts.map(p => p[0]), d = [], m = [], o = [];
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i] } }
  for (let i = 0; i < n - 1; i++) { const h = x[i + 1] - x[i], k = Math.max(1, Math.ceil(h / step));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push([(2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1], x[i] + t * h]) } }
  o.push([y[n - 1], x[n - 1]]); return o;
}

function build(P) { try { return P.kind === 'container' ? container(P) : bottle(P) } finally { free() } }

const finish = (parts, notes, extra) => {
  const out = []; let vol = 0;
  for (const p of parts) { if (!p.m || p.m.isEmpty()) continue; const t = tris(p.m), bb = p.m.boundingBox();
    const asm = p.asm ? K(K(p.m.rotate([180, 0, p.asm.rot || 0])).translate([0, 0, p.asm.dz])) : p.m;
    const sl = K(K(asm.rotate([-90, 0, 0])).slice(.0013)), pr = K(p.m.project());
    out.push({name: p.name, key: p.key, slot: p.slot, tris: t, atris: p.asm ? tris(asm) : t, vol: p.m.volume(), bb: {min: bb.min, max: bb.max}, asm: p.asm || null, test: !!p.test, section: sl.toPolygons(), plan: pr.toPolygons()});
    if (!p.test) vol += p.m.volume(); }
  return {parts: out, plates: out.length, notes, vol, ...extra};
};

/* ===================================================== bottles ===================================================== */
function bottle(P) {
  const B = P.bottle, notes = [], clr = P.clr, lh = P.layer, W = B.wall;
  const pts = B.pts.map(p => p.slice()).sort((a, b) => a[1] - b[1]); pts[0][1] = 0;
  const cl = B.solid ? 'none' : B.closure, C = B.cork, N = B.snap;
  const std = cl === 'screw' ? VESSEL_THREADS[B.screw.thread] : null;   // a neck made to a standard: its size, depth and pitch are fixed
  if (std) { pts[pts.length - 1][0] = std.E / 2; notes.push(`Neck made for a ${std.label} thread: the thread is ${std.T} mm across. Standard caps from a shop should fit; check with the thread test ring first.`) }
  const S = std ? {...B.screw, pitch: std.pitch, depth: +((std.T - std.E) / 2).toFixed(3)} : B.screw;
  const top = pts[pts.length - 1], rN = top[0], zN = top[1];
  let neckLen = B.neckLen;
  const thLen = Math.min(S.len, Math.max(3, neckLen - 2));
  if (cl === 'screw' || cl === 'plug') { if (neckLen < S.len + 3) { neckLen = S.len + 3; notes.push(`The neck is lengthened to ${neckLen.toFixed(0)} mm so the thread fits.`) } }
  if (cl === 'snap' && neckLen < N.depth + 1) { neckLen = N.depth + 1; notes.push(`The neck is lengthened to ${neckLen.toFixed(0)} mm for the cap.`) }
  if (cl === 'cork' && neckLen < C.len * .8) notes.push('The neck is short for this cork, so the plug will reach into the body.');
  const H = zN + neckLen, TH = cl === 'screw' || cl === 'plug' ? Math.min(S.len, neckLen - 2) : thLen;
  // outer profile: the drawn curve, then a straight neck, with a bead for a snap cap
  const body = B.smooth ? smoothR(pts) : pts.map(p => p.slice()), prof = body.map(p => p.slice());
  if (cl === 'snap') { const zb = H - N.pos; prof.push([rN, zb - .8], [rN + N.bead, zb], [rN, zb + .8]) }
  prof.push([rN, H]);
  const rMax = Math.max(...prof.map(p => p[0]));
  if (Math.min(...pts.map(p => p[0])) < 2) notes.push('Part of the profile is very thin, under 4 mm across.');
  const half = [[0, 0], ...prof, [0, H]];
  let outer = rev(half), cav = null, cap = 0;
  /* the screw thread on the neck, for a screw cap */
  let rc = 0;
  if (cl === 'screw') outer = uni(outer, thread(rN - .3, S.depth + .3, S.pitch, H - TH, TH, 0, 'both'));
  /* the space inside */
  let rb = rN - W;
  if (!B.solid) {
    const sil = cs([...prof.map(p => [p[0], p[1]]), ...prof.slice().reverse().map(p => [-p[0], p[1]])]);
    const ih = grow(sil, -W), ihalf = K(ih.intersect(cs(rect(0, B.floor, 1e3, H + 5))));
    if (ihalf.isEmpty()) notes.push('The walls are too thick for this shape, so there is no space inside.');
    else {
      const c = rev(ihalf.toPolygons());
      const parts = [c];
      if (cl === 'plug') { rc = rN - Math.max(1.6, W * .8) - S.depth; if (rc < 3) notes.push('The neck is too narrow for a screw plug. Make the neck wider or the thread shallower.');
        rc = Math.max(3, rc); rb = rc; parts.push(ext(cs(circ(rc + .01, 96)), H - TH - 3, H + 1), thread(rc, S.depth, S.pitch, H - TH, TH + 1, clr, null)) }
      else parts.push(ext(cs(circ(Math.max(1, rb), 96)), H - W - 3, H + 1));
      cav = uni(...parts); cap = V(cav) / 1000;
    }
  }
  if (B.solid) notes.push('Ornamental: the bottle is solid inside, so it holds nothing.');
  let bot = cav ? sub(outer, cav) : outer;
  const parts = [{name: 'Bottle', key: 'bottle', slot: 0, m: bot}];

  /* ---------- the closure ---------- */
  const A = (cp, ht, rot = 0) => ({dz: H + ht, rot});
  if (cl === 'cork') {
    const rh = rN + C.over, ht = C.ht, rp = rb - clr, L = Math.min(C.len, H - 3);
    if (rp < 2) notes.push('The bore is too narrow for a cork.');
    const plug = [[0, ht - .01], [rp, ht - .01]], zr = z => ht + z;
    for (let i = 0; i < C.rings; i++) { const z = L * (i + .7) / (C.rings + .4), r = rp - C.taper * z / L; plug.push([r, zr(z) - .7], [r + .35, zr(z)], [r, zr(z) + .7]) }
    plug.push([rp - C.taper, ht + L - 1], [rp - C.taper - 1, ht + L], [0, ht + L]);
    const head = chamfer(ext(capShape(rh, C.top), 0, ht), rh / (C.top === 'hex' ? Math.cos(Math.PI / 6) : 1), ht);
    parts.push({name: 'Cork', key: 'closure', slot: 1, m: uni(head, rev(plug)), asm: A(0, ht)});
    if (C.taper > rp * .6) notes.push('The cork tapers a lot.');
  }
  if (cl === 'screw' || cl === 'plug') {
    const ht = S.ht;
    if (cl === 'screw') {
      const capLen = TH + 1, Rc = rN + S.depth + clr + S.wall, Z = ht + capLen;
      let m = chamfer(ext(capShape(Rc, S.top), 0, Z), Rc / (S.top === 'hex' ? Math.cos(Math.PI / 6) : 1), Z);
      m = sub(m, thread(rN, S.depth, S.pitch, ht, capLen + 1, clr, null));
      parts.push({name: 'Screw cap', key: 'closure', slot: 1, m, asm: A(0, ht, turn(S.pitch, H - TH, ht, H + ht))});
      if (S.wall < 1.2) notes.push('The cap wall is thin.');
    } else {
      const Rh = rN + S.over, plugM = thread(rc, S.depth, S.pitch, ht - .4, TH + .4, 0, 'high');
      const head = chamfer(ext(capShape(Rh, S.top), 0, ht), Rh / (S.top === 'hex' ? Math.cos(Math.PI / 6) : 1), ht);
      parts.push({name: 'Screw plug', key: 'closure', slot: 1, m: uni(head, plugM), asm: A(0, ht, turn(S.pitch, H - TH, ht - .4, H + ht))});
    }
    if (TH < 4) notes.push('The thread is under 4 mm long. Lengthen the neck or the thread.');
    if (S.pitch < S.depth * 1.6) notes.push('The thread is deep for its pitch. Use a coarser pitch.');
    if (P.tests) {
      const R0 = cl === 'screw' ? rN : rN, tubeH = TH + 2;
      if (cl === 'screw') parts.push({name: 'Thread test ring', key: 'test-ring', slot: 0, test: true, m: sub(uni(rev([[rN - 2.4, 0], [rN - .3, 0], [rN - .3, tubeH], [rN - 2.4, tubeH]]), thread(rN - .3, S.depth + .3, S.pitch, 1.5, TH, 0, 'both')), ext(cs(circ(rN - 2.4)), -1, tubeH + 1))});
      else parts.push({name: 'Thread test ring', key: 'test-ring', slot: 0, test: true, m: sub(ext(cs(circ(rN)), 0, TH + 1.5), ext(cs(circ(rc)), -1, 20), thread(rc, S.depth, S.pitch, 1.5, TH, clr, null))});
    }
  }
  if (cl === 'snap') {
    const ht = N.ht, Rc = rN + N.bead + clr + N.wall, Z = ht + N.depth, zg = ht + N.pos;
    let m = chamfer(ext(capShape(Rc, N.top), 0, Z), Rc / (N.top === 'hex' ? Math.cos(Math.PI / 6) : 1), Z);
    m = sub(m, rev([[0, ht], [rN + clr, ht], [rN + clr, zg - .9], [rN + N.bead + clr + .05, zg], [rN + clr, zg + .9], [rN + clr, Z + 1], [0, Z + 1]]));
    parts.push({name: 'Snap cap', key: 'closure', slot: 1, m, asm: A(0, ht)});
    if (N.pos + 1 > N.depth) notes.push('The bead is too close to the open end of the cap.');
  }
  return finish(parts, notes.filter(Boolean), {kind: 'bottle', H, rN, rb, rMax, W0: rMax * 2, H0: H, cap, outline: prof, closure: cl, thread: cl === 'screw' || cl === 'plug' ? {pitch: S.pitch, depth: S.depth, len: TH} : null});
}

/* ===================================================== containers ===================================================== */
function container(P) {
  let c = P.cont; const clr = P.clr, notes = [], h = c.h;
  const std = c.lid === 'screw' && c.shape === 'round' ? VESSEL_THREADS[c.thread] : null;
  if (std) { const d = (std.T - std.E) / 2, w = Math.max(c.w, Math.ceil(2 * 2 * (std.E / 2 + d + clr + c.lidWall)) / 2); c = {...c, pitch: std.pitch, depth: +d.toFixed(3), w};
    notes.push(w > P.cont.w ? `Widened to ${w} mm so the lid wall fits round a ${std.label} thread.` : `Made for a ${std.label} thread (${std.T} mm across).`) }
  let lid = c.lid; const R = c.w / 2;
  if (lid === 'screw' && c.shape !== 'round') { lid = 'fit'; notes.push('A screw lid needs a round container, so this one has a fitted lid.') }
  const S = boxShape(c.shape, c.w, c.d, c.corner), inner0 = grow(S, -c.wall);
  if (inner0.isEmpty()) { notes.push('The walls are too thick for this size.'); return finish([], notes, {kind: 'container', empty: true, W0: c.w, H0: h, cap: 0, outline: []}) }
  const parts = [], bb = S.bounds(), D = bb.max[1] - bb.min[1];
  let body, cav, lidM = null, name = 'Lid', asmDz = 0, asmRot = 0;
  const fl = c.floor, lt = c.lidT;
  if (lid === 'screw') {
    const th = Math.min(c.thLen, h - fl - 8), collar = th + 2, zb = h - collar, rc = std ? std.E / 2 : R - c.lidWall - clr - c.depth, rb = Math.min(R - c.wall, rc - 1.2);
    if (rc < 4) notes.push('The container is too narrow for this thread. Make it wider or the thread shallower.');
    if (h - fl < 14) notes.push('The container is short for a screw lid.');
    body = uni(ext(S, 0, zb), ext(cs(circ(rc, 96)), zb - .01, h), thread(rc - .3, c.depth + .3, c.pitch, h - th, th, 0, 'both'));
    const gap = Math.max(0, R - c.wall - rb); if (zb - gap < fl + 2) notes.push('The container is too short for the thread. Make it taller or the thread shorter.');
    cav = narrowing(inner0, fl, zb, gap, h + 1);
    const cc = collar - .5, Z = lt + cc, Rl = R;
    let m = chamfer(ext(capShape(Rl, c.top), 0, Z), Rl / (c.top === 'hex' ? Math.cos(Math.PI / 6) : 1), Z);
    lidM = sub(m, thread(rc, c.depth, c.pitch, lt, cc + 1, clr, null)); name = 'Screw lid'; asmDz = h + lt + .2; asmRot = turn(c.pitch, h - th, lt, asmDz);
    if (gap > .05) notes.push(`The opening narrows to ${(rb * 2).toFixed(0)} mm inside the thread.`);
  } else if (lid === 'slip') {
    const lip = Math.min(c.lipH, h - fl - 6), zb = h - lip, d = c.lidWall + clr, band = grow(S, -d), gap = Math.max(0, d + 1.2 - c.wall);
    body = uni(ext(S, 0, zb), ext(band, zb - .01, h));
    cav = narrowing(inner0, fl, zb, gap, h + 1);
    const Z = lt + lip - .5, skirt = grow(S, -c.lidWall);
    let m = ext(S, 0, Z); if (c.shape === 'round') m = chamfer(m, R, Z); lidM = sub(m, ext(skirt, lt, Z + 1)); name = 'Slip-on lid'; asmDz = h + lt + .2;
    if (gap > .05) notes.push(`The opening is ${(gap * 2).toFixed(1)} mm narrower at the top to make room for the lid. A thicker wall avoids that.`);
  } else {
    body = ext(S, 0, h); cav = ext(inner0, fl, h + 1);
    if (lid === 'fit') {
      const po = grow(inner0, -clr), pi = grow(inner0, -clr - 1.6), pl = Math.min(c.plugH, h - fl - 2);
      let m = ext(S, 0, lt); if (c.shape === 'round') m = chamfer(m, R, lt);
      const ring = ext(K(po.subtract(pi)), lt - .01, lt + pl);
      lidM = uni(m, ring); name = 'Fitted lid'; asmDz = h + lt + .2;
    }
  }
  const bodyM = sub(body, cav), capVol = V(cav) / 1000;
  parts.push({name: 'Container', key: 'bottle', slot: 0, m: bodyM});
  if (lidM) parts.push({name, key: 'closure', slot: 1, m: lidM, asm: {dz: asmDz, rot: asmRot}});
  if (c.wall < 1.2) notes.push('The walls are thinner than three lines of a 0.4 mm nozzle.');
  if (lid === 'screw' && P.tests) { const th = Math.min(c.thLen, h - fl - 8), rc = std ? std.E / 2 : R - c.lidWall - clr - c.depth;
    parts.push({name: 'Thread test ring', key: 'test-ring', slot: 0, test: true, m: sub(uni(ext(cs(circ(rc - .3)), 0, th + 3), thread(rc - .3, c.depth + .3, c.pitch, 1.5, th, 0, 'both')), ext(cs(circ(Math.max(1.5, rc - 3))), -1, th + 5))}) }
  const outline = [[0, 0], [R, 0], [R, h]];
  return finish(parts, notes, {kind: 'container', H: h, W0: c.w, H0: h, D, cap: capVol, outline, closure: lid, thread: lid === 'screw' ? {pitch: c.pitch, depth: c.depth} : null});
}

// the drawn curve with its straight neck, for the profile editor (no modelling needed)
const curve = (B, neck) => { const pts = B.pts.map(p => p.slice()).sort((a, b) => a[1] - b[1]); pts[0][1] = 0; const o = B.smooth ? smoothR(pts) : pts, t = pts[pts.length - 1]; return neck === false ? o : [...o, [t[0], t[1] + B.neckLen]] };
const parse = t => { try { return CG.parseSvg(t) } finally { free() } };
return {build, parseSvg: parse, curve};
};
