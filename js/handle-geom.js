/* Handle maker geometry: grips for kettles, pans, pots and other equipment.
   The handle is modelled in use: it starts at the origin and runs along +x, the width is y and the thickness is z.
   Two kinds: a bar grip (pan, pot, kettle side handle) and a loop (kettle bail, basket handle). A swept grip (rings joined into one closed mesh) with an optional mounting tab, an axial screw bore or a hanging hole.
   The part sent to the printer is the same body turned flat or onto its side, with its lowest point at z = 0. */
globalThis.HANDLE_DEFAULTS = () => ({
  shape: 'bar', sw: 64, sh: 46, bar: 13, backBar: 20, cornerR: 16, panR: 0, flare: 0, flareL: 40, window: 0, winW: 12, winAt: 60, hangL: 0, headD: 8, chDepth: 18, pocketL: 16, pocket: 'top', span: 170, rise: 80, archM: 2.6, style: 'modern', len: 140, w: 26, t: 22, neck: 25, neckT: 70, taper: 10, tipR: 12,
  curve: 'arc', bend: 0, lift: 12, swell: 0, grooves: 0, grooveD: 25,
  mount: 'tab', tabW: 34, tabL: 40, tabT: 5, holes: 2, holeD: 4.2, gap: 22, csink: true, nut: false, clr: .2,
  boreD: 5, boreDepth: 25, hangD: 0,
  knob: 'dome', kd: 44, kh: 28, ridges: 0, ridgeD: 2, kmount: 'blind', kdepth: 14, kHead: 8, kHeadD: 4,
  material: 'petg', orient: 'flat', layer: .2,
  colors: [{name: 'Grey', hex: '#8b929b', finish: 'matte'}],
  bedX: 256, bedY: 256});

// name, allowed bending stress across the layers (MPa, a cautious value for printed parts), and the temperature to stay well under
globalThis.HANDLE_MATERIALS = {pla: ['PLA', 25, 50], petg: ['PETG', 22, 70], asa: ['ASA or ABS', 20, 90], pa: ['Nylon or PA-CF', 40, 120]};

globalThis.HandleGeom = (THREE, wasm, tris) => {
const {Manifold, CrossSection: CS, Mesh} = wasm, TAU = Math.PI * 2, RAD = Math.PI / 180;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) };
const bump = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
const spow = (x, e) => Math.sign(x) * Math.abs(x) ** e;
const M = 48; // points round each ring

/* the size of the grip at distance s from its start: half width, half thickness above and below the middle, and how square the section is */
function sizes(P, s) {
  const a0 = P.w / 2, b0 = P.t / 2, len = P.len, nk = Math.min(P.neck, len - 15), v = Math.min(1, Math.max(0, (s - nk) / (len - nk))), tp = P.taper / 100;
  let a, bt, bb, n;
  if (P.style === 'modern') { n = 4; a = 1 - tp * v; bt = bb = 1 - .3 * tp * v }
  else if (P.style === 'simple') { n = 2.2; a = bt = bb = 1 - .6 * tp * v }
  else if (P.style === 'comfort') { n = 2.5; a = bt = bb = 1 - .6 * tp * v }
  else { // art nouveau: a slim stem, a soft belly, a narrow waist and a leaf-like end
    n = 2; a = .62 + .5 * bump(v, .34, .2) + .75 * bump(v, .92, .13); bt = bb = .85 + .25 * bump(v, .34, .2) + .2 * bump(v, .92, .13); a *= 1 - .3 * tp * v }
  const sw = P.swell / 100 * Math.sin(Math.PI * v) ** 1.3; a *= 1 + sw; bt *= 1 + .7 * sw; bb *= 1 + .7 * sw;
  if (P.grooves > 0) { let g = 0; for (let k = 0; k < P.grooves; k++) g = Math.max(g, bump(v, .15 + .7 * (k + .5) / P.grooves, .28 / P.grooves)); bb *= Math.max(.35, 1 - P.grooveD / 100 * g) }
  const nf = nk < 1 ? 1 : s <= nk ? P.neckT / 100 : P.neckT / 100 + (1 - P.neckT / 100) * sm((s - nk) / Math.max(8, .25 * (len - nk)));
  if (P.flare > 0 && s < P.flareL) { const f = 1 + P.flare / 100 * (1 - sm(s / P.flareL)); a *= f }
  let e = 1; if (P.tipR > 0 && s > len - P.tipR) { const w = (s - (len - P.tipR)) / P.tipR; e = Math.max(.05, Math.sqrt(Math.max(0, 1 - w * w))) }
  return {a: a0 * a * nf * e, bt: b0 * bt * nf * e, bb: b0 * bb * nf * e, n}
}
const headings = (P, s) => { const nk = Math.min(P.neck, P.len - 15), t = Math.max(0, (s - nk) / (P.len - nk)), sh = P.curve === 's' ? Math.sin(TAU * t) : t; return [P.bend * sh * RAD, P.lift * sh * RAD] };
const ring = sz => [...Array(M)].map((_, j) => { const t = TAU * j / M, c = Math.cos(t), s = Math.sin(t), e = 2 / sz.n; return [sz.a * spow(c, e), (s >= 0 ? sz.bt : sz.bb) * spow(s, e)] });

