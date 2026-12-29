/* Crafting tools geometry: small helpers for bead work. Picking trays (ridged, or plain with a pouring corner), a bead organizer with a lid,
   and a handle with a spoon at one end and a holder for your own needle at the other.
   Every part lies flat with z = 0 at the underside, so it prints as shown. Sizes follow the bead size.
   The defaults and tables are plain JavaScript and also run in Node. */
{
globalThis.CRAFT_BEADS = {
  mini: {bd: 2.5, bh: 2.5},   // mini beads, 2.6 mm between pegs
  midi: {bd: 5, bh: 5}};

/* nut sizes for the set screw in the needle holder: [across flats, thickness, hole for the screw] in mm */
globalThis.CRAFT_NUTS = {M2: [4, 1.6, 2.2], 'M2.5': [5, 2, 2.7], M3: [5.5, 2.4, 3.2]};

globalThis.CRAFT_DEFAULTS = () => ({
  item: 'tray', bead: 'mini', ...CRAFT_BEADS.mini, play: .3,         // what to make; bead size; bead width and height; room round a bead
  // tray
  tstyle: 'ridged', n: 14, tl: 50, ridge: .9, tfl: 1.2, twall: 1.6, wh: 3, cr: 4,      // grooves, length, ridge between grooves, floor, wall, wall above the ridges, corner rounding
  pw: 60, pdp: 55, ph: 7, spout: 16,                                  // plain tray: width, depth, height, size of the pouring corner
  // organizer
  rows: 10, cols: 14, orib: .8, oridge: 1.0, ofl: 1.2, owall: 1.6, lt: 1.4, lc: .25,    // rows (one colour each), beads per row, rib between beads, ridge between rows, floor, wall, lid thickness, lid play
  // needle tool
  len: 150, w: 12, wend: 8, th: 6, endA: 'spoon', endB: 'needle',        // total length, width in the middle, width at the ends, thickness, what is at each end
  nd: 1, nd2: .6, nfit: .05, bore: 20, hold: 'glue', screw: 'M2',        // needle width at the end B and at the end A, play round the needle, depth of the hole, how it is held, screw size
  bl: 24, bw: 17, bdp: 5, bwall: 1.2,                                    // spoon: length, width, depth, wall
  layer: .2, bedX: 256, bedY: 256,
  plate_c: {name: 'Rose', hex: '#e8869a', finish: 'matte'}});

const TAU = Math.PI * 2;

globalThis.CraftGeom = (THREE, wasm, tris) => {
const {Manifold, CrossSection: CS} = wasm;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const rrect = (w, d, r) => { r = Math.max(.01, Math.min(r, w / 2 - .01, d / 2 - .01)); return K(K(CS.square([w - 2 * r, d - 2 * r], true)).offset(r, 'Round', 2, 24)) };
const box = (x0, x1, y0, y1, z0, z1) => K(K(Manifold.cube([x1 - x0, y1 - y0, z1 - z0])).translate([x0, y0, z0]));
const U = a => K(a.length > 1 ? Manifold.union(a) : a[0]);
const cylY = (r, len, x, y, z) => K(K(K(Manifold.cylinder(len, r, r, 28)).rotate([-90, 0, 0])).translate([x, y, z]));    // along +y
const cylX = (r, len, x, y, z) => K(K(K(Manifold.cylinder(len, r, r, 28)).rotate([0, 90, 0])).translate([x, y, z]));     // along +x
const circ = (r, x, y) => K(K(CS.circle(r, 32)).translate([x, y]));

/* one U shaped groove for a bead lying on its side: a round bottom with straight sides */
const groove = (r, x, y0, y1, zc, top) => U([cylY(r, y1 - y0, x, y0, zc), box(x - r, x + r, y0, y1, zc, top)]);

function tray(P, notes) {
  const gw = P.bd + P.play, r = gw / 2, fl = P.tfl, sr = .3 * P.bd;
  if (P.tstyle === 'plain') {
    const tw = P.pw, tl = P.pdp, th = P.ph, sp = Math.min(P.spout, tw / 2, tl / 2), w = P.twall;
    const outer = K(K(rrect(tw, tl, P.cr)).extrude(th)), cav = K(K(K(rrect(tw - 2 * w, tl - 2 * w, Math.max(.6, P.cr - w))).extrude(th)).translate([0, 0, fl]));
    const spout = K(K(K(CS.circle(sp, 48)).translate([tw / 2, -tl / 2])).extrude(th)), cutS = K(spout.translate([0, 0, fl]));
    const m = K(K(outer.subtract(cav)).subtract(cutS)).translate([0, tl / 2, 0]);
    notes.push(`Plain tray ${tw} × ${tl} mm. The pouring corner is ${sp.toFixed(0)} mm wide and cut down to the floor. Pour the beads into a jar, or hold the tray over a board.`);
    return {name: 'Picking tray', m: K(m)} }
  const n = P.n, iw = n * gw + (n - 1) * P.ridge, tw = iw + 2 * P.twall, tl = P.tl, H = fl + r + sr, TH = H + P.wh;
  const outer = K(K(K(rrect(tw, tl, P.cr)).translate([0, tl / 2])).extrude(TH)), cav = box(-iw / 2, iw / 2, -1, tl - P.twall, H, TH + 1);
  const cuts = [];
  for (let i = 0; i < n; i++) cuts.push(groove(r, -iw / 2 + r + i * (gw + P.ridge), -1, tl - P.twall, fl + r, H + .01));
  const m = K(K(outer.subtract(cav)).subtract(U(cuts)));
  notes.push(`Ridged tray: ${n} grooves, each ${gw.toFixed(2)} mm wide for a ${P.bd} mm bead, so the beads line up in single file. The front is open: tip the tray and the beads roll out.`);
  if (P.ridge < .6) notes.push('A ridge thinner than 0.6 mm is only one or two lines of plastic. Make it wider.');
  return {name: 'Picking tray', m, wide: tw} }

function organizer(P, notes) {
  const gw = P.bd + P.play, r = gw / 2, cp = P.bh + P.play, R = P.rows, C = P.cols, rib = P.orib, fl = P.ofl, w = P.owall, sr = .3 * P.bd;
  const iw = R * gw + (R - 1) * P.oridge, il = C * cp + (C - 1) * rib, H = fl + r + sr, top = Math.max(H, fl + gw) + 1.6, ow = iw + 2 * w, ol = il + 2 * w;
  const outer = K(K(K(rrect(ow, ol, 3)).translate([0, ol / 2])).extrude(top)), cav = box(-iw / 2, iw / 2, w, w + il, H, top + 1), cuts = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) cuts.push(groove(r, -iw / 2 + r + i * (gw + P.oridge), w + j * (cp + rib), w + j * (cp + rib) + cp, fl + r, H + .01));
  const base = K(K(outer.subtract(cav)).subtract(U(cuts)));
  const lc = P.lc, lipH = Math.max(.6, Math.min(1.2, top - H - .3));
  const plate = K(K(K(rrect(ow, ol, 3)).translate([0, ol / 2])).extrude(P.lt)), lip = K(K(K(rrect(iw - 2 * lc, il - 2 * lc, 1)).translate([0, ol / 2])).extrude(lipH + .02)), lipUp = K(lip.translate([0, 0, P.lt - .02]));
  const notch = K(K(K(CS.circle(5, 32)).translate([0, 0])).extrude(P.lt + 3));
  const lid = K(K(Manifold.union([plate, lipUp])).subtract(K(notch.translate([0, 0, -1]))));
  notes.push(`Organizer: ${R} rows (one colour each) of ${C} beads. Each bead sits in its own pocket. The lid plugs into the box with ${lc} mm play and prints flat, plug up. The thumb notch at the front edge opens it.`);
  if (P.orib < .6) notes.push('A rib thinner than 0.6 mm between the beads is fragile. Make it wider.');
  return [{name: 'Organizer box', m: base}, {name: 'Organizer lid', m: lid}] }

/* a handle with a spoon at one end and a holder for a needle at the other (or two needles, or two spoons) */
function needle(P, notes) {
  const nutD = CRAFT_NUTS[P.screw] || CRAFT_NUTS.M2, ends = [P.endA, P.endB], nds = [P.nd2, P.nd];
  const needs = e => ends[e] === 'needle', clamp = e => needs(e) && P.hold === 'screw';
  // thickness: enough round the needle, and for the nut above it when a set screw holds the needle
  let T = P.th, W = P.wend;
  for (let e = 0; e < 2; e++) if (needs(e)) { T = Math.max(T, nds[e] + 3); if (clamp(e)) { T = Math.max(T, nds[e] + 2 + 2 * nutD[1]); W = Math.max(W, nutD[0] + 2.4) } }
  if (T > P.th + .01) notes.push(`The handle is made ${T.toFixed(1)} mm thick so there is plastic all round the needle${P.hold === 'screw' ? ' and room for the nut' : ''}.`);
  if (W > P.wend + .01) notes.push(`The handle ends are made ${W.toFixed(1)} mm wide to hold the nut.`);
  const L = P.len, mid = Math.max(P.w, W);
  const bowl = ends.includes('spoon'), halfB = P.bl / 2;
  // the bar: round ends, wider in the middle
  const c0 = ends[0] === 'spoon' ? halfB : W / 2, c1 = L - (ends[1] === 'spoon' ? halfB : W / 2), neck = W / 2, rm = mid / 2;
  const pc = (x, r) => circ(r, x, 0), xm = (c0 + c1) / 2;
  const bar2 = K(CS.compose([K(CS.hull([pc(c0, neck), pc(xm - (c1 - c0) * .1, rm)])), K(CS.hull([pc(xm - (c1 - c0) * .1, rm), pc(xm + (c1 - c0) * .1, rm)])), K(CS.hull([pc(xm + (c1 - c0) * .1, rm), pc(c1, neck)]))]));
  let m = K(K(bar2).extrude(T));
  if (c1 - c0 < 20) notes.push('The handle is very short. Make it longer.');
  // spoons
  const parts = [m], cav = [];
  const spoon = x0 => { // x0: where the far tip of the spoon is, direction is set by the sign
    const a = P.bl / 2, b = P.bw / 2, c = Math.max(P.bdp, T), cx = x0;
    const sph = K(Manifold.sphere(1, 48)), outer = K(K(K(sph.scale([a, b, c])).translate([cx, 0, c])).intersect(box(cx - a - 1, cx + a + 1, -b - 1, b + 1, 0, c)));
    const inner = K(K(K(sph.scale([Math.max(.5, a - P.bwall), Math.max(.5, b - P.bwall), Math.max(.4, c - P.bwall)])).translate([cx, 0, c])).intersect(box(cx - a, cx + a, -b, b, 0, c + 1)));
    const lift = K(K(K(CS.circle(1, 48)).scale([Math.max(.5, a - P.bwall), Math.max(.5, b - P.bwall)])).translate([cx, 0]));
    return {outer, inner, over: K(K(lift.extrude(T + 2)).translate([0, 0, c - .01]))} };
  const sp = [];
  if (ends[0] === 'spoon') sp.push(spoon(halfB));
  if (ends[1] === 'spoon') sp.push(spoon(L - halfB));
  sp.forEach(s => { parts.push(s.outer) });
  m = U(parts);
  sp.forEach(s => { m = K(K(m.subtract(s.inner)).subtract(s.over)) });
  if (sp.length) { if (P.bdp < T) notes.push(`The spoon is ${Math.max(P.bdp, T).toFixed(1)} mm deep, as thick as the handle.`); if (P.bw < 12) notes.push('A spoon narrower than 12 mm is hard to scoop with.') }
  // needle holders
  const holes = [];
  for (let e = 0; e < 2; e++) if (needs(e)) {
    const rn = (nds[e] + P.nfit) / 2, depth = Math.min(P.bore, (c1 - c0) / 3 + (e ? W / 2 : W / 2)), z = T / 2;
    const len = depth + 1, c = cylX(rn, len, e ? L - depth : -1, 0, z);
    holes.push(c);
    if (clamp(e)) { // a nut pocket in the top face and a hole down to the needle: a screw pressed on the needle holds it
      const px = e ? L - Math.min(depth * .5, 10) : Math.min(depth * .5, 10), rr = nutD[0] / 2 / Math.cos(Math.PI / 6) + .1, zp = T - nutD[1];
      holes.push(K(K(K(CS.ofPolygons([[...Array(6)].map((_, i) => [rr * Math.cos(i * TAU / 6), rr * Math.sin(i * TAU / 6)])])).extrude(nutD[1] + 1)).translate([px, 0, zp])));
      holes.push(K(K(Manifold.cylinder(zp - z + .2, nutD[2] / 2, nutD[2] / 2, 20)).translate([px, 0, z])));
      if (zp - (z + rn) < .8) notes.push('There is very little plastic between the nut and the needle. Make the handle thicker.') }
    if (depth < 8) notes.push('The needle hole is shallow. A needle held less than 8 mm deep will wobble.');
    if (rn * 2 >= W - 1.6) notes.push('The needle is wide for this handle end. Make the end wider.') }
  if (holes.length) m = K(m.subtract(U(holes)));
  notes.push(`Handle ${L} mm long, ${T.toFixed(1)} mm thick, printed flat. A needle in the end sticks out beyond this length. Press the needle in with a drop of glue${P.hold === 'screw' ? ', or tighten the set screw on it' : ''}.`);
  return {name: 'Needle tool', m} }

function build(P) { try { return build2(P) } finally { free() } }
function build2(P) {
  const notes = [];
  let out;
  if (P.item === 'tray') { const t = tray(P, notes); out = [t] }
  else if (P.item === 'organizer') out = organizer(P, notes);
  else out = [needle(P, notes)];
  const parts = out.map(q => { const bb = q.m.boundingBox(), W = bb.max[0] - bb.min[0], D = bb.max[1] - bb.min[1];
    if (W > P.bedX || D > P.bedY) notes.push(`${q.name} is ${W.toFixed(0)} × ${D.toFixed(0)} mm, bigger than the ${P.bedX} × ${P.bedY} mm bed.`);
    if (q.m.isEmpty()) return null;
    return {name: q.name, tris: tris(q.m), vol: q.m.volume(), bb, W, D, H: bb.max[2]} }).filter(Boolean);
  if (!parts.length) return {empty: true, notes: [...notes, 'Nothing is left. Try other sizes.']};
  notes.push('Nothing here is printed yet, so the sizes and play are untested. Print a small test first.');
  const dims = parts.map(p => `${p.name} ${p.W.toFixed(0)} × ${p.D.toFixed(0)} × ${p.H.toFixed(0)} mm`).join(', ');
  return {empty: false, parts, notes, dims, vol: parts.reduce((a, p) => a + p.vol, 0)} }
return {build};
};
}
