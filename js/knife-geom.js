/* Knife maker geometry: handles and scabbards for knives, and quick fit-test prints.
   Axes while assembled: x runs along the knife from the butt (x = 0) to the tip, y is the height of the grip (spine up, edge down),
   z is the thickness and z = 0 is the middle plane of the blade. The handle ends at x = len; the blade starts there.
   Each part is made in these axes, then turned into the pose it prints in (everything prints without supports where it can). */
globalThis.KNIFE_DEFAULTS = () => ({
  part: 'both', style: 'comfort', print: 'model',
  grip: {len: 108, hButt: 27, hMid: 33, hFront: 29, wButt: 23, wMid: 25, wFront: 21, midAt: .5, sq: 2.8, curve: 0},
  pommel: {type: 'round', size: 10},
  rings: {front: 0, butt: 0, depth: 1, w: 1.8, gap: 4},
  fingers: {n: 0, depth: 4, pitch: 20, start: .42},
  build: 'parts', orient: 'up',
  tang: {len: 100, wBase: 24, wEnd: 12, t: 4, y: 0, end: 'round', clr: .25, svg: null, flip: false, svgW: 0},
  holes: [{x: 38, y: 0, d: 4, head: 0, hd: 2}, {x: 70, y: 0, d: 4, head: 0, hd: 2}],
  deco: {preset: 'none', mode: 'engrave', depth: .8, from: .12, to: .88, size: 12, gap: 8, lw: 1.6, both: true, svg: null, svgN: 3},
  blade: {len: 160, w: 30, t: 3.5, tip: 'drop', svg: null, flip: false, svgW: 0},
  scab: {wall: 6, top: 2.6, clr: .35, round: 1.8, mouthAt: 8, tipGap: 3, closure: 'screws', n: 6, d: 3, pegH: 3, drain: true, loop: 'tunnel', bW: 40, bT: 5, loopAt: .35},
  front: {angle: 0, curve: 0},
  fit: {layers: 4, len: 50},
  colors: [{name: 'Walnut', hex: '#7a4e2d', finish: 'matte'}, {name: 'Bone', hex: '#e8e0cc', finish: 'basic'}, {name: 'Leather', hex: '#4a3426', finish: 'matte'}, {name: 'Brass', hex: '#c9a24a', finish: 'metal'}],
  slotH: 0, slotD: 1, slotS: 2, layer: .2, bedX: 256, bedY: 256});
globalThis.KNIFE_HOLE = () => ({x: 50, y: 0, d: 4, head: 0, hd: 2});

globalThis.KnifeGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm, TAU = Math.PI * 2, H = CG.h;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = []; H.free() };
const cs = (p, r = 'NonZero') => { if (p.length && typeof p[0][0] === 'number') p = [p]; p = p.filter(q => q.length > 2); return K(new CS(p.length ? p : [[]], r)) };
const ext = (c, z0, z1) => !c || c.isEmpty() || z1 <= z0 + 1e-6 ? null : K(K(c.extrude(z1 - z0)).translate([0, 0, z0]));
const grow = (c, d) => Math.abs(d) < 1e-6 ? c : K(c.offset(d, 'Round', 2, 32));
const U = a => { a = a.filter(c => c && !c.isEmpty()); return a.length ? K(CS.union(a)) : cs([]) };
const MU = a => { a = a.filter(m => m && !m.isEmpty()); return a.length ? (a.length > 1 ? K(Manifold.union(a)) : a[0]) : null };
const minus = (a, b) => b && !b.isEmpty() ? K(a.subtract(b)) : a, and = (a, b) => K(a.intersect(b));
const circ = (x, y, r, n = 40) => [...Array(n)].map((_, i) => [x + r * Math.cos(i / n * TAU), y + r * Math.sin(i / n * TAU)]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) };
const mix3 = (u, a, b, c, m) => u < m ? a + (b - a) * sm(u / m) : b + (c - b) * sm((u - m) / (1 - m));
const cyl = (r, h, x, y, z, n = 32) => K(K(Manifold.cylinder(h, r, r, n)).translate([x, y, z]));
const pathsOf = c => c && !c.isEmpty() ? c.toPolygons() : [];
const stroke = (pts, r) => { const a = []; for (let i = 0; i + 1 < pts.length; i++) a.push(K(CS.hull([circ(pts[i][0], pts[i][1], r, 10), circ(pts[i + 1][0], pts[i + 1][1], r, 10)]))); return U(a) };

