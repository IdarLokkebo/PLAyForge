/* Stamp geometry: holders with a square peg, bases that take the peg and a flat pad (flat or a rocker curve), flat pads with a raised pattern
   (soft TPU), and pattern rollers (a plain roller, or a soft sleeve over a hard core) with an optional fork handle and axle pin.
   Everything is built the way it is printed:
   - holder: standing on the top of the grip (z = 0), the peg points up
   - base: the back on the plate (z = 0), the pad pocket opens upward
   - pad: the back on the plate, the pattern points up
   - roller: standing on one end, the axis is z
   The defaults and tables are plain JavaScript and also run in Node. Nothing here is printed yet. */
{
globalThis.STAMP_DOCKS = {S: 25, M: 35, L: 50};          // square peg sizes in mm: small, medium, large
globalThis.STAMP_PATTERNS = ['svg', 'dots', 'lines', 'grid', 'diamonds', 'hex', 'waves', 'rings', 'stars'];
globalThis.ROLLER_PATTERNS = ['ribs', 'spiral', 'knurl', 'dots', 'stars', 'diamonds', 'svg'];

globalThis.STAMP_DEFAULTS = () => ({
  item: 'kit',                                                          // kit (holder, base and pad), holder, base, pad or roller
  // holder
  dock: 'M', dk: 35, fit: .15, peg: 6, bump: .3,                        // peg size, play in the socket, peg height, snap bump
  grip: 'knob', gh: 44, gw: 22, endcap: 'none', ew: 42, holes: 1, hd: 4,  // grip shape, height, width at the top (the shaft with a ball), plain or rounded ball end, ball width, string holes, hole diameter
  twoColour: true, splitAt: .5,                                         // two colours: where the colour changes, as a fraction of the grip from the top
  // base
  bwall: 2.4, bfl: 1.2, curve: 'flat', cr: 90, lip: .4, lipH: .8, pc: .1, vent: 3,   // wall round the pad, floor, flat or rocker, rocker radius, lip over the pad, its height, play round the pad, vent hole
  // pad
  ptype: 'dots', pshape: 'rect', pw: 40, pd: 40, pcr: 3, pmar: 3, psz: 30, pin: 2,      // pattern, outline, size, corner radius, border round the art, art size, border inside the pad
  pt: 1.5, rh: 1.2, taper: .15, pitch: 5, feat: 1.4, rot: 0, mirror: true, invert: false, only: -1, svg: null,
  // roller
  rpat: 'ribs', rd: 30, rl: 40, rb: 6.3, rn: 24, rtwist: 180, msz: 4, rgap: 1.5, rstag: true, rend: 3,     // pattern, diameter, length, bore, repeats, twist, motif size, gap, stagger, end margin
  rsplit: 'one', sw: 2.5, rfit: .2, handle: true,                                                          // one piece or soft sleeve on a hard core, sleeve wall, play, fork handle
  nozzle: .4, layer: .2, bedX: 256, bedY: 256,
  cols: {grip: {name: 'Plum', hex: '#7b5ea7', finish: 'matte'}, neck: {name: 'Cream', hex: '#f0e4c8', finish: 'matte'},
         base: {name: 'Slate', hex: '#56657a', finish: 'matte'}, pad: {name: 'Teal TPU', hex: '#2fa59b', finish: 'matte'}}});

const TAU = Math.PI * 2, D2R = Math.PI / 180;

globalThis.StampGeom = (THREE, wasm, CG, tris) => {
const {Manifold, CrossSection: CS} = wasm;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const U = a => K(a.length === 1 ? a[0] : Manifold.union(a));
const cu = a => K(a.length === 1 ? a[0] : CS.union(a));
const polyCS = (p, rule = 'NonZero') => K(new CS(p.filter(q => q.length > 2), rule));
const rrect = (w, d, r) => { r = Math.max(.01, Math.min(r, w / 2 - .01, d / 2 - .01)); return K(K(CS.square([w - 2 * r, d - 2 * r], true)).offset(r, 'Round', 2, 24)) };
const circ = (r, x = 0, y = 0, n = 48) => K(K(CS.circle(r, n)).translate([x, y]));
const ext = (c, h, z0 = 0) => K(K(c.extrude(h)).translate([0, 0, z0]));
const cylAx = (r, z) => K(K(K(Manifold.cylinder(2000, r, r, 180)).rotate([0, 90, 0])).translate([-1000, 0, z]));
const cylX = (r, len, y, z) => K(K(K(Manifold.cylinder(len, r, r, 64)).rotate([0, 90, 0])).translate([-len / 2, y, z]));
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1] } return s / 2 };
const outers = c => c.toPolygons().filter(p => area(p) > 0);                    // outer outlines only, no holes
const solidOf = c => polyCS(outers(c));                                         // the same shape with its holes filled
const mapPolys = (c, f) => polyCS(c.toPolygons().map(p => p.map(f)));
const rotPolys = (polys, deg, mir, s) => { const co = Math.cos(deg * D2R), si = Math.sin(deg * D2R); return polys.map(p => { const q = p.map(([x, y]) => { x *= s; y *= s; if (mir) x = -x; return [x * co - y * si, x * si + y * co] }); return mir ? q.reverse() : q }) };
const bbox = c => { const b = c.bounds(); return {x0: b.min[0], x1: b.max[0], y0: b.min[1], y1: b.max[1]} };
const polyStar = (R, r, n = 5) => [...Array(2 * n)].map((_, i) => { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return [q * Math.cos(a), q * Math.sin(a)] });