// second moment of a section about its own middle, for bending up and down (y) and sideways (x)
function section(p) {
  let A = 0, cx = 0, cy = 0, ix = 0, iy = 0;
  for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], c = x0 * y1 - x1 * y0;
    A += c / 2; cx += (x0 + x1) * c / 6; cy += (y0 + y1) * c / 6; ix += c * (y0 * y0 + y0 * y1 + y1 * y1) / 12; iy += c * (x0 * x0 + x0 * x1 + x1 * x1) / 12 }
  cx /= A; cy /= A; ix -= A * cy * cy; iy -= A * cx * cx;
  const ymax = Math.max(...p.map(q => Math.abs(q[1] - cy))), xmax = Math.max(...p.map(q => Math.abs(q[0] - cx)));
  return {A, Zy: ix / ymax, Zx: iy / xmax} }

const cylAt = (d, h, at, axis = [0, 0, 1]) => { // a cylinder centred on `at`, pointing along `axis`
const c = K(Manifold.cylinder(h, d / 2, d / 2, 40, true)), z = new THREE.Vector3(...axis).normalize(), x = Math.abs(z.x) < .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), y = new THREE.Vector3().crossVectors(z, x).normalize();
  x.crossVectors(y, z); const mat = new THREE.Matrix4().makeBasis(x, y, z).setPosition(...at); return K(c.transform(mat.elements)) };
const frameM = (T, S, U, pos) => new THREE.Matrix4().makeBasis(new THREE.Vector3(...T), new THREE.Vector3(...S), new THREE.Vector3(...U)).setPosition(...pos).elements;
// a slot with round ends, long axis along `T`, cut through along `U`; `S` is the third direction
const obround = (L, W, H, pos, T, S, U) => { const d = Math.max(0, (L - W) / 2), mk = x => K(K(Manifold.cylinder(H, W / 2, W / 2, 36, true)).translate([x, 0, 0])), g = d > .01 ? K(Manifold.hull([mk(-d), mk(d)])) : mk(0);
  return K(g.transform(new THREE.Matrix4().makeBasis(new THREE.Vector3(...T), new THREE.Vector3(...S), new THREE.Vector3(...U)).setPosition(...pos).elements)) };
/* views of the design, turned for the printer */
function finish(P, body, notes, est, rings, mat) {
  const top = K(body.project()), side = K(K(body.rotate([-90, 0, 0])).project());
  let pm = body; pm = P.orient === 'side' ? K(pm.rotate([90, 0, 0])) : pm;
  const b = pm.boundingBox(); pm = K(pm.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2, -b.min[2]]));
  const pb = pm.boundingBox(), W = pb.max[0] - pb.min[0], D = pb.max[1] - pb.min[1];
  if (W > P.bedX - 2 || D > P.bedY - 2) notes.push(`The handle is ${Math.ceil(W)} × ${Math.ceil(D)} mm on the plate, larger than the bed. Try printing it at an angle in the slicer, or make it shorter.`);
  const tr = tris(body), pt = tris(pm), vol = body.volume(), db = body.boundingBox();
  return {empty: false, notes, tris: tr, print: pt, vol, est, W, D, hgt: pb.max[2], bb: {min: db.min, max: db.max}, top: top.toPolygons(), side: side.toPolygons(), rings, mat,
    parts: [{name: 'Handle', key: 'handle', bodies: [{slot: 0, tris: pt, vol}]}]} }
