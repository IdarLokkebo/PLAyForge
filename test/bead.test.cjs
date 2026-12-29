// Builds bead boards and stencils without a browser: every printed part must be a closed solid, the colour counts must add up,
// the stencils must cut the right holes, and the PLA warning must show.
const versions = process.versions;
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js'); require('../js/bead-geom.js');
const only = process.argv[2];
(async () => {
  const w = await loadManifold(), SG = StarGeom(THREE, w), G = BeadGeom(THREE, w, SG.getTris);
  let fails = 0, n = 0;
  const closed = t => { try { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m), v = s.volume(), bb = s.boundingBox(); s.delete(); return {v, bb} } catch (e) { return null } };
  const run = (name, o, want = {}) => { if (only && !name.includes(only)) return; n++;
    const P = {...BEAD_DEFAULTS(), ...o}, t0 = Date.now(), X = G.build(P), why = [];
    if (X.empty) why.push('empty: ' + X.notes.join(' '));
    else {
      const used = X.counts.map((k, c) => k && c ? c : -1).filter(c => c >= 0), parts = [['board', X.board], ['stencil all', G.stencil(P, 0)], ...used.map(c => ['stencil ' + c, G.stencil(P, c)])];
      for (const [pn, t] of parts) { const c = closed(t); if (!c) why.push(pn + ' is not a closed solid'); else { if (c.v <= 0) why.push(pn + ' has no volume'); if (Math.abs(c.bb.min[2]) > 1e-3) why.push(pn + ' is not on the plate') } }
      const sum = X.counts.slice(1).reduce((a, b) => a + b, 0); if (sum !== X.beads) why.push(`colours add to ${sum}, beads ${X.beads}`);
      if (want.pegs && X.pegs.length !== want.pegs) why.push(`pegs ${X.pegs.length}, wanted ${want.pegs}`);
      if (want.shape && X.pegs.some(q => q.c === 0)) why.push('a peg without a bead in a cut-to-shape board');
      if (!X.notes.some(q => /PLA/.test(q))) why.push('no heat note');
      if (want.warn && !X.notes.some(q => want.warn.test(q))) why.push('missing warning ' + want.warn);
      if (X.beads < 20) why.push('too few beads: ' + X.beads) }
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (${Date.now() - t0} ms${X.pegs ? ', ' + X.pegs.length + ' pegs, ' + X.beads + ' beads' : ''})`) };
  for (const pattern of ['front', 'front2', 'side', 'bud']) for (const grid of ['square', 'offset', 'circular']) for (const outline of ['box', 'round', 'hex', 'star', 'shape'])
    run(`${pattern} ${grid} ${outline}`, {pattern, grid, outline, n: 24}, {shape: outline === 'shape'});
  run('six pointed star', {outline: 'star', points: 6, n: 24});
  run('star set by hand', {outline: 'star', size: 'set', rings: 16, n: 20, grid: 'offset'});
  run('midi beads', {...BEAD_SIZES.midi, bead: 'midi', n: 20});
  run('mirror', {mirror: true, n: 24});
  run('square box set by hand, exact pegs', {size: 'set', bx: 29, by: 29, n: 24}, {pegs: 841});
  run('round set by hand', {size: 'set', outline: 'round', rings: 12, n: 20});
  run('pattern bigger than the board', {size: 'set', bx: 14, by: 14, n: 30, material: 'pla'}, {warn: /cut off/});
  run('PLA warns', {material: 'pla'}, {warn: /softens at about 55/});
  run('big pattern', {n: 70, bedX: 100, bedY: 100}, {warn: /bed/});
  { const D = BEAD_DEFAULTS(), want = [['front', 16, 16], ['front', 22, 24], ['front', 30, 32], ['front', 40, 0], ['side', 12, 16], ['side', 24, 24], ['side', 36, 0]];
    for (const [pattern, k, mapN] of want) { n++; const L = beadLayout({...D, pattern, n: k, grid: 'square', outline: 'shape', size: 'fit', margin: 0});
      if ((L.mapN || 0) !== mapN || (mapN && L.counts[0] < 0)) { fails++; console.log(`FAIL ${pattern} ${k} across should use the ${mapN || 'formula'} map, got ${L.mapN}`) } else console.log(`ok   ${pattern} ${k} across uses ${mapN ? 'the ' + mapN + ' map' : 'the formula'}`) }
    for (const [name, L] of Object.entries(BEAD_MAPS)) for (const m of L) { n++; const bad = m.some(r => r.length !== m[0].length || /[^.1-8]/.test(r)); if (bad) { fails++; console.log('FAIL map ' + name + ' ' + m[0].length + ' has a bad row') } else console.log(`ok   map ${name} ${m[0].length}×${m.length} is well formed`) } }
  const big = G.build({...BEAD_DEFAULTS(), n: 90, margin: 6}); n++; if (!big.empty) { fails++; console.log('FAIL too many pegs should be refused') } else console.log('ok   too many pegs are refused');
  console.log(fails ? `${fails} of ${n} failed` : `All ${n} bead checks passed`); process.exit(fails ? 1 : 0)
})();