/* the artwork the person gave, scaled, mirrored and turned; layer `only` or all of it */
function art(P, size, mir) {
  const s = P.svg; if (!s) return null;
  const pl = P.only >= 0 && s.layers[P.only] ? s.layers[P.only].polys : s.all;
  const c = polyCS(rotPolys(pl, P.rot, mir, size), 'EvenOdd'); return c.isEmpty() ? null : c }

/* ---------- patterns that fill a box ---------- */
function pattern(P, kind, W, D, notes) {
  let pitch = Math.max(1.2, P.pitch); const f = Math.max(.4, P.feat), out = [];
  const cap = 3000; let nx = Math.ceil(W / pitch) + 2, ny = Math.ceil(D / pitch) + 2;
  if (nx * ny > cap) { pitch = Math.sqrt(W * D / cap) * 1.05; nx = Math.ceil(W / pitch) + 2; ny = Math.ceil(D / pitch) + 2; notes.push(`The pattern had too many parts. The spacing was widened to ${pitch.toFixed(1)} mm.`) }
  const x0 = -nx * pitch / 2, sq = (w, h, x, y) => K(K(CS.square([w, h], true)).translate([x, y]));
  const rows = (dy) => { const n = Math.ceil(D / dy) + 2; return [...Array(n)].map((_, j) => -n * dy / 2 + j * dy) };
  if (kind === 'dots') { rows(pitch * .866).forEach((y, j) => { for (let i = 0; i < nx; i++) out.push(circ(f / 2, x0 + (i + (j % 2 ? .5 : 0)) * pitch, y, 16)) }) }
  else if (kind === 'lines') { for (let i = 0; i < nx; i++) out.push(sq(f, D + 2 * pitch, x0 + i * pitch, 0)) }
  else if (kind === 'grid') { for (let i = 0; i < nx; i++) out.push(sq(f, D + 2 * pitch, x0 + i * pitch, 0)); rows(pitch).forEach(y => out.push(sq(W + 2 * pitch, f, 0, y))) }
  else if (kind === 'diamonds') { const s = pitch * .72; rows(pitch * .5).forEach((y, j) => { for (let i = 0; i < nx; i++) out.push(K(K(K(CS.square([s, s], true)).rotate(45)).translate([x0 + (i + (j % 2 ? .5 : 0)) * pitch, y]))) }) }
  else if (kind === 'stars') { const R = pitch * .42; rows(pitch * .9).forEach((y, j) => { for (let i = 0; i < nx; i++) out.push(polyCS([polyStar(R, R * .42).map(([x, yy]) => [x + x0 + (i + (j % 2 ? .5 : 0)) * pitch, yy + y])])) }) }
  else if (kind === 'hex') { const R = pitch / Math.sqrt(3), t = f / 2, ri = Math.max(.1, R - t / Math.cos(Math.PI / 6)), hx = r => [...Array(6)].map((_, i) => [r * Math.cos(i * TAU / 6 + Math.PI / 6), r * Math.sin(i * TAU / 6 + Math.PI / 6)]);
    const ring = K(K(polyCS([hx(R)])).subtract(polyCS([hx(ri)]))); const dx = pitch, dy = R * 1.5;
    for (let j = 0; j < Math.ceil(D / dy) + 2; j++) for (let i = 0; i < Math.ceil(W / dx) + 2; i++) out.push(K(ring.translate([-W / 2 - dx + (i + (j % 2 ? .5 : 0)) * dx, -D / 2 - dy + j * dy]))) }
  else if (kind === 'waves') { const lam = pitch * 3, A = pitch * .35, N = Math.ceil((D + 2 * A) / pitch) + 2;
    for (let k = 0; k < N; k++) { const yc = -D / 2 - A + k * pitch, top = [], bot = []; for (let i = 0; i <= 72; i++) { const x = -W / 2 - lam + i * (W + 2 * lam) / 72, y = yc + A * Math.sin(x / lam * TAU); top.push([x, y + f / 2]); bot.push([x, y - f / 2]) }
      out.push(polyCS([[...bot, ...top.reverse()]])) } }
  else if (kind === 'rings') { const Rm = Math.hypot(W, D) / 2 + pitch; for (let r = pitch / 2; r < Rm; r += pitch) out.push(K(circ(r + f / 2, 0, 0, 72).subtract(circ(Math.max(.05, r - f / 2), 0, 0, 72)))) }
  return out.length ? cu(out) : null }