/* a short side loop, like the ears of a pressure cooker: a D-shaped frame with its back to the pan wall */
function buildSide(P) {
  const notes = [], sw = P.sw, sh = P.sh, t = P.t, bar = Math.min(P.bar, sw / 2 - 3, sh / 2 - 3), back = Math.min(P.backBar, sh - bar - 4), r = Math.max(1, Math.min(P.cornerR, sw / 2 - 1, sh / 2 - 1));
  let sag = 0; if (P.panR > 0) { if (P.panR <= sw / 2 + 1) notes.push('The pan radius is smaller than half the width of the handle. Use a larger radius.'); else sag = P.panR - Math.sqrt(P.panR ** 2 - (sw / 2) ** 2) }
  const rr = (x0, x1, y0, y1, rad) => K(K(CS.square([x1 - x0 - 2 * rad, y1 - y0 - 2 * rad])).translate([x0 + rad, y0 + rad])).offset(rad, 'Round', 2, 28);
  const outer = K(rr(-sag, sh, -sw / 2, sw / 2, r)), ri = Math.max(1.5, Math.min(r * .6, (sw / 2 - bar) - .5, (sh - bar - back) / 2 - .5));
  const inner = K(rr(back, sh - bar, -(sw / 2 - bar), sw / 2 - bar, ri));
  let body = K(K(K(outer.subtract(inner)).extrude(t)).translate([0, 0, -t / 2]));
  if (sag > 0) body = K(body.subtract(cylAt(2 * P.panR, t + 6, [-P.panR, 0, 0])));
  if (P.mount === 'channel') { const sd = P.boreD + P.clr, hd = P.headD + 1, pl = P.pocketL, cd = P.chDepth, sg = P.pocket === 'bottom' ? -1 : 1, H = t + 8;
    body = K(body.subtract(cylAt(sd, cd + sag + 2 + pl / 2, [(cd + pl / 2 - sag - 1) / 2, 0, 0], [1, 0, 0])));
    const box = K(K(Manifold.cube([pl, hd, H], true)).translate([0, 0, sg * H / 2])), cy = K(K(Manifold.cylinder(pl, hd / 2, hd / 2, 36, true)).rotate([0, 90, 0]));
    body = K(body.subtract(K(K(box.add(cy)).translate([cd + pl / 2, 0, 0]))));
    if (cd + pl / 2 > back + 4) notes.push('The screw pocket is further from the pan than the back bar is thick, so it opens into the loop. Make the back bar thicker or the channel shorter.');
    if (t / 2 - hd / 2 < 2) notes.push('Very little plastic is left under the screw head. Make the handle thicker.');
    if (hd > sw - 2 * bar - 4 && cd < back) notes.push('The screw pocket is wide for the back bar. Make the handle wider.') }
  if (body.isEmpty() || body.volume() < 10) return {empty: true, notes: ['Nothing is left of the handle. Try other sizes.']};
  const mat = HANDLE_MATERIALS[P.material] || HANDLE_MATERIALS.petg;
  if (P.orient === 'side') notes.push('On its side the loop is printed standing up, which is weaker across the layers. Flat is usually better for this shape.');
  notes.push(`Printed plastic is not food safe or heat safe. Keep it away from flames and surfaces hotter than about ${mat[2]} °C (${mat[0]}).`);
  const fl = P.orient === 'flat' ? 1.8 : 1, zbar = t * bar * bar / 6, zback = t * back * back / 6, rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const est = {up: {kg: 2 * mat[1] * fl * zbar / sh / 9.81, at: 0}, side: {kg: mat[1] * fl * zback / Math.max(10, sh) / 9.81, at: 0}};
  if (est.up.kg < 1.5) notes.push(`Weak: it holds about ${est.up.kg.toFixed(1)} kg. Make the bar of the loop wider or thicker.`);
  return finish(P, body, notes, est, [{s: 0, poly: rect(bar, t), a: bar / 2, bt: t / 2, bb: t / 2}, {s: 1, poly: rect(back, t), a: back / 2, bt: t / 2, bb: t / 2}], mat) }