/* an SVG outline turned so its long side runs along x, centred, and scaled to the length (and width, when given) */
function fitSvg(s, len, wid, flip) {
  let c = cs(s.all), b = c.bounds(); if (b.max[1] - b.min[1] > b.max[0] - b.min[0]) { c = K(c.rotate(-90)); b = c.bounds() }
  c = K(c.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2])); b = c.bounds();
  const sx = len / Math.max(1e-6, b.max[0] - b.min[0]), sy = wid > 0 ? wid / Math.max(1e-6, b.max[1] - b.min[1]) : sx;
  c = K(c.scale([sx, sy])); return flip ? K(c.mirror([1, 0])) : c }

/* ---------- the shape of the grip ---------- */
function profile(P) {
  const g = P.grip, L = g.len, pm = P.pommel, ri = P.rings, fg = P.fingers, rings = [];
  for (let i = 0; i < ri.front; i++) rings.push(L - 5 - i * (ri.w + ri.gap));
  for (let i = 0; i < ri.butt; i++) rings.push(pm.size + 3 + i * (ri.w + ri.gap));
  const dims = x => {
    const u = Math.min(1, Math.max(0, x / L)); let a = mix3(u, g.hButt, g.hMid, g.hFront, g.midAt) / 2, b = mix3(u, g.wButt, g.wMid, g.wFront, g.midAt) / 2, yc = g.curve * Math.sin(TAU * u) / 2;
    const s = Math.max(1, pm.size);
    if (pm.type === 'flare') { const f = 1 + .22 * (1 - sm(x / (2.2 * s))); a *= f; b *= f }
    if (pm.type === 'ball') { const f = 1 + .14 * Math.exp(-(((x - s * 1.1) / (s * .55)) ** 2)); a *= f; b *= f }
    if (pm.type !== 'none' && x < s) { const f = .55 + .45 * Math.sqrt(Math.max(0, 1 - ((s - x) / s) ** 2)); a *= f; b *= f }
    for (const xc of rings) { const dx = Math.abs(x - xc); if (dx < ri.w / 2) { const d = ri.depth * (1 - dx / (ri.w / 2)); a -= d; b -= d } }
    for (let i = 0; i < fg.n; i++) { const xc = fg.start * L + i * fg.pitch, dx = Math.abs(x - xc), wd = fg.pitch * .45; if (dx < wd) { const d = fg.depth * .5 * (1 + Math.cos(Math.PI * dx / wd)); a -= d / 2; yc += d / 2 } }
    return {a: Math.max(2, a), b: Math.max(2, b), yc, n: Math.max(2, g.sq)} };
  const surf = (x, y) => { const d = dims(x), t = Math.abs(y - d.yc) / d.a; return t >= 1 ? 0 : d.b * Math.pow(1 - Math.pow(t, d.n), 1 / d.n) };
  return {dims, surf, rings, L} }
const section = (d, x, n = 44) => [...Array(n)].map((_, i) => { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); return [x, d.yc + d.a * Math.sign(c) * Math.pow(Math.abs(c), 2 / d.n), d.b * Math.sign(s) * Math.pow(Math.abs(s), 2 / d.n)] });
/* where the handle meets the blade: the front face is a line that can lean and bow, x = x0 + f(y). Handle and scabbard mouth share it. */
const frontOf = (P, hRef) => { const F = P.front, t = Math.tan(F.angle * Math.PI / 180), h = Math.max(8, hRef), f = y => { const q = Math.max(-h, Math.min(h, y)); return t * q - F.curve * (q / h) ** 2 };
  return {f, on: Math.abs(F.angle) > .01 || Math.abs(F.curve) > .01, ext: Math.abs(t) * h + Math.abs(F.curve) + 1} };