/* ---------- pad ---------- */
/* the pad outline and its raised pattern, both flat (z = 0) and centred; the pattern is already mirrored when it should read right on paper */
function padShapes(P, notes) {
  const mir = P.mirror, rect = K(P.pshape === 'round' ? K(CS.circle(.5, 96)).scale([P.pw, P.pd]) : rrect(P.pw, P.pd, P.pcr));
  let outline = rect, rel = null;
  if (P.ptype === 'svg') {
    const a = art(P, P.psz, mir);
    if (!a) { notes.push('No picture is loaded. Choose an SVG file to stamp.'); rel = null }
    else if (P.pshape === 'follow') {
      const solid = solidOf(a); let o = K(solid.offset(P.pmar, 'Round', 2, 32));
      if (outers(o).length > 1) { o = K(K(CS.hull([solid])).offset(P.pmar, 'Round', 2, 32)); notes.push('The picture is in separate pieces, so the pad follows the outer edge of all of them together.') }
      outline = solidOf(o); rel = a }
    else rel = a }
  else if (P.ptype !== 'svg') {
    if (P.pshape === 'follow') notes.push('Following the shape only works with your own picture. The pad is square.');
    const box = K(rect.offset(-P.pin, 'Round', 2, 24)), pt = pattern(P, P.ptype, P.pw, P.pd, notes);
    rel = pt ? K(pt.intersect(box)) : null }
  if (rel && P.invert) rel = K(K(outline.offset(P.pshape === 'follow' ? -.01 : -P.pin, 'Round', 2, 24)).subtract(rel));
  if (rel) { const r = K(rel.intersect(outline.offset(-.01, 'Round', 2, 16))); rel = r }
  if (rel && rel.isEmpty()) rel = null;
  if (rel) {
    const nz = P.nozzle, op = K(K(rel.offset(-nz / 2, 'Round', 2, 12)).offset(nz / 2, 'Round', 2, 12)), lost = rel.area() - op.area();
    if (lost / rel.area() > .04) notes.push(`Some parts of the pattern are thinner than ${(nz * 2).toFixed(1)} mm (two lines of a ${nz} mm nozzle). They may print weakly or not at all.`);
    const bb = bbox(outline), eb = bbox(rel);
    if (P.pshape !== 'follow' && (eb.x0 < bb.x0 + .3 || eb.x1 > bb.x1 - .3 || eb.y0 < bb.y0 + .3 || eb.y1 > bb.y1 - .3)) notes.push('The picture reaches the edge of the pad. Make the pad bigger or the picture smaller.') }
  return {outline, rel} }

