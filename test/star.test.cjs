// Builds many stars without a browser and checks that the folded parts do not
// run into each other and that every printed mesh is closed. Files land in test/out.
const fs = require('fs'), path = require('path');
const versions = process.versions; // the bundled Manifold must take its browser branch
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js');

// every edge of a closed mesh is used once in each direction
const openEdges = stl => {
  const d = new DataView(stl.buffer, stl.byteOffset, stl.byteLength), n = d.getUint32(80, true), E = new Map();
  for (let i = 0, o = 84; i < n; i++, o += 50) {
    const v = [12, 24, 36].map(k => [0, 4, 8].map(a => d.getFloat32(o + k + a, true) + 0).join());
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], f = a + '|' + b, r = b + '|' + a; if (E.get(r)) E.set(r, E.get(r) - 1); else E.set(f, (E.get(f) || 0) + 1); }
  }
  let c = 0; E.forEach(x => c += x); return c;
};

(async () => {
  const w = await loadManifold(), G = StarGeom(THREE, w), P0 = STAR_DEFAULTS, pre = STAR_PRESETS, retro = pre['Retro double'];
  const cases = {
    ...pre,
    'Front and back': {split: 'halves'}, 'Front and back, inside down': {split: 'halves', down: 'in', n: 7, wid: 40},
    'Front and back, layered': {...retro, split: 'halves'}, 'Layered, inside down': {...retro, down: 'in'},
    'Three points': {n: 3, wid: 80}, 'Sixteen points': {n: 16, wid: 26}, 'Blunt': {sharp: 30}, 'Bulging arms': {curve: -60},
    'Opening in the back': {back: 40, n: 6, up: 'gap'}, 'Thick': {t: 2, hinge: .6},
    'Short half-round strips': {stripRound: 40, stripL: 60, n: 7, wid: 40},
    ...Object.fromEntries(['leaf', 'diamond', 'waves', 'straight'].map(s => ['Strips: ' + s, {stripShape: s}])),
    ...Object.fromEntries(Object.entries(pre).map(([k, v]) => ['Full 3D: ' + k, {...v, mode: 'solid'}])),
    'Full 3D, whole': {mode: 'solid', part: 'whole'}, 'Full 3D, filled': {mode: 'solid', fill: 'solid', sharp: 40},
  };
  const dir = path.join(__dirname, 'out'); fs.mkdirSync(dir, {recursive: true});
  let bad = 0;
  for (const [name, change] of Object.entries(cases)) {
    const P = {...P0, ...change}, why = []; let info = '';
    try {
      const R = G.build(P); let worst = 0;
      if (P.mode === 'flat') {
        const B = [], solid = (a, m) => { const g = new w.Mesh({numProp: 3, vertProperties: a.slice(), triVerts: new Uint32Array(a.length / 3).map((_, i) => i)}); g.merge(); return new w.Manifold(g).transform(m.elements); };
        for (const p of R.pieces) { const W = []; p.nodes.forEach((n, j) => { W[j] = n.parent < 0 ? p.rootT.clone() : W[n.parent].clone().multiply(n.at(1)); if (p.bodies[j].length) B.push(solid(p.bodies[j], W[j])); }); }
        const bb = B.map(b => b.boundingBox());
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
          if ([0, 1, 2].some(a => bb[i].max[a] < bb[j].min[a] || bb[j].max[a] < bb[i].min[a])) continue;
          const x = B[i].intersect(B[j]); worst = Math.max(worst, x.volume()); x.delete();
        }
        if (worst > (P.curve ? 1 : .01)) why.push(`parts overlap by ${worst.toFixed(2)} mm3`); // curved arms are made of flat facets and touch slightly
        if (!(R.foldErr < 1e-6)) why.push('folds do not close');
      }
      for (let i = 0; i < R.plates; i++) {
        const parts = G.plateParts(R, i), id = name.replace(/[^\w]+/g, '-') + '-' + (i + 1), stl = G.stl(parts), open = openEdges(stl);
        if (open) why.push(`plate ${i + 1} has ${open} open edges`);
        fs.writeFileSync(path.join(dir, id + '.stl'), stl); fs.writeFileSync(path.join(dir, id + '.step'), G.step(parts, name)); fs.writeFileSync(path.join(dir, id + '.3mf'), G.mf3(parts, [P.bedX, P.bedY]));
      }
      info = `${R.pieces.length} parts, ${R.plates} plates`;
    } catch (e) { why.push(e.stack || String(e)); }
    if (why.length) bad++;
    console.log(why.length ? 'FAIL' : 'ok  ', name, '-', why.join('; ') || info);
  }
  console.log(bad ? `${bad} failed` : 'All stars passed'); process.exit(bad ? 1 : 0);
})();