// the side of the face that keeps material: x >= x0 + f(y) (back = false: x <= x0 + f(y))
const frontCS = (fr, x0, back, far = 1e4) => { const pts = []; for (let i = 0; i <= 40; i++) { const y = -120 + 240 * i / 40; pts.push([x0 + fr.f(y), y]) } const e = back ? far : -far; return cs([...pts, [e, 120], [e, -120]]) };
function gripSolid(pf, extra = 0) {
  const xs = new Set(), LL = pf.L + extra, N = Math.max(8, Math.ceil(LL / 1.4)); for (let i = 0; i <= N; i++) xs.add(+(LL * i / N).toFixed(3));
  for (const c of pf.rings) for (const k of [-.5, -.25, 0, .25, .5]) xs.add(+(c + k * 1.8).toFixed(3));
  const X = [...xs].filter(x => x >= 0 && x <= LL).sort((a, b) => a - b), S = X.map(x => section(pf.dims(x), x)), seg = [];
  for (let i = 0; i + 1 < X.length; i++) seg.push(K(Manifold.hull([...S[i], ...S[i + 1]])));
  return MU(seg) }

/* ---------- the tang and the blade ---------- */
function tangShape(P) {
  const T = P.tang, L = P.grip.len; let c;
  if (T.svg) c = K(fitSvg(T.svg, T.len, T.svgW, T.flip).translate([L - T.len / 2, T.y]));
  else { const e = T.wEnd / 2, x0 = L - T.len;
    c = T.end === 'round' ? K(CS.hull([circ(x0 + e, T.y, e, 32), rect(L - 1, T.y - T.wBase / 2, L, T.y + T.wBase / 2)])) : cs([[x0, T.y - e], [L, T.y - T.wBase / 2], [L, T.y + T.wBase / 2], [x0, T.y + e]]) }
  return c }
function bladeShape(P) {
  const B = P.blade, bl = B.len, w = B.w; if (B.svg) return K(fitSvg(B.svg, bl, B.svgW, B.flip).translate([bl / 2, 0]));
  const N = 36, up = [], dn = [], tl = bl * (B.tip === 'spear' ? .6 : B.tip === 'clip' ? .32 : .26), x0 = bl - tl;
  for (let i = 0; i <= N; i++) { const x = i / N * bl, s = Math.min(1, Math.max(0, (x - x0) / tl)); let ys = w / 2, ye = -w / 2;
    if (B.tip === 'spear') { const h = w / 2 * (1 - Math.pow(s, 1.3)); ys = h; ye = -h }
    else if (B.tip === 'straight') ye = -w / 2 + w * (1 - Math.sqrt(1 - s * s))
    else if (B.tip === 'clip') { ys = w / 2 - (w / 2 - w * .1) * Math.pow(s, 1.1); ye = -w / 2 + (w * .6) * (1 - Math.sqrt(1 - s * s)) }
    else { ys = w / 2 - (w / 2 - w * .1) * s * s; ye = -w / 2 + (w * .6) * (1 - Math.sqrt(1 - s * s)) }
    up.push([x, ys]); dn.push([x, ye]) }
  if (B.tip === 'clip' || B.tip === 'drop') dn[N][1] = up[N][1] = w * .1 - (B.tip === 'clip' ? 0 : 0);
  const pts = [...up, ...dn.reverse()].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
  return cs(pts) }
const bladeHalf = c => { const b = c.bounds(); return (b.max[1] - b.min[1]) / 2 };
const widthAt = (c, x, w = 1.5) => { const s = and(c, cs(rect(x - w / 2, -1e4, x + w / 2, 1e4))); if (s.isEmpty()) return 0; const b = s.bounds(); return b.max[1] - b.min[1] };
const spanAt = (c, x, w = 1.5) => { const s = and(c, cs(rect(x - w / 2, -1e4, x + w / 2, 1e4))); if (s.isEmpty()) return null; const b = s.bounds(); return [b.min[1], b.max[1]] };