function padSolid(P, S) {
  const plate = ext(S.outline, P.pt);
  if (!S.rel) return plate;
  const h1 = P.rh * .6, lo = ext(S.rel, h1 + .02, P.pt - .02);
  const top = P.taper > 0 ? K(S.rel.offset(-P.taper, 'Round', 2, 12)) : S.rel;
  const hi = top.isEmpty() ? null : ext(top, P.rh - h1 + .02, P.pt + h1 - .02);
  return U([plate, lo, ...(hi ? [hi] : [])]) }

/* ---------- base ---------- */
const socketSize = P => P.dk + P.fit;
function base(P, S, notes) {
  const R = P.cr, rock = P.curve === 'rock', pocketDepth = P.pt + .15, sd = P.peg + .4, dkS = socketSize(P);
  const pocket0 = K(S.outline.offset(P.pc, 'Round', 2, 24));
  const sag = (y, r) => r - Math.sqrt(Math.max(0, r * r - y * y));
  const planPocket = rock ? mapPolys(pocket0, ([x, y]) => [x, R * Math.sin(Math.max(-1.5, Math.min(1.5, y / R)))]) : pocket0;
  const planOuter = cu([K(planPocket.offset(P.bwall, 'Round', 2, 24)), rrect(P.dk + 2 * P.bwall, P.dk + 2 * P.bwall, 3)]);
  const bb = bbox(planOuter), hw = Math.max(-bb.y0, bb.y1);
  const fh = Math.max(...[bbox(pocket0)].map(b => Math.max(-b.y0, b.y1)));
  if (rock && fh > R * .7) notes.push(`The rocker radius (${R} mm) is too small for a pad ${(2 * fh).toFixed(0)} mm across: the pad would bend more than 40°. Make the radius bigger.`);
  const T = rock ? Math.max(sd + P.bfl + pocketDepth + sag(P.dk / 2 + 2, R), 1 + pocketDepth + sag(hw, R)) : sd + P.bfl + pocketDepth;
  let body = ext(planOuter, T);
  if (rock) body = K(body.intersect(cylAx(R, T - R)));
  // the pad pocket and the lip that holds the pad in
  const prism = (c, z0, z1) => ext(c, z1 - z0, z0);
  const slab = (d0, d1) => rock ? K(cylAx(R - d0, T - R).subtract(cylAx(R - d1, T - R))) : K(Manifold.cube([4000, 4000, d1 - d0], true).translate([0, 0, T - (d0 + d1) / 2]));
  const lipH = Math.min(P.lipH, pocketDepth - .3), lipOn = P.lip > 0;
  const pz0 = T - pocketDepth - 1, pz1 = T + 3;
  const voids = [K(slab(lipOn ? lipH : -2, pocketDepth).intersect(prism(planPocket, pz0, pz1)))];
  if (lipOn) { const narrow = K(planPocket.offset(-P.lip, 'Round', 2, 24)); voids.push(K(slab(-2, lipH + .01).intersect(prism(narrow, pz0, pz1)))) }
  body = K(body.subtract(U(voids)));
  // the socket for the peg: a square hole in the back with a small chamfer at the entrance
  const sock = ext(rrect(dkS, dkS, 1.5), sd + .02, -.01), cham = K(K(rrect(dkS + .8, dkS + .8, 1.6).extrude(.4, 0, 0, [dkS / (dkS + .8), dkS / (dkS + .8)])).translate([0, 0, -.01]));
  body = K(body.subtract(U([sock, cham])));
  if (P.vent > 0 && T - pocketDepth - sd > .3) body = K(body.subtract(ext(circ(P.vent / 2, 0, 0, 24), T, sd - .02)));
  const f = (bb.x1 - bb.x0).toFixed(0) + ' × ' + (bb.y1 - bb.y0).toFixed(0);
  notes.push(`Base ${f} mm and ${T.toFixed(1)} mm thick at the middle. It prints on its back with the pad pocket opening upward. The pad snaps in under a ${P.lip} mm lip${lipOn ? '' : ' (no lip: pad held by friction)'}.`);
  if (rock) notes.push(`Rocker: curved one way only (radius ${R} mm), so the flat pad bends along its ${P.pshape === 'follow' ? 'height' : 'depth'}. A pad stamps best when it is no stiffer than 1.6 mm TPU.`);
  if (P.pmar < P.lip + .8 && P.pshape === 'follow') notes.push('The border round the picture is thin next to the lip, so the lip may cover the picture. Use a bigger border.');
  const edge = T - (rock ? sag(hw, R) : 0) - pocketDepth;
  if (edge < .8) notes.push('The floor under the pad is very thin at the edge. Make the rocker radius bigger or the base thicker.');
  return {m: body, T, plan: planOuter} }