/* a lid knob: a profile turned round the z axis, base on the plate, with a screw hole in the base (blind) or right through (with a recess for the screw head on top) */
function buildKnob(P) {
  const notes = [], R = P.kd / 2, H = P.kh, bore = P.boreD + P.clr, lip = Math.min(2, H / 4), pts = [], N = 40;
  const arc = (r0, z0, rx, rz, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([r0 + rx * Math.cos(a), z0 + rz * Math.sin(a)]) } };
  if (P.knob === 'ball') { // a round ball on a short neck
    const rb = Math.min(R, H * .5 - .5), nr = Math.max(bore / 2 + 3, Math.min(rb * .6, R * .45)), cz = H - rb;
    const zn = cz - Math.sqrt(Math.max(0, rb * rb - nr * nr)); pts.push([0, 0], [nr, 0], [nr, Math.max(.5, zn)]);
    const ang = Math.atan2(Math.max(.5, zn) - cz, nr); arc(0, cz, rb, rb, ang, Math.PI / 2, N);
    if (rb < R - .01) notes.push(`A ball can only be ${(2 * rb).toFixed(0)} mm wide at this height. Make the knob taller or the diameter smaller.`);
    notes.push('The underside of the ball overhangs. Print it with supports, or tree supports, under the ball. The screw hole stays upright.');
  } else { // dome and flat top: half a superellipse on a short straight edge
    const e = P.knob === 'flat' ? 5 : 2.2, top = H - lip, n = N * 2; pts.push([0, 0], [R, 0], [R, lip]);
    for (let i = 1; i <= n; i++) { const a = Math.PI / 2 * i / n; pts.push([R * Math.pow(Math.cos(a), 2 / e), lip + top * Math.pow(Math.sin(a), 2 / e)]) } }
  pts.push([0, pts[pts.length - 1][1]]);
  // drop points that are not strictly outwards-and-up duplicates
  const clean = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > .01);
  let body = K(K(new CS([clean], 'NonZero')).revolve(96));
  if (P.ridges > 0) { const fd = Math.max(1, P.ridgeD * 2), rr = P.knob === 'ball' ? Math.min(R, H * .5) : R;
    for (let i = 0; i < P.ridges; i++) { const a = TAU * i / P.ridges; body = K(body.subtract(K(K(Manifold.cylinder(H + 4, fd / 2, fd / 2, 16, false)).translate([(rr + fd * .2) * Math.cos(a), (rr + fd * .2) * Math.sin(a), -2])))) }
    if (P.ridges * fd * 1.1 > TAU * R) notes.push('The grip ridges overlap. Use fewer or smaller ones.') }
  const depth = P.kmount === 'through' ? H + 2 : Math.min(P.kdepth, H - 3);
  body = K(body.subtract(K(K(Manifold.cylinder(depth + 1, bore / 2, bore / 2, 36, false)).translate([0, 0, -1]))));
  if (P.kmount === 'through') { const hd = P.kHead + 1, rd = Math.min(P.kHeadD, H - 4);
    body = K(body.subtract(K(K(Manifold.cylinder(rd + 2, hd / 2, hd / 2, 36, false)).translate([0, 0, H - rd])))) }
  else if (P.kdepth > H - 3) notes.push(`The screw hole is shortened to ${(H - 3).toFixed(0)} mm so it does not break through the top. Make the knob taller for a deeper hole.`);
  const wall = R - bore / 2; if (wall < 4) notes.push('Very little plastic is left round the screw hole. Make the knob wider or the screw smaller.');
  if (P.knob !== 'ball' && P.ridges > 0 && P.knob === 'dome') notes.push('On a dome the ridges only show on the lower edge. A flat top shows them best.');
  if (body.isEmpty() || body.volume() < 10) return {empty: true, notes: ['Nothing is left of the knob. Try other sizes.']};
  const mat = HANDLE_MATERIALS[P.material] || HANDLE_MATERIALS.petg;
  notes.push(`Printed plastic is not food safe or heat safe. A lid knob gets hot from the steam. Keep it under about ${mat[2]} °C (${mat[0]}), and check the screw size against yours before printing many.`);
  notes.push('Printed base down, so the screw hole is upright. A metal washer or a nut on the inside of the lid spreads the load.');
  // a rough pull-off estimate: a screw biting into a printed hole (a small share of the plastic's strength over the thread area), or the head bearing on the recess; sideways push: bending of the neck section at the base of the knob
  const rn = Math.max(bore / 2 + 1, P.knob === 'ball' ? Math.max(bore / 2 + 3, Math.min(R * .5, H * .3)) : R * .95), Zn = Math.PI * (rn ** 4 - (bore / 2) ** 4) / 4 / rn, lever = H * .7;
  const est = {up: {kg: P.kmount === 'through' ? mat[1] * .3 * Math.PI * (P.kHead * P.kHead - P.boreD * P.boreD) / 4 / 9.81 : mat[1] * .08 * Math.PI * P.boreD * depth / 9.81, at: 0}, side: {kg: mat[1] * Zn / lever / 9.81, at: 0}};
  const circ = r => [...Array(48)].map((_, j) => [r * Math.cos(TAU * j / 48), r * Math.sin(TAU * j / 48)]);
  return finish({...P, orient: 'flat'}, body, notes, est, [{s: 0, poly: circ(R), a: R, bt: R, bb: R}], mat) }