/* ---------- decoration, drawn flat on the side of the grip ---------- */
function decoArt(P, pf) {
  const D = P.deco, L = pf.L, x0 = L * D.from, x1 = L * D.to, hs = D.size / 2, lw = D.lw, gap = Math.max(1, D.gap), yc = x => pf.dims(x).yc, a = [];
  if (x1 - x0 < 2 || D.preset === 'none') return null;
  const wave = (ph, amp = hs) => { const p = []; for (let x = x0; x <= x1; x += 1) p.push([x, yc(x) + amp * Math.sin(TAU * (x - x0) / (gap * 2) + ph)]); return p };
  switch (D.preset) {
    case 'chevrons': for (let x = x0; x + gap <= x1 + .01; x += gap) { const y = yc(x), s = hs * .6; a.push(cs([[x, y - hs], [x + s, y], [x, y + hs], [x + lw, y + hs], [x + s + lw, y], [x + lw, y - hs]])) } break;
    case 'dots': { let i = 0; for (let x = x0 + gap / 2; x <= x1; x += gap / 2, i++) a.push(cs(circ(x, yc(x) + (i % 2 ? hs / 2 : -hs / 2), lw * .8, 14))) } break;
    case 'diagonal': for (let x = x0; x + hs * 1.2 <= x1 + .01; x += gap) { const y = yc(x); a.push(cs([[x, y - hs], [x + lw, y - hs], [x + lw + hs * 1.2, y + hs], [x + hs * 1.2, y + hs]])) } break;
    case 'ridges': for (let x = x0; x + lw <= x1 + .01; x += gap) { const y = yc(x); a.push(cs(rect(x, y - hs, x + lw, y + hs))) } break;
    case 'lines': for (const k of [-1, 0, 1]) { const p = []; for (let x = x0; x <= x1; x += 1) p.push([x, yc(x) + k * hs * .6]); a.push(stroke(p, lw / 2)) } break;
    case 'vine': a.push(stroke(wave(0), lw / 2)); break;
    case 'braid': a.push(stroke(wave(0), lw / 2), stroke(wave(Math.PI), lw / 2)); break;
    case 'leaves': { a.push(stroke(wave(0), lw / 2)); const lf = H.builtin('Leaf'); let k = 0;
      for (let x = x0 + gap / 2; x <= x1 - 1; x += gap / 2, k++) { const y = yc(x) + hs * Math.sin(TAU * (x - x0) / (gap * 2)), ang = (k % 2 ? -1 : 1) * 55 * Math.PI / 180, len = Math.max(3, D.size * .55);
        let c = K(cs(lf.all).scale([len, len])); c = K(c.translate([0, len / 2])); c = K(c.rotate(ang * 180 / Math.PI - 90 + 90)); a.push(K(c.translate([x, y]))) } } break;
    case 'svg': if (D.svg) { const n = Math.max(1, D.svgN | 0); for (let k = 0; k < n; k++) { const x = x0 + (k + .5) * (x1 - x0) / n; a.push(K(K(cs(D.svg.all).scale([D.size, D.size])).translate([x, yc(x)]))) } } break;
  }
  const u = U(a); return u.isEmpty() ? null : u }
// the art as a cutter or a raised shape, bent to follow the surface of the grip
function carve(art, pf, D) {
  const raise = D.mode === 'raise', h = raise ? D.depth + .6 : D.depth + 1.5;
  let m = K(K(art.extrude(h)).refineToLength(1.4));
  m = K(m.warp(v => { const zs = pf.surf(v[0], v[1]); v[2] = raise ? zs - .6 + v[2] : zs - D.depth + v[2] }));
  return D.both ? MU([m, K(m.mirror([0, 0, 1]))]) : m }