/* ---------- holder ---------- */
function holder(P, notes) {
  const dk = P.dk, rcol = Math.SQRT1_2 * dk + 3; let H = P.gh;
  const r0 = P.grip === 'bar' ? P.gw / 2 : Math.max(5, P.gw / 2), flare = Math.min(H * .45, Math.max(rcol - r0 + 2, 10));
  let prof;
  const rn = Math.max(5, P.gw / 2), Rb = P.ew / 2;
  if (P.endcap === 'ball' && Rb < rn + 3) notes.push('The ball must be at least 6 mm wider than the shaft. The grip is made without a ball.');
  if (P.endcap === 'ball' && Rb >= rn + 3) {
    // a ball on the end: the flat it stands on is cut where the ball is 45° steep, so it prints without support
    const rf = Rb * Math.SQRT1_2, zc = rf, zb = zc + Math.sqrt(Rb * Rb - rn * rn), delta = rcol - rn, fl = (P.grip === 'bar' ? 1.6 : 2.2) * delta, shaft0 = P.grip === 'bar' ? 8 : 4, need = zb + shaft0 + fl;
    if (H < need - .01) { notes.push(`The grip is made ${need.toFixed(0)} mm tall so the ball, the shaft and the flare to the peg fit.`); H = need }
    prof = [[0, 0], [rf, 0]];
    const t1 = Math.acos(rn / Rb); for (let i = 0; i <= 32; i++) { const t = -Math.PI / 4 + (t1 + Math.PI / 4) * i / 32; prof.push([Rb * Math.cos(t), zc + Rb * Math.sin(t)]) }
    prof.push([rn, H - fl]);
    for (let i = 1; i <= 32; i++) { const u = i / 32; prof.push([rn + delta * u * u * (3 - 2 * u), H - fl + u * fl]) }
    prof.push([0, H]);
    notes.push(`Rounded ball end, ${P.ew} mm wide on a ${(2 * rn).toFixed(0)} mm shaft. It stands on a small flat, so the ball prints without support.`) }
  else {
    const rAt = t => P.grip === 'bar' ? (t <= 1 - flare / H ? r0 : r0 + (rcol - r0) * (1 - Math.pow((1 - t) / (flare / H), 2)) * (1) ) : r0 + (rcol - r0) * (1 - Math.pow(1 - t, 2));
    prof = [[0, 0]]; for (let i = 0; i <= 40; i++) { const t = i / 40; prof.push([rAt(t), t * H]) } prof.push([0, H]) }
  const radiusAt = z => { for (let i = 1; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; if (z >= a[1] && z <= b[1] && b[1] > a[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) } return prof[prof.length - 2][0] };
  const slope = Math.max(...prof.slice(1, -2).map((q, i) => (prof[i + 2][0] - q[0]) / Math.max(1e-6, prof[i + 2][1] - q[1])));
  if (slope > 1.15) notes.push('The grip widens steeply towards the peg end. Printed standing on its top it overhangs more than 45°. Make the grip taller or the top wider.');
  let body = K(Manifold.revolve(polyCS([prof]), 96));
  const peg = K(K(K(rrect(dk, dk, 1.5)).extrude(P.peg, 0, 0, [1 - 1.2 / dk, 1 - 1.2 / dk])).translate([0, 0, H - .01]));
  const parts = [body, peg];
  if (P.bump > 0) for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) parts.push(K(K(Manifold.sphere(1.6, 24)).translate([sx * (dk / 2 + P.bump - 1.6), sy * (dk / 2 + P.bump - 1.6), H + P.peg * .55])));
  body = U(parts);
  // string holes: a teardrop (pointing up so it prints without support) straight through the grip
  const holes = [];
  for (let h = 0; h < P.holes; h++) {
    const r = P.hd / 2, z = r + 3.2 + h * (P.hd + 3.5);
    if (radiusAt(z) < r + 2) notes.push('The grip is too narrow at the string hole. Make the top wider.');
    const tear = cu([circ(r, 0, 0, 32), polyCS([[[-r * Math.SQRT1_2, r * Math.SQRT1_2], [r * Math.SQRT1_2, r * Math.SQRT1_2], [0, r * Math.SQRT2]]])]);
    const long = K(K(tear.extrude(rcol * 3)).translate([0, 0, -rcol * 1.5])); // along z, then turned to run along y (h = 0) or x (h = 1)
    const t = K(K(long.rotate([90, 0, 0])).translate([0, 0, z]));
    holes.push(h % 2 ? K(t.rotate([0, 0, 90])) : t) }
  if (holes.length) body = K(body.subtract(U(holes)));
  let zs = null;
  if (P.twoColour) { zs = Math.round(P.splitAt * H / P.layer) * P.layer; notes.push(`Two colours: the grip is split ${zs.toFixed(1)} mm from the top (layer ${Math.round(zs / P.layer) + 1}). Print both parts together from one 3MF, or change filament at that layer.`) }
  const top = zs ? K(body.intersect(Manifold.cube([1000, 1000, zs], true).translate([0, 0, zs / 2]))) : null, rest = zs ? K(body.subtract(Manifold.cube([1000, 1000, zs], true).translate([0, 0, zs / 2]))) : null;
  notes.push(`Holder with a ${dk} mm square peg (${P.peg} mm long). It prints standing on the top of the grip.${P.holes ? ' Thread a cord through the hole, knot it, and it hangs or goes on a wrist.' : ''}`);
  return zs ? [{name: 'Holder grip', key: 'grip', m: top}, {name: 'Holder neck', key: 'neck', m: rest, loose: true}] : [{name: 'Holder', key: 'grip', m: body}] }

