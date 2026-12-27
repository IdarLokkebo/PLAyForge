/* Case maker geometry: a standing display case with glass on four sides.
   A plinth (base) and a lid, both with a groove the glass panes stand in. The panes are bought; the page lists their sizes.
   The case stands with its base at z = 0, the width is x, the depth is y. */
globalThis.CASE_DEFAULTS = () => ({
  iw: 120, id: 80, ih: 150,             // the space inside the glass: width, depth and the height between base and lid
  gt: 3, clr: .4, rim: 9, gd: 8,        // glass thickness, play round the glass, wall outside the groove, groove depth
  bh: 20, lh: 14, cr: 5,                // plinth height, lid height, rounded corners
  label: true, labW: 60, labH: 9,       // a recess in the front of the plinth for a name plate or a paper label
  cable: false, cableD: 8,              // a hole in the back of the plinth, into the case, for an LED strip cable
  material: 'pla', layer: .2, colors: [{name: 'Charcoal', hex: '#3a3d44', finish: 'matte'}],
  bedX: 256, bedY: 256});

globalThis.CASE_MATERIALS = {pla: ['PLA', 50], petg: ['PETG', 70], asa: ['ASA or ABS', 90]};

globalThis.CaseGeom = (THREE, wasm, tris) => {
const {Manifold, CrossSection: CS} = wasm;
let pool = [];
const K = m => (pool.push(m), m);
const free = () => { pool.forEach(m => { try { m.delete() } catch (e) {} }); pool = [] };
const rrect = (w, d, r) => { r = Math.max(.01, Math.min(r, w / 2 - .01, d / 2 - .01)); return K(K(CS.square([w - 2 * r, d - 2 * r], true)).offset(r, 'Round', 2, 28)) };
const slab = (cs, h, z = 0) => K(K(cs.extrude(h)).translate([0, 0, z]));
const ring = (w0, d0, w1, d1) => K(K(CS.square([w0, d0], true)).subtract(K(CS.square([w1, d1], true))));
const MATS = CASE_MATERIALS;

function build(P) { try { return build2(P) } finally { free() } }
function build2(P) {
  const notes = [], c = P.clr, t = P.gt, gw = t + 2 * c, gd = P.gd;
  // the groove is a rectangular ring; the glass runs through its middle
  const gOutW = P.iw + 2 * t + 2 * c, gOutD = P.id + 2 * t + 2 * c, gInW = P.iw - 2 * c, gInD = P.id - 2 * c;
  const OW = gOutW + 2 * P.rim, OD = gOutD + 2 * P.rim, r = Math.min(P.cr, OW / 2 - 1, OD / 2 - 1);
  if (P.iw - 2 * c < 10 || P.id - 2 * c < 10) return {empty: true, notes: ['The case is too small. Make it wider or deeper.']};
  if (P.rim < 4) notes.push('The wall outside the groove is thin. 6 mm or more is stronger.');
  if (gd < 4) notes.push('A shallow groove holds the glass poorly. 6 to 10 mm is better.');
  if (P.bh < gd + 3) notes.push(`The plinth is only ${P.bh} mm high, so the groove leaves a thin floor. Make it at least ${gd + 3} mm.`);
  if (P.lh < gd + 3) notes.push(`The lid is only ${P.lh} mm high, so the groove leaves a thin roof. Make it at least ${gd + 3} mm.`);
  const bh = Math.max(P.bh, gd + 1.2), lh = Math.max(P.lh, gd + 1.2), z0 = bh, z1 = bh + P.ih;

  /* the plinth: groove from the top */
  let base = slab(rrect(OW, OD, r), bh);
  base = K(base.subtract(slab(ring(gOutW, gOutD, gInW, gInD), gd + 1, bh - gd)));
  if (P.label) { const lw = Math.min(P.labW, OW - 2 * r - 6), hh = Math.min(P.labH, bh - 6);
    if (hh >= 4 && lw >= 10) base = K(base.subtract(K(K(Manifold.cube([lw, 2.6, hh], true)).translate([0, -OD / 2 + .3, bh / 2]))));
    else notes.push('There is no room for a label recess on the plinth. Make it higher.') }
  if (P.cable) { const d = P.cableD, zc = 1.2 + d / 2;
    if (d + 2.4 > bh - gd) notes.push(`The plinth is too low for the cable hole under the groove. Make it at least ${Math.ceil(d + 2.4 + gd)} mm high, or the hole smaller.`);
    else { const yv = P.id / 2 - d / 2 - 2; // a tunnel from the back under the groove, then a hole up into the case
      base = K(base.subtract(K(K(Manifold.cylinder(OD / 2 - yv + 2, d / 2, d / 2, 32, false)).rotate([-90, 0, 0]).translate([0, yv, zc]))));
      base = K(base.subtract(K(K(Manifold.cylinder(bh - zc + 1, d / 2, d / 2, 32, false)).translate([0, yv, zc])))) } }

  /* the lid: groove from underneath */
  let lid = slab(rrect(OW, OD, r), lh, z1);
  lid = K(lid.subtract(slab(ring(gOutW, gOutD, gInW, gInD), gd + 1, z1 - 1)));
  if (lid.isEmpty() || base.isEmpty()) return {empty: true, notes: ['Nothing is left of the case. Try other sizes.']};

  /* the glass: front and back run full width, the sides fit between them */
  const gh = P.ih + 2 * gd - 1, gz = bh - gd + .5, gw0 = P.iw + 2 * t, glass = [
    {name: 'Front and back', n: 2, w: gw0, h: gh, min: [-gw0 / 2, -P.id / 2 - t, gz], max: [gw0 / 2, -P.id / 2, gz + gh]},
    {name: 'Left and right', n: 2, w: P.id, h: gh, min: [-P.iw / 2 - t, -P.id / 2, gz], max: [-P.iw / 2, P.id / 2, gz + gh]}];
  const gl = [];
  for (const g of glass) { gl.push({min: g.min, max: g.max}); gl.push({min: [-g.max[0], -g.max[1], g.min[2]], max: [-g.min[0], -g.min[1], g.max[2]]}) }

  /* what is sent to the printer: the lid turned over (groove up), beside the plinth */
  const lidFlip = K(K(lid.rotate([180, 0, 0])).translate([0, 0, z1 + lh])), bb = lidFlip.boundingBox();
  const side = OW * 2 + 12 <= P.bedX - 2, off = side ? OW + 12 : OD + 12, lp = K(lidFlip.translate(side ? [off, 0, -bb.min[2]] : [0, off, -bb.min[2]]));
  const plateW = side ? OW * 2 + 12 : OW, plateD = side ? OD : OD * 2 + 12;
  if (plateW > P.bedX - 2 || plateD > P.bedY - 2) notes.push(`The plinth and lid are ${Math.ceil(OW)} × ${Math.ceil(OD)} mm each, too big for the bed together. Print them on separate plates, or make the case smaller.`);
  if (Math.max(OW, OD) > Math.max(P.bedX, P.bedY) - 2 || Math.min(OW, OD) > Math.min(P.bedX, P.bedY) - 2) notes.push('The plinth is larger than the bed. Make the case smaller.');
  const printed = K(Manifold.compose([base, lp])), shown = K(base.add(lid));
  const mat = MATS[P.material] || MATS.pla;
  notes.push(`Order glass or clear acrylic: 2 panes of ${(P.iw + 2 * t).toFixed(1)} × ${gh.toFixed(1)} mm and 2 panes of ${P.id.toFixed(1)} × ${gh.toFixed(1)} mm, ${t} mm thick. Check them against the case before you order.`);
  notes.push(`The groove is ${gw.toFixed(1)} mm wide for ${t} mm glass, ${gd} mm deep in both the plinth and the lid. The lid rests on the glass, which is ${P.ih} mm clear inside.`);
  notes.push('Print the plinth as it is and the lid upside down (groove up), as laid out on the plate. Neither needs supports.');
  notes.push(`Printed plastic is not food safe. Keep a case with LED lights ${mat[1]} °C or cooler (${mat[0]}). Untested in plastic.`);

  const top = K(shown.project()), sideV = K(K(shown.rotate([-90, 0, 0])).project());
  const sec = K(K(shown.rotate([90, 0, 0])).slice(0)), db = shown.boundingBox(), pb = printed.boundingBox();
  const secGlass = [{x0: -P.iw / 2 - t, x1: -P.iw / 2, z0: gz, z1: gz + gh}, {x0: P.iw / 2, x1: P.iw / 2 + t, z0: gz, z1: gz + gh}];
  const sideGlass = [{x0: -gw0 / 2, x1: gw0 / 2, z0: gz, z1: gz + gh}], topGlass = gl.map(g => ({x0: g.min[0], x1: g.max[0], y0: g.min[1], y1: g.max[1]}));
  return {empty: false, notes, sideGlass, topGlass, tris: tris(shown), print: tris(printed), vol: base.volume() + lid.volume(), W: OW, D: OD, hgt: bh + P.ih + lh, glass: gl, glassSizes: glass,
    bb: {min: db.min, max: db.max}, pbb: {min: pb.min, max: pb.max}, top: top.toPolygons(), side: sideV.toPolygons(), sec: sec.toPolygons(), secGlass,
    parts: [{name: 'Plinth', key: 'base'}, {name: 'Lid', key: 'lid'}]} }
return {build, free};
};
