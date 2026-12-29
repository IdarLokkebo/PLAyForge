// Builds the crafting tools without a browser: every printed part must be a closed solid sitting on the plate,
// the grooves must follow the bead size, and the needle hole must follow the needle.
const versions = process.versions;
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js'); require('../js/craft-geom.js');
const only = process.argv[2];
(async () => {
  const w = await loadManifold(), SG = StarGeom(THREE, w), G = CraftGeom(THREE, w, SG.getTris);
  let fails = 0, n = 0;
  const closed = t => { try { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m), v = s.volume(), bb = s.boundingBox(); s.delete(); return {v, bb} } catch (e) { return null } };
  const run = (name, o, want = {}) => { if (only && !name.includes(only)) return; n++;
    const P = {...CRAFT_DEFAULTS(), ...o}, t0 = Date.now(), X = G.build(P), why = [];
    if (X.empty) why.push('empty: ' + X.notes.join(' '));
    else {
      if (want.parts && X.parts.length !== want.parts) why.push(`parts ${X.parts.length}, wanted ${want.parts}`);
      for (const p of X.parts) { const c = closed(p.tris); if (!c) why.push(p.name + ' is not a closed solid'); else { if (c.v <= 0) why.push(p.name + ' has no volume'); if (Math.abs(c.bb.min[2]) > 1e-3) why.push(p.name + ' is not on the plate') } }
      if (want.warn && !X.notes.some(q => want.warn.test(q))) why.push('missing note ' + want.warn);
      if (want.wide) { const W = X.parts[0].W; if (Math.abs(W - want.wide) > .05) why.push(`width ${W.toFixed(2)}, wanted ${want.wide}`) } }
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (${Date.now() - t0} ms${X.dims ? ', ' + X.dims : ''})`) };
  for (const bead of ['mini', 'midi']) {
    const B = CRAFT_BEADS[bead], o = {bead, ...B};
    run(`ridged tray, ${bead}`, {...o, item: 'tray', tstyle: 'ridged'}, {parts: 1});
    run(`plain tray, ${bead}`, {...o, item: 'tray', tstyle: 'plain'}, {parts: 1});
    run(`organizer, ${bead}`, {...o, item: 'organizer', cols: 8}, {parts: 2}) }
  // 14 grooves of 2.5 + .3 mm and 13 ridges of .9 mm, with 1.6 mm walls
  run('ridged tray width follows the bead size', {item: 'tray', n: 14}, {wide: 14 * 2.8 + 13 * .9 + 3.2});
  run('ridged tray width, midi', {item: 'tray', n: 8, bd: 5, bh: 5}, {wide: 8 * 5.3 + 7 * .9 + 3.2});
  for (const [a, b] of [['spoon', 'needle'], ['needle', 'needle'], ['spoon', 'spoon'], ['needle', 'plain'], ['plain', 'plain']]) for (const hold of ['glue', 'screw'])
    run(`needle tool ${a} + ${b}, ${hold}`, {item: 'needle', endA: a, endB: b, hold}, {parts: 1});
  run('thick needle makes the handle thicker', {item: 'needle', nd: 2.5, hold: 'screw', screw: 'M3'}, {warn: /thick so there is plastic/});
  run('short needle hole warns', {item: 'needle', bore: 5}, {warn: /shallow/});
  run('big tray warns about the bed', {item: 'tray', tl: 300, bedY: 256}, {warn: /bigger than the/});
  console.log(fails ? `${fails} of ${n} failed` : `All ${n} crafting checks passed`); process.exit(fails ? 1 : 0)
})();