/* ---------- build everything ---------- */
function build(P) {
  const notes = [], parts = [], ghost = [], R = {parts, notes, ghost};
  const wantH = P.part !== 'scabbard', wantS = P.part !== 'handle', fit = P.print === 'fit';
  const pf = profile(P), L = pf.L, tang = tangShape(P), blade = bladeShape(P), T = P.tang, S = P.scab, B = P.blade, tc = T.clr;
  let handle = null, deco = null;
  R.side = {holes: P.holes.map(h => ({...h}))}; R.L = L;
  const addPart = (key, name, bodies, o = {}) => { bodies = bodies.filter(b => b.m && !b.m.isEmpty()); if (bodies.length) parts.push({key, name, bodies, print: true, at: [0, 0, 0], ex: [0, 0, 0], ...o}) };
  if (wantH) {
    const fr = frontOf(P, bladeHalf(blade)); let solid = gripSolid(pf, fr.on ? fr.ext : 0); if (fr.on) solid = and(solid, ext(frontCS(fr, L, false), -200, 200)); const tb = tang.bounds(), outline = K(solid.project());
    // the tang must stay inside the grip with wall left over
    const inner = grow(outline, -1.6), out = minus2(and(tang, cs(rect(-1e3, -1e3, L - 1.8, 1e3))), inner); if (out && out > .5) notes.push(`The tang pokes out of the grip, or leaves less than 1.6 mm of wall at the side, over ${out.toFixed(0)} mm².`);
    let thin = 1e9; for (let x = Math.max(0, tb.min[0]); x <= L; x += 4) thin = Math.min(thin, pf.dims(x).b * 2 - (T.t + 2 * tc)); if (thin < 3) notes.push(`The grip is only ${Math.max(0, thin / 2).toFixed(1)} mm thick on each side of the tang at its thinnest. Make the grip thicker or the tang thinner.`);
    if (tb.min[0] < 0) notes.push('The tang is longer than the grip.');
    const pocket = MU([ext(grow(tang, tc), -T.t / 2 - tc, T.t / 2 + tc), ext(cs(rect(L - 1, T.y - T.wBase, L + 2 + (fr.on ? fr.ext : 0), T.y + T.wBase)), -T.t / 2 - tc, T.t / 2 + tc)]);
    const mb = Math.max(...[0, L / 2, L].map(x => pf.dims(x).b)) + 4, cut = [pocket];
    for (const h of P.holes) { cut.push(cyl(h.d / 2, 2 * mb, h.x, h.y, -mb));
      if (h.head > h.d && h.hd > 0) for (const s of [1, -1]) { const zs = Math.max(h.d, pf.surf(h.x, h.y)); const c = cyl(h.head / 2, h.hd + 4, h.x, h.y, zs - h.hd); cut.push(s > 0 ? c : K(c.mirror([0, 0, 1]))) } }
    handle = minus(solid, MU(cut));
    let inlay = null; const art = decoArt(P, pf);
    if (art) { const c = carve(art, pf, P.deco);
      if (P.deco.mode === 'raise') inlay = minus(c, handle);
      else { if (P.deco.mode === 'inlay') inlay = and(handle, c); handle = minus(handle, c) } }
    R.side.deco = art ? pathsOf(art) : []; R.side.outline = pathsOf(outline); R.side.tang = pathsOf(tang);
    const top = K(K(solid.rotate([90, 0, 0])).project()); R.top = pathsOf(top);
    const sameSlot = P.slotD === P.slotH, hb = (m, pose) => ({slot: P.slotH, m, pose}), db = (m, pose) => m ? ({slot: P.slotD, m, pose}) : null;
    const asm = (s, m) => s;
    if (P.build === 'whole') {
      const pose = P.orient === 'up' ? m => K(m.rotate([0, -90, 0])) : m => m;
      addPart('handle', 'Handle', [hb(handle, pose), db(inlay, pose)].filter(Boolean), {down: P.orient === 'up' ? 'the butt end, standing up' : 'its side' });
      if (P.orient !== 'up') notes.push('Lying on its side, the tang slot is bridged over. It prints better standing on the butt end.');
    } else {
      const A = K(handle.trimByPlane([0, 0, 1], 0)), Bm = K(handle.trimByPlane([0, 0, -1], 0)), pB = m => K(m.rotate([180, 0, 0]));
      const ia = inlay ? K(inlay.trimByPlane([0, 0, 1], 0)) : null, ib = inlay ? K(inlay.trimByPlane([0, 0, -1], 0)) : null;
      addPart('scaleA', 'Handle scale, side 1', [hb(A, m => m), db(ia, m => m)].filter(Boolean), {ex: [0, 0, 1], down: 'its flat face'});
      addPart('scaleB', 'Handle scale, side 2', [hb(Bm, pB), db(ib, pB)].filter(Boolean), {ex: [0, 0, -1], down: 'its flat face'});
      notes.push('The scales print with the flat face down, so the tang recess is a bridge over the bed. Check the first layers over it.') }
    // see-through tang and blade for the 3D view
    R.side.bladeShape = pathsOf(blade);
    ghost.push({m: ext(tang, -T.t / 2, T.t / 2), at: [0, 0, 0], kind: 'tang'}, {m: ext(blade, -B.t / 2, B.t / 2), at: [L, 0, 0], kind: 'blade'})
  }
  if (wantS) {
    const sb = scabbard(P, blade, notes); R.side.scab = sb.side;
    const yoff = wantH ? -(Math.max(P.grip.hMid, P.grip.hFront) / 2 + B.w / 2 + S.wall + 26) : 0, atx = wantH ? L : 0;
    const hp = m => K(K(m.rotate([180, 0, 0])).translate([0, 0, sb.H]));
    addPart('sheathA', 'Scabbard, front half', sb.A.map(b => ({...b, pose: hp})), {at: [atx, yoff, 0], ex: [0, 0, 1], down: 'its outer face'});
    addPart('sheathB', 'Scabbard, back half', sb.B.map(b => ({...b, pose: hp, asm: m => K(m.mirror([0, 0, 1]))})), {at: [atx, yoff, 0], ex: [0, 0, -1], down: 'its outer face'});
    if (sb.loop) addPart('loop', 'Belt loop', [{slot: P.slotS, m: sb.loop, pose: m => K(m.rotate([90, 0, 0]))}], {at: [atx, yoff, 0], ex: [0, 0, -2.2], down: 'one end, standing'});
    R.side.atx = atx; R.side.yoff = yoff; ghost.push({m: ext(blade, -B.t / 2, B.t / 2), at: [atx, yoff, 0], kind: 'sheathed'});
  }
  if (fit) { parts.length = 0; ghost.length = 0; fitParts(P, pf, tang, blade, addPart, notes); }
  if (!parts.length) { R.empty = true; if (!notes.length) notes.push('Nothing to show.') }
  // pose the parts for printing, and the same bodies as they sit when assembled
  let vol = 0;
  for (const p of parts) {
    const posed = p.bodies.map(b => b.pose ? b.pose(b.m) : b.m); let lo = 1e9; for (const m of posed) lo = Math.min(lo, m.boundingBox().min[2]);
    let pm = posed.map(m => K(m.translate([0, 0, -lo]))), flat = K((pm.length > 1 ? K(Manifold.union(pm)) : pm[0]).project()), ang = 0;
    const fits = a => { const q = a ? K(flat.rotate(a)) : flat, b = q.bounds(); return b.max[0] - b.min[0] <= P.bedX && b.max[1] - b.min[1] <= P.bedY };
    if (!fits(0)) { const d = Math.atan2(P.bedY, P.bedX) * 180 / Math.PI; for (const a of [90, d, -d, 45, -45]) if (fits(a)) { ang = a; break } if (!ang) notes.push(`${p.name} is larger than the bed (${P.bedX} × ${P.bedY} mm). Split it or use a bigger printer.`); else notes.push(`${p.name} is turned ${Math.round(ang)}° on the bed to fit.`) }
    if (ang) { pm = pm.map(m => K(m.rotate([0, 0, ang]))); flat = K(flat.rotate(ang)) }
    const bb = flat.bounds(), top = Math.max(...pm.map(m => m.boundingBox().max[2])), cx = (bb.min[0] + bb.max[0]) / 2, cy = (bb.min[1] + bb.max[1]) / 2;
    p.outline = pathsOf(K(flat.translate([-cx, -cy]))); p.bb = {min: [bb.min[0], bb.min[1], 0], max: [bb.max[0], bb.max[1], top]}; p.top = top;
    p.bodies = p.bodies.map((b, i) => { const am = b.asm ? b.asm(b.m) : b.m, v = b.m.volume(); vol += v; return {slot: b.slot, vol: v, plate: tris(pm[i]), tris: tris(am)} }) }
  R.ghost = ghost.map(g => ({tris: tris(g.m), at: g.at, kind: g.kind}));
  R.vol = vol; R.plates = parts.filter(p => p.print).length; R.empty = !parts.length;
  // fit tests lie in a row, the rest sit where they belong
  let cur = 0; for (const p of parts) if (p.fit) { const b = p.bodies[0].tris, a = [1e9, 1e9], z = [-1e9, -1e9]; for (let i = 0; i < b.length; i += 3) for (let j = 0; j < 2; j++) { a[j] = Math.min(a[j], b[i + j]); z[j] = Math.max(z[j], b[i + j]) } p.at = [cur - a[0], -(a[1] + z[1]) / 2, 0]; cur += z[0] - a[0] + 10 }
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const grow3 = (t, at) => { for (let i = 0; i < t.length; i += 3) for (let j = 0; j < 3; j++) { const v = t[i + j] + at[j]; lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v) } };
  for (const p of parts) for (const b of p.bodies) grow3(b.tris, p.at); for (const g of R.ghost) if (g.kind === 'blade') grow3(g.tris, g.at);
  R.bb = {min: lo, max: hi};
  return R }