function build(P) { try { return build2(P) } finally { free() } }
function build2(P) {
  if (P.shape === 'side') return buildSide(P);
  if (P.shape === 'knob') return buildKnob(P);
  const notes = [], len = P.shape === 'loop' ? Math.PI * (P.span / 2 + P.rise) * .8 : P.len, nk = Math.min(P.neck, len - 15), N = Math.max(30, Math.min(90, Math.round(len / 3)));
  /* the swept grip */
  const loop = P.shape === 'loop'; let pos = [0, 0, 0]; const R = [], ds = len / N;
  if (loop) { // an arch standing on two feet, in the x–z plane, with the same section as the bar
    const NL = 72, hw = P.span / 2, m = P.archM, P2 = {...P, len: 100, neck: 0, neckT: 100, taper: 0, tipR: 0}, pt = [];
    for (let i = 0; i <= NL; i++) { const f = Math.PI * (1 - i / NL); pt.push([hw * spow(Math.cos(f), 2 / m), 0, P.rise * spow(Math.sin(f), 2 / m)]) }
    let acc = 0;
    for (let i = 0; i <= NL; i++) { const a = pt[Math.max(0, i - 1)], b = pt[Math.min(NL, i + 1)]; let T = [b[0] - a[0], 0, b[2] - a[2]]; const l = Math.hypot(T[0], T[2]) || 1; T = T.map(x => x / l);
      if (i) acc += Math.hypot(pt[i][0] - pt[i - 1][0], pt[i][2] - pt[i - 1][2]); const S = [0, 1, 0], U = [-T[2], 0, T[0]], u = i / NL;
      R.push({s: acc, pos: pt[i], T, S, U, sz: sizes(P2, 100 * (P.style === 'nouveau' ? 1 - Math.abs(1 - 2 * u) : u))}) }
  } else
  for (let i = 0; i <= N; i++) {
    const s = i * ds, [th, ph] = headings(P, s), T = [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)];
    let S = [-T[1], T[0], 0]; const l = Math.hypot(S[0], S[1]) || 1; S = S.map(x => x / l); const U = [T[1] * S[2] - T[2] * S[1], T[2] * S[0] - T[0] * S[2], T[0] * S[1] - T[1] * S[0]];
    R.push({s, pos: pos.slice(), T, S, U, sz: sizes(P, s)});
    const [tm, pm] = headings(P, s + ds / 2); pos = [pos[0] + Math.cos(pm) * Math.cos(tm) * ds, pos[1] + Math.cos(pm) * Math.sin(tm) * ds, pos[2] + Math.sin(pm) * ds] }
  const verts = [], idx = [];
  for (const r of R) { r.poly = ring(r.sz); for (const [x, y] of r.poly) verts.push(r.pos[0] + r.S[0] * x + r.U[0] * y, r.pos[1] + r.S[1] * x + r.U[1] * y, r.pos[2] + r.S[2] * x + r.U[2] * y) }
  const NR = R.length - 1, c0 = verts.length / 3; verts.push(...R[0].pos); const c1 = c0 + 1; verts.push(...R[NR].pos);
  for (let i = 0; i < NR; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = (i + 1) * M + (j + 1) % M, d = (i + 1) * M + j; idx.push(a, b, c, a, c, d) }
  for (let j = 0; j < M; j++) { idx.push(c0, (j + 1) % M, j); idx.push(c1, NR * M + j, NR * M + (j + 1) % M) }
  const mesh = new Mesh({numProp: 3, vertProperties: Float32Array.from(verts), triVerts: Uint32Array.from(idx)});
  let body = K(new Manifold(mesh));
  if (body.isEmpty()) return {empty: true, notes: ['The grip could not be built. Try a larger size or a gentler curve.']};

  /* the mounting end follows the curve of the pan wall */
  let padSag = 0;
  if (!loop && P.panR > 0 && P.mount !== 'tab') { const half = R[0].sz.a;
    if (P.panR <= half + 1) notes.push('The pan radius is smaller than half the width of the handle end. Use a larger radius.');
    else { padSag = P.panR - Math.sqrt(P.panR ** 2 - half ** 2);
      const cs = K(new CS([R[0].poly], 'NonZero')), pad = K(K(cs.extrude(padSag + 1.5)).transform(frameM([0, 1, 0], [0, 0, 1], [1, 0, 0], [-padSag, 0, 0])));
      body = K(body.add(pad)); body = K(body.subtract(cylAt(2 * P.panR, 400, [-P.panR, 0, 0]))) } }

  /* the mount */
  const t0 = R[0].sz, tabT = Math.min(P.tabT, 2 * Math.min(t0.bt, t0.bb)), hole = P.holeD + P.clr;
  const cyl = cylAt;
  if (loop) {
    const f0 = R[0], r = Math.min(4, P.tabW / 2 - .5, P.tabL / 2 - .5), rr = K(K(CS.square([P.tabL + f0.sz.bt + f0.sz.bb + 1 - 2 * r, P.tabW - 2 * r], true)).offset(r, 'Round', 2, 24));
    if (P.mount === 'tab') {
      const x0 = f0.sz.bb + 1, span = P.holes > 1 ? Math.min(P.gap, (P.tabL - 6 - hole) / (P.holes - 1)) : 0; if (span < P.gap - .01 && P.holes > 1) notes.push(`The holes would not fit in the tab, so they sit ${span.toFixed(1)} mm apart.`);
      for (const sgn of [-1, 1]) { let ear = K(K(rr.extrude(P.tabT)).translate([(P.tabL + f0.sz.bt - f0.sz.bb - 1) / 2, 0, 0]));
        for (let k = 0; k < P.holes; k++) { const x = f0.sz.bt + P.tabL / 2 + (k - (P.holes - 1) / 2) * span; ear = K(ear.subtract(cyl(hole, P.tabT + 2, [x, 0, P.tabT / 2])));
          if (P.csink) { const d = Math.min(P.tabT, hole * .55); ear = K(ear.subtract(K(K(Manifold.cylinder(d, hole / 2, hole / 2 + d, 40, false)).translate([x, 0, P.tabT - d])))) } }
        body = K(body.add(K(sgn < 0 ? ear.mirror([1, 0, 0]).translate([-P.span / 2, 0, 0]) : ear.translate([P.span / 2, 0, 0])))) }
    } else if (P.mount === 'axial') { const bore = P.boreD + P.clr, h = Math.max(P.boreDepth, bore / 2 + 2);
      body = K(body.subtract(cyl(bore, P.span + 2 * Math.max(...R.map(q => q.sz.bt)) + 20, [0, 0, h], [1, 0, 0])));
      if (h < bore / 2 + 3) notes.push('The pin hole is very close to the end of the foot. Raise it.') }
  } else if (P.mount === 'tab') {
    const r = Math.min(4, P.tabW / 2 - .5, P.tabL / 2 - .5), cs = K(CS.square([P.tabL - 2 * r, P.tabW - 2 * r], true)), rr = K(cs.offset(r, 'Round', 2, 24));
    body = K(body.add(K(K(rr.extrude(tabT)).translate([-P.tabL / 2 + 1, 0, -tabT / 2]))));
    if (tabT < P.tabT - .01) notes.push(`The tab is ${tabT.toFixed(1)} mm thick, as thick as the narrow neck allows. Make the neck thicker for a thicker tab.`);
    const span = P.gap * (P.holes - 1); let gap = P.gap;
    if (span + hole + 5 > P.tabL - 1) { gap = P.holes > 1 ? Math.max(0, (P.tabL - 6 - hole) / (P.holes - 1)) : 0; notes.push(`The holes would not fit in the tab, so they sit ${gap.toFixed(1)} mm apart. Make the tab longer, or the distance smaller.`) }
    if (hole + 5 > P.tabW) notes.push('The tab is narrow for the screw holes. Make it wider.');
    for (let k = 0; k < P.holes; k++) { const x = -P.tabL / 2 + 1 + (k - (P.holes - 1) / 2) * gap;
      body = K(body.subtract(cyl(hole, tabT + 2, [x, 0, 0])));
      if (P.csink) { const d = Math.min(tabT, hole * .55), cone = K(Manifold.cylinder(d, hole / 2, hole / 2 + d, 40, false)); body = K(body.subtract(K(cone.translate([x, 0, tabT / 2 - d])))) }
      if (P.nut) { const af = P.holeD * 1.6 + .3, dd = Math.min(Math.max(0, tabT - 1.2), P.holeD * .8), hx = K(CS.circle(af / Math.cos(Math.PI / 6) / 2, 6)); body = K(body.subtract(K(K(hx.extrude(dd + .2)).translate([x, 0, -tabT / 2 - .2])))) } }
    if (P.nut && tabT < 3) notes.push('A nut pocket needs a thicker tab, about 3 mm or more.')
  } else if (P.mount === 'channel') {
    const sd = P.boreD + P.clr, hd = P.headD + 1, pl = P.pocketL, cd = P.chDepth, sg = P.pocket === 'bottom' ? -1 : 1, back = padSag + 1;
    body = K(body.subtract(cyl(sd, cd + back + pl / 2, [(cd + pl / 2 - back) / 2, 0, 0], [1, 0, 0])));
    const r = R.reduce((b, q) => Math.abs(q.s - (cd + pl / 2)) < Math.abs(b.s - (cd + pl / 2)) ? q : b), H = 2 * Math.max(r.sz.bt, r.sz.bb) + 8;
    const box = K(K(Manifold.cube([pl, hd, H], true)).translate([0, 0, sg * H / 2])), cy = K(K(Manifold.cylinder(pl, hd / 2, hd / 2, 36, true)).rotate([0, 90, 0]));
    body = K(body.subtract(K(K(box.add(cy)).transform(frameM(r.T, r.S, r.U, r.pos)))));
    if (cd + pl > Math.min(P.neck, len) + .5) notes.push(`The screw channel and pocket reach ${(cd + pl).toFixed(0)} mm, past the straight neck (${Math.min(P.neck, len).toFixed(0)} mm). Make the stand-off longer, or the channel shorter.`);
    if (hd > r.sz.a * 2 * .85) notes.push('The screw pocket is wider than the handle there. Make the handle wider or the head size smaller.');
    const wall = (sg > 0 ? r.sz.bb : r.sz.bt) - hd / 2; if (wall < 2) notes.push(`Only ${Math.max(0, wall).toFixed(1)} mm of plastic is left under the screw head. Make the handle thicker.`);
  } else if (P.mount === 'axial') {
    const bore = P.boreD + P.clr, wall = Math.min(t0.a, t0.bt, t0.bb) - bore / 2;
    body = K(body.subtract(cyl(bore, P.boreDepth + 1, [P.boreDepth / 2 - .5, 0, 0], [1, 0, 0])));
    if (wall < 2) notes.push(`The wall round the screw bore is only ${Math.max(0, wall).toFixed(1)} mm. Make the neck thicker or the bore smaller.`) }
  if (P.hangD > 0 && !loop) { const sh = len - Math.max(P.tipR, P.hangD / 2 + 4), r = R.reduce((b, q) => Math.abs(q.s - sh) < Math.abs(b.s - sh) ? q : b);
    body = K(body.subtract(obround(P.hangD + P.hangL, P.hangD, 2 * Math.max(r.sz.bt, r.sz.bb) + 4, r.pos, r.T, r.S, r.U)));
    if (r.sz.a * 2 < P.hangD + 5) notes.push('The end is too narrow for the hanging hole. Make the grip wider or the hole smaller.') }
  if (P.window > 0 && !loop) { const at = nk + P.winAt / 100 * (len - nk), r = R.reduce((b, q) => Math.abs(q.s - at) < Math.abs(b.s - at) ? q : b), ww = Math.min(P.winW, r.sz.a * 1.5);
    body = K(body.subtract(obround(P.window, ww, 2 * Math.max(r.sz.bt, r.sz.bb) + 6, r.pos, r.T, r.S, r.U)));
    if (ww < P.winW - .01) notes.push(`The cut-out is narrowed to ${ww.toFixed(1)} mm to leave a rim on each side.`);
    if (at + P.window / 2 > len - P.tipR || at - P.window / 2 < nk) notes.push('The cut-out reaches the neck or the end of the handle. Move it or make it shorter.') }
  if (body.isEmpty() || body.volume() < 10) return {empty: true, notes: ['Nothing is left of the handle. Try other sizes.']};

  /* checks */
  const rad = !loop && P.bend ? len / Math.abs(P.bend * RAD) : 1e9; if (P.curve === 'arc' && rad < P.w * .9 && P.bend) notes.push('The curve is tighter than the width of the grip, so the inside of the bend folds on itself. Use a smaller bend or a longer handle.');
  if (loop && P.orient === 'flat') notes.push('Standing upright, the top of the arch hangs in the air and needs supports. Print it on its side to avoid them.');
  if (P.shape === 'bar' && P.orient === 'flat' && Math.abs(P.lift) > 3) notes.push('A lifted handle printed flat needs supports under the rising part. Print it on its side to avoid them.');
  if (P.shape === 'bar' && P.orient === 'side' && Math.abs(P.bend) > 3) notes.push('A sideways curve printed on its side needs supports. Print it flat to avoid them.');
  if (P.orient === 'side' && P.mount !== 'none') notes.push('On its side the screw holes print horizontally. Test the fit and open them with a drill if needed.');
  const mat = HANDLE_MATERIALS[P.material] || HANDLE_MATERIALS.petg;
  notes.push(`Printed plastic is not food safe or heat safe. Keep it away from flames and surfaces hotter than about ${mat[2]} °C (${mat[0]}), and use the stand-off to keep heat away from the grip.`);

  /* strength: the load hangs at three quarters of the length. Printed parts are weakest across the layers. */
  const Lp = len * .75, across = 1, along = 1.8, est = {};
  if (loop) { // a load hanging in the middle of the arch; feet held fixed, so the largest moment is about F × span / 8. Sideways, the legs act as cantilevers of the rise.
    const zu = Math.min(...R.map(r => section(r.poly).Zy)), zs = Math.min(...R.map(r => section(r.poly).Zx)), fu = P.orient === 'flat' ? across : along, fs = P.orient === 'flat' ? along : across;
    est.up = {kg: mat[1] * fu * zu * 8 / P.span / 9.81, at: R[R.length >> 1].s}; est.side = {kg: mat[1] * fs * zs / Math.max(20, P.rise) / 9.81, at: R[0].s};
    if (P.mount === 'tab') est.tab = {kg: mat[1] * (P.orient === 'flat' ? across : along) * Math.max(1, P.tabW - hole) * P.tabT * P.tabT / 6 / (P.tabL / 2) / 9.81 * 2} }
  else
  for (const [key, zk, f] of [['up', 'Zy', P.orient === 'flat' ? across : along], ['side', 'Zx', P.orient === 'flat' ? along : across]]) {
    let best = 1e9, at = 0; for (const r of R) { const lever = Lp - r.s; if (lever < 8) continue; const F = mat[1] * f * section(r.poly)[zk] / lever; if (F < best) { best = F; at = r.s } }
    est[key] = {kg: best / 9.81, at} }
  if (!loop && P.mount === 'tab') { const hh = Math.max(1, P.tabW - hole), lever = Lp + P.tabL / 2, F = mat[1] * (P.orient === 'flat' ? across : along) * hh * tabT * tabT / 6 / lever; est.tab = {kg: F / 9.81} }
  if (est.up.kg < 1.5) notes.push(`Weak: it holds about ${est.up.kg.toFixed(1)} kg. Make it thicker or shorter, or print it in a stronger material.`);

  return finish(P, body, notes, est, R.map(r => ({s: r.s, poly: r.poly, a: r.sz.a, bt: r.sz.bt, bb: r.sz.bb})), mat) }
return {build, free};
};
