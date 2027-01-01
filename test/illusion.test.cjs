// Builds the illusion tool without a browser: every printed part must be a closed solid sitting on the plate,
// pieces must fit the bed, colours must follow the colour limit, and the paper grids must have colours.
const versions = process.versions;
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js'); require('../js/illusion-geom.js');
const only = process.argv[2];
(async () => {
  const w = await loadManifold(); let fails = 0, n = 0;
  // A grid solid can touch itself along an edge (two cells meeting at a corner), so the check is that every edge is walked once each way,
  // which is what makes the part watertight, and that the volume from the faces matches the estimate.
  const closed = t => { const key = (a, b) => a + '|' + b, E = new Map(), vk = i => `${t[i].toFixed(3)},${t[i + 1].toFixed(3)},${t[i + 2].toFixed(3)}`; let v = 0, zmin = 1e9;
    for (let i = 0; i < t.length; i += 9) { const a = vk(i), b = vk(i + 3), c = vk(i + 6); for (const [x, y] of [[a, b], [b, c], [c, a]]) { E.set(key(x, y), (E.get(key(x, y)) || 0) + 1) }
      v += (t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6])) / 6; zmin = Math.min(zmin, t[i + 2], t[i + 5], t[i + 8]) }
    for (const [k, c] of E) { const [x, y] = k.split('|'); if (E.get(key(y, x)) !== c) return null }
    return {v, bb: {min: {z: zmin}}} };
  const D = ILLU_DEFAULTS();
  const run = (name, o, want = {}) => { if (only && !name.includes(only)) return; n++;
    const P = {...D, ...o}, t0 = Date.now(), X = IlluGeom.build(P), why = [];
    if (X.empty) why.push('empty: ' + X.notes.join(' '));
    else if (P.target === 'paper') { if (!X.pages) why.push('no page count'); if (X.items.some(it => !it.slot.some(s => s !== 255))) why.push('an item has no colour cells') }
    else {
      if (want.pieces && X.pieces.length !== want.pieces) why.push(`pieces ${X.pieces.length}, wanted ${want.pieces}`);
      for (const p of X.pieces) {
        if (p.w > P.bedX + .5 || p.d > P.bedY + .5) why.push(`${p.name} is ${p.w.toFixed(0)} × ${p.d.toFixed(0)} mm, bigger than the bed`);
        for (const q of p.parts) { const c = closed(q.tris); if (!c) why.push(`${p.name} ${q.name} is not a closed solid`); else { if (c.v <= 0) why.push(`${p.name} ${q.name} has no volume`); if (Math.abs(c.bb.min.z) > 1e-4) why.push(`${p.name} ${q.name} is not on the plate (z ${c.bb.min.z})`); if (Math.abs(c.v - q.vol) > q.vol * .01 + .5) why.push(`${q.name} volume ${c.v.toFixed(0)}, estimate ${q.vol.toFixed(0)}`) } } }
      const slots = new Set(X.pieces.flatMap(p => p.parts.map(q => q.slot))); if (want.colours && slots.size > want.colours) why.push(`${slots.size} colours, at most ${want.colours} wanted`);
      if (want.warn && !X.notes.some(q => want.warn.test(q))) why.push('missing note ' + want.warn) }
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (${Date.now() - t0} ms${X.dims ? ', ' + X.dims : ''})`) };
  const pre = {layers: {mode: 'layers'}, heart: {mode: 'layers', src: 'heart', levels: 6}, circles: {mode: 'moire', mtype: 'circles'}, lines: {mode: 'moire', mtype: 'lines', reveal: .5, src: 'heart'}, spokes: {mode: 'moire', mtype: 'radial'},
    tunnel: {mode: 'op', okind: 'tunnel', twist: 40}, cube: {mode: 'op', okind: 'cube'}, hole: {mode: 'op', okind: 'hole'}, waves: {mode: 'op', okind: 'waves', src: 'heart', pitch: 5}};
  for (const [k, o] of Object.entries(pre)) for (const nc of [1, 2, 4]) run(`${k}, ${nc} colour${nc > 1 ? 's' : ''}`, {...o, ncol: nc, W: 120, H: 120}, {colours: nc, pieces: o.mode === 'moire' ? 3 : 1});
  run('swap by hand is one part and lists swaps', {ncol: 0, W: 120, H: 120}, {colours: 1, warn: /Swap by hand:/});
  run('flat with one colour warns', {ncol: 1, flat: true, W: 100, H: 100}, {warn: /nobody can see/});
  run('big art splits to fit the bed', {W: 500, H: 300, bedX: 256, bedY: 256}, {pieces: 2 * 2 * 1 - 0});
  run('no split keeps one piece', {W: 150, H: 150, split: false}, {pieces: 1});
  run('fine cells warn', {cell: .5, W: 80, H: 80}, {warn: /0\.8 mm/});
  run('narrow moire bars warn', {mode: 'moire', pitch: 2, duty: .3, W: 80, H: 80}, {warn: /bars are under/});
  for (const mode of ['layers', 'moire', 'op']) run(`${mode} on paper`, {mode, target: 'paper', cell: .5, W: 300, H: 200, sheet: 'a4'});
  // strong colours differ more than soft ones
  n++; { const a = ILLU_SUGGEST.apart('#101018', '#fbefd0'), b = ILLU_SUGGEST.apart(ILLU_SUGGEST.soften('#101018', .6), ILLU_SUGGEST.soften('#fbefd0', .6)); if (!(b < a)) { fails++; console.log('FAIL softness does not lower the contrast') } else console.log('ok   softness lowers the contrast') }
  n++; { const L = ILLU_SUGGEST.depth('#2a6fdb', 5); if (L.length !== 5 || !L.every(h => /^#[0-9a-f]{6}$/.test(h))) { fails++; console.log('FAIL depth ramp') } else console.log('ok   depth ramp gives five colours') }
  n++; { const p = ILLU_SUGGEST.pop('#2a6fdb'); if (ILLU_SUGGEST.apart('#2a6fdb', p) < .3) { fails++; console.log('FAIL pop partner is too close') } else console.log('ok   pop partner is far from the colour') }
  console.log(fails ? `${fails} of ${n} failed` : `All ${n} illusion checks passed`); process.exit(fails ? 1 : 0)
})();