const minus2 = (a, b) => { const d = K(a.subtract(b)); return d.isEmpty() ? 0 : d.area() };

/* ---------- the scabbard ---------- */
function scabbard(P, blade, notes) {
  const S = P.scab, B = P.blade, clr = S.clr, w = S.wall, m0 = S.mouthAt, pd = B.t / 2 + clr, Ht = pd + S.top, r = Math.max(0, Math.min(S.round, S.top, Ht * .6)), bb = blade.bounds();
  const sp = spanAt(blade, m0 + .5) || [bb.min[1], bb.max[1]], fr = frontOf(P, bladeHalf(blade)), lead = cs(rect(m0 - 12 - fr.ext, sp[0], m0 + 1 + fr.ext, sp[1]));
  const clip = fr.on ? frontCS(fr, m0, true) : cs(rect(m0, -1e4, 1e4, 1e4)), bl = grow(blade, clr);
  const pocket = U([bl, grow(lead, clr), K(bl.translate([S.tipGap, 0]))]), body2 = and(pocket, clip), outer = and(grow(body2, w), clip);
  const slab = (o, z0, z1) => ext(o, z0, z1);
  const steps = [slab(outer, 0, Ht - r)]; for (let j = 0; j < 6 && r > 0; j++) { const za = Ht - r + j * r / 6, zb = Ht - r + (j + 1) * r / 6, zm = j * r / 6 + r / 12, ins = r - Math.sqrt(Math.max(0, r * r - zm * zm)); steps.push(slab(grow(outer, -ins), za - .02, zb)) }
  const shell = MU(steps), cavity = ext(pocket, -1, pd);
  // where the closing screws or pins go: along the middle of the rim, away from the mouth
  const ring = pathsOf(grow(body2, w / 2)).sort((a, b) => b.length - a.length)[0] || [], pts = [], hole = [];
  if (S.closure !== 'glue' && ring.length) { const dense = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], c = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / .5)); for (let j = 0; j < n; j++) dense.push([a[0] + (c[0] - a[0]) * j / n, a[1] + (c[1] - a[1]) * j / n]) }
    const ok = dense.filter(p => p[0] > m0 + fr.f(p[1]) + 3); for (let k = 0; k < S.n && ok.length; k++) pts.push(ok[Math.min(ok.length - 1, Math.floor((k + .5) * ok.length / S.n))]) }
  const mk = side => { const cutters = [cavity]; let add = [];
    for (const [x, y] of pts) {
      if (S.closure === 'screws') { if (side === 'A') { cutters.push(cyl((S.d + .3) / 2, Ht + 2, x, y, -1), K(K(Manifold.cylinder(1.6, (S.d + .3) / 2, S.d * .95, 24)).translate([x, y, Ht - 1.6 + .01]))) } else cutters.push(cyl(S.d * .4, Ht - .8 + 1, x, y, -1)) }
      else if (side === 'A') add.push(cyl(S.d / 2, S.pegH + 1, x, y, -S.pegH)); else cutters.push(cyl(S.d / 2 + clr, S.pegH + .6, x, y, -1)) }
    if (side === 'B' && S.drain && B.len) { const tip = pathsOf(blade).flat().reduce((a, p) => p[0] > a[0] ? p : a, [-1e9, 0]); cutters.push(cyl(1.4, Ht + 2, tip[0] + S.tipGap - 1.5, tip[1], -1)) }
    return MU([minus(shell, MU(cutters)), ...add]) };
  const A = mk('A'), Bm = mk('B'); let loop = null;
  if (S.loop === 'tunnel') {
    const lw = 3.2, ew = S.bW / 2 + lw, xl = Math.min(Math.max(m0 + ew + 2, m0 + S.loopAt * (B.len - m0)), B.len - ew), ob = outer.bounds(), ys = spanAt(outer, xl) || [ob.min[1], ob.max[1]], y0 = ys[0] + r + 1, y1 = ys[1] - r - 1;
    if (xl + ew > ob.max[0] + .1 || xl - ew < m0 - .1) notes.push('The belt loop is wider than the scabbard is long. Use a narrower belt or a longer blade.');
    if (y1 - y0 < 8) notes.push('The scabbard is too narrow for the belt loop to sit flat on its back.');
    else { const ez = S.bT + 2 * lw, bx = K(Manifold.cube([2 * ew, y1 - y0, ez], false)).translate([xl - ew, y0, -Ht - ez + .01]), tun = K(Manifold.cube([S.bW, y1 - y0 + 2, S.bT], false)).translate([xl - S.bW / 2, y0 - 1, -Ht - lw - S.bT]);
      loop = minus(K(bx), K(tun)); notes.push('The belt loop is glued to the back of the scabbard. It is not printed with it.') } }
  const side = {outer: pathsOf(outer), pocket: pathsOf(pocket), holes: pts.map(p => ({x: p[0], y: p[1], d: S.d})), mouth: m0};
  return {A: [{slot: P.slotS, m: A}], B: [{slot: P.slotS, m: Bm}], H: Ht, loop, side} }