/* ---------- roller ---------- */
function motif(P, size) {
  if (P.rpat === 'dots') return circ(size / 2, 0, 0, 20);
  if (P.rpat === 'stars') return polyCS([polyStar(size / 2, size / 2 * .42)]);
  if (P.rpat === 'diamonds') return K(K(CS.square([size * .72, size * .72], true)).rotate(45));
  const a = art({...P, rot: P.rot}, size, P.mirror); return a }
function roller(P, notes) {
  const rc = P.rd / 2, rh = P.rh, L = P.rl, sleeve = P.rsplit === 'sleeve', out = [];
  const outerR = rc, solidCore = ext(circ(sleeve ? rc - P.sw : rc, 0, 0, 120), L);
  let skin;
  const gear = (tw) => { const n = Math.round(P.rn), pts = []; for (let i = 0; i < n; i++) { const a = i * TAU / n, w = TAU / n * .22; [[-w * 1.3, outerR - .02], [-w * .7, outerR + rh], [w * .7, outerR + rh], [w * 1.3, outerR - .02]].forEach(([da, r]) => pts.push([r * Math.cos(a + da), r * Math.sin(a + da)])) }
    return K(K(polyCS([pts]).extrude(L, Math.max(1, Math.ceil(Math.abs(tw) / 4)), tw)) ) };
  if (['ribs', 'spiral', 'knurl'].includes(P.rpat)) {
    const tw = P.rpat === 'ribs' ? 0 : P.rtwist;
    skin = P.rpat === 'knurl' ? K(gear(tw).intersect(gear(-tw))) : gear(tw);
    if (P.rpat === 'knurl') skin = U([skin, ext(circ(rc, 0, 0, 120), L)]) }
  else {
    const n = Math.round(P.rn), arc = TAU * rc / n; let size = Math.min(P.msz, arc * .92);
    if (size < P.msz - .01) notes.push(`The pattern would touch its neighbours round the roller. It is made ${size.toFixed(1)} mm wide.`);
    const mc = motif(P, size);
    if (!mc) { notes.push('No picture is loaded. Choose an SVG file for the roller.'); skin = ext(circ(rc, 0, 0, 120), L) }
    else {
      const bm = bbox(mc), mw = Math.max(bm.x1 - bm.x0, bm.y1 - bm.y0), embed = rc - Math.sqrt(Math.max(0, rc * rc - (mw * .71) ** 2)) + .5;
      const m3 = ext(mc, rh + embed, -embed);
      const pitchY = (bm.y1 - bm.y0) + P.rgap, usable = L - 2 * P.rend, rows = Math.max(1, Math.floor((usable + P.rgap) / pitchY));
      if (rows * n > 1500) notes.push('That is a lot of small parts. Use fewer repeats or a bigger motif.');
      const inst = [ext(circ(rc, 0, 0, 120), L)], y0 = L / 2 - (rows - 1) * pitchY / 2 - (bm.y0 + bm.y1) / 2;
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
        const th = (i + (P.rstag && r % 2 ? .5 : 0)) * TAU / n, c = Math.cos(th), s = Math.sin(th), z = y0 + r * pitchY;
        // local x runs along the surface, local y along the axis, local z points out
        inst.push(K(m3.transform([-s, c, 0, 0,  0, 0, 1, 0,  c, s, 0, 0,  rc * c, rc * s, z, 1]))) }
      skin = U(inst) } }
  let bore = ext(circ(P.rb / 2, 0, 0, 48), L + 2, -1);
  if (!sleeve) {
    out.push({name: 'Roller', key: 'pad', m: K(skin.subtract(bore))});
    notes.push(`Roller ${P.rd} mm wide and ${L} mm long with a ${P.rb} mm bore. It prints standing on one end, in soft TPU if you want to press patterns into clay or paint.`) }
  else {
    // sleeve: soft ring over a hard core. The core has a flange at one end and the bore for the axle.
    const sr = rc - P.sw, hole = ext(circ(sr + P.rfit, 0, 0, 120), L + 2, -1);
    out.push({name: 'Roller sleeve', key: 'pad', m: K(skin.subtract(hole))});
    const core = U([ext(circ(sr - .0, 0, 0, 120), L + 3), ext(circ(rc + 1.5, 0, 0, 120), 2.5, 0)]);
    out.push({name: 'Roller core', key: 'base', m: K(K(core.translate([0, 0, 0])).subtract(ext(circ(P.rb / 2, 0, 0, 48), L + 6, -1)))});
    notes.push(`The soft sleeve (${P.sw} mm wall) slides over the hard core with ${P.rfit} mm play and stops at the flange. Print the sleeve in TPU and the core in PLA or PETG.`);
    if (P.sw < 1.6) notes.push('A sleeve wall thinner than 1.6 mm may tear.') }
  if (P.handle) {
    const pin = P.rb - .3, armT = 6, gap = 1.2, wI = L + (sleeve ? 3 : 0) + 2 * gap, ay = P.rd / 2 + rh + 8, W = wI + 2 * armT, yt = 9, hl = 70, T = 8;
    const yoke = K(rrect(W, yt, 2).translate([0, yt / 2])), arms = [-1, 1].map(s => K(rrect(armT, ay + 6, 2.2).translate([s * (wI / 2 + armT / 2), yt + (ay + 6) / 2 - 2])));
    const rod = K(rrect(16, hl + 6, 5).translate([0, -hl / 2 + 3]));
    let fork = ext(cu([yoke, ...arms, rod]), T);
    // the axle holes go through the arms along x
    const hz = T / 2, hy = yt + ay - 2 + 0;
    fork = K(fork.subtract(cylX(pin / 2 + .15, W + 4, hy, hz)));
    out.push({name: 'Roller handle', key: 'grip', m: fork});
    const len = W + 2, pm = U([K(K(Manifold.cylinder(len, pin / 2, pin / 2, 40)).translate([0, 0, 3])), K(Manifold.cylinder(3, pin / 2 + 2.6, pin / 2 + 2.6, 40))]);
    out.push({name: 'Axle pin', key: 'grip', m: pm});
    notes.push(`Fork handle and a ${pin.toFixed(1)} mm axle pin through the roller. The pin has a head on one end. Glue a small cap on the other end, or add an E-clip groove later.`) }
  return out }