/* ---------- quick fit tests: a few layers of the real size, to hold the real thing against ---------- */
function fitParts(P, pf, tang, blade, add, notes) {
  const F = P.fit, ft = Math.max(1, F.layers) * P.layer, T = P.tang, tc = T.clr, m = 6, L = pf.L, B = P.blade, S = P.scab, slot = P.slotS;
  const plate = (c, key, name) => add(key, name, [{slot: P.slotH, m: ext(c, 0, ft), pose: x => x}], {down: 'the bed', fit: true});
  plate(minus(K(grow(tang, m).hull()), grow(tang, tc)), 'fit-tang', 'Fit test: tang outline');
  // the tang slot at the base, the middle and the end
  const xs = [L - 2, L - T.len / 2, L - T.len + 3], ws = xs.map(x => widthAt(tang, x, 3)), rows = [], th = T.t + 2 * tc, W = Math.max(...ws) + 2 * tc + 2 * m; let y = m;
  for (const w of ws) { rows.push(cs(rect(W / 2 - (w + 2 * tc) / 2, y, W / 2 + (w + 2 * tc) / 2, y + th))); y += th + m }
  plate(minus(cs(rect(0, 0, W, y)), U(rows)), 'fit-slot', 'Fit test: tang slots');
  // the tip of the blade, open at the cut end
  const mt = 9, tipC = and(blade, cs(rect(B.len - F.len, -1e4, 1e4, 1e4))), tb = tipC.bounds(), hole = U([grow(tipC, S.clr), cs(rect(tb.min[0] - mt - 1, tb.min[1] - S.clr, tb.min[0] + 1, tb.max[1] + S.clr))]);
  plate(minus(and(K(grow(tipC, mt).hull()), cs(rect(tb.min[0] - mt, -1e4, 1e4, 1e4))), hole), 'fit-tip', 'Fit test: blade tip');
  // the blade section, a slot as wide and as thick as the blade
  const bw = widthAt(blade, Math.min(B.len, S.mouthAt + 10), 3), sw = bw + 2 * S.clr, sh = B.t + 2 * S.clr;
  plate(minus(cs(rect(0, 0, sw + 2 * m, sh + 2 * m)), cs(rect(m, m, m + sw, m + sh))), 'fit-blade', 'Fit test: blade slot');
  // a slice of the grip at its widest, with the tang slot in it, to hold in the hand
  const xm = P.grip.midAt * L, d = pf.dims(xm), tw = widthAt(tang, Math.min(xm, L - 1), 3) || T.wBase, ring = cs(section(d, 0).map(p => [p[1], p[2]])), tsl = cs(rect(-tw / 2 - tc, -T.t / 2 - tc, tw / 2 + tc, T.t / 2 + tc)).translate([T.y, 0]);
  plate(minus(ring, K(tsl)), 'fit-grip', 'Fit test: grip slice');
  notes.push(`Tang slots are ${ws.map(v => (v + 2 * tc).toFixed(1)).join(', ')} mm wide and ${th.toFixed(1)} mm thick, the blade slot ${sw.toFixed(1)} × ${sh.toFixed(1)} mm, and the grip slice ${(d.a * 2).toFixed(0)} × ${(d.b * 2).toFixed(0)} mm.`);
  notes.push(`Fit tests are ${Math.max(1, F.layers)} layers (${ft.toFixed(1)} mm) thick. Push the real tang or blade into the holes, and hold the grip slice in your hand.`);
}

const parse = t => { try { return CG.parseSvg(t) } finally { free() } };
const run = P => { try { const o = build(P); o.pool = pool.length; return o } finally { free() } };
return {build: run, parseSvg: parse, builtin: H.builtin, dims: P => profile(P).dims};
};