/* ---------- build ---------- */
function build(P) { try { return build2(P) } finally { free() } }
function build2(P) {
  const notes = [];
  let out = [];
  if (P.item === 'roller') out = roller(P, notes);
  else {
    const S = ['kit', 'pad', 'base'].includes(P.item) ? padShapes(P, notes) : null;
    if (P.item === 'kit' || P.item === 'holder') out.push(...holder(P, notes));
    if (S && (P.item === 'kit' || P.item === 'base')) { const b = base(P, S, notes); out.push({name: 'Stamp base', key: 'base', m: b.m}) }
    if (S && (P.item === 'kit' || P.item === 'pad')) {
      out.push({name: 'Stamp pad', key: 'pad', m: padSolid(P, S)});
      const bb = bbox(S.outline); notes.push(`Pad ${(bb.x1 - bb.x0).toFixed(0)} × ${(bb.y1 - bb.y0).toFixed(0)} mm, ${P.pt} mm plate and ${P.rh} mm raised pattern. Print it flat in TPU with the pattern up, slowly.`);
      if (P.mirror && P.ptype === 'svg') notes.push('The pattern is mirrored on the pad, so the print on paper reads the right way round.') } }
  const parts = out.map(q => { const bb = q.m.boundingBox(), W = bb.max[0] - bb.min[0], D = bb.max[1] - bb.min[1];
    if (W > P.bedX || D > P.bedY) notes.push(`${q.name} is ${W.toFixed(0)} × ${D.toFixed(0)} mm, bigger than the ${P.bedX} × ${P.bedY} mm bed.`);
    if (q.m.isEmpty()) return null;
    return {name: q.name, key: q.key, loose: q.loose, tris: tris(q.m), vol: q.m.volume(), bb, W, D, H: bb.max[2]} }).filter(Boolean);
  if (!parts.length) return {empty: true, notes: [...notes, 'Nothing is left. Try other sizes.']};
  notes.push('Nothing here is printed yet, so every size and play value is untested. Print a small test first.');
  const dims = parts.map(p => `${p.name} ${p.W.toFixed(0)} × ${p.D.toFixed(0)} × ${p.H.toFixed(0)} mm`).join(', ');
  return {empty: false, parts, notes, dims, vol: parts.reduce((a, p) => a + p.vol, 0)} }
return {build, parseSvg: CG.parseSvg};
};
}
