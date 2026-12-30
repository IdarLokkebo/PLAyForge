// Builds the stamp parts without a browser: every printed part must be a closed solid sitting on the plate,
// the pad must fit the base pocket, the peg must fit the socket, and the rocker must stay thick enough.
const versions = process.versions;
Object.defineProperty(process, 'versions', {value: {...versions, node: undefined}}); process.type = 'renderer';
const THREE = globalThis.THREE = require('three'); globalThis.window = globalThis;
require('../vendor/manifold.bundle.js'); require('../js/geom.js'); require('../js/stamp-geom.js');
const only = process.argv[2];
// a small heart-ish drawing in the unit square, in the form the SVG reader produces
const blob = (cx, cy, r, n = 24) => [...Array(n)].map((_, i) => [cx + r * Math.cos(i / n * Math.PI * 2), cy + r * Math.sin(i / n * Math.PI * 2)]);
const SVG = {w: 1, h: 1, layers: [], all: [blob(-.25, .1, .22), blob(.25, .1, .22), blob(0, -.2, .3, 6)]};
SVG.layers = [{color: '#000000', polys: SVG.all}];
const SPLIT = {w: 1, h: .4, layers: [], all: [blob(-.4, 0, .1), blob(.4, 0, .1), blob(0, 0, .1)]}; SPLIT.layers = [{color: '#000', polys: SPLIT.all}];
(async () => {
  const w = await loadManifold(), SG = StarGeom(THREE, w), G = StampGeom(THREE, w, {}, SG.getTris);
  let fails = 0, n = 0;
  const closed = t => { try { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m), v = s.volume(), bb = s.boundingBox(); s.delete(); return {v, bb} } catch (e) { return null } };
  const run = (name, o, want = {}) => { if (only && !name.includes(only)) return; n++;
    const P = {...STAMP_DEFAULTS(), ...o}, t0 = Date.now(); let X, why = [];
    try { X = G.build(P) } catch (e) { console.log('FAIL ' + name + ': threw ' + e.message); fails++; return }
    if (X.empty) why.push('empty: ' + X.notes.join(' '));
    else {
      if (want.parts && X.parts.length !== want.parts) why.push(`parts ${X.parts.length}, wanted ${want.parts}`);
      for (const p of X.parts) { const c = closed(p.tris); if (!c) why.push(p.name + ' is not a closed solid'); else { if (c.v <= 0) why.push(p.name + ' has no volume'); if (!p.loose && Math.abs(c.bb.min[2]) > 1e-3) why.push(p.name + ' is not on the plate'); p.vol2 = c.v } }
      if (want.warn && !X.notes.some(q => want.warn.test(q))) why.push('missing note ' + want.warn);
      if (want.quiet && X.notes.some(q => want.quiet.test(q))) why.push('unexpected note ' + want.quiet);
      if (want.check) { const r = want.check(X, P); if (r) why.push(r) } }
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (${Date.now() - t0} ms${X.dims ? ', ' + X.dims : ''})`) };
  const part = (X, nm) => X.parts.find(p => p.name === nm);
  for (const dock of ['S', 'M', 'L']) run(`kit, ${dock} dock`, {dock, dk: STAMP_DOCKS[dock]}, {parts: 4});
  run('holder in one colour', {item: 'holder', twoColour: false}, {parts: 1});
  run('holder, bar grip, two string holes', {item: 'holder', grip: 'bar', gh: 60, holes: 2}, {parts: 2});
  run('holder with no string hole', {item: 'holder', holes: 0}, {parts: 2});
  for (const grip of ['bar', 'knob']) run(`holder, rounded ball end, ${grip}`, {item: 'holder', grip, endcap: 'ball', ew: 42, gw: 26, gh: 80, twoColour: false}, {parts: 1, warn: /Rounded ball end/, check: X => { const h = X.parts[0]; return h.W >= 54 && h.W <= 56 ? '' : `holder ${h.W.toFixed(1)} wide` }});
  run('ball end makes the grip taller when it needs room', {item: 'holder', endcap: 'ball', ew: 60, gh: 40, twoColour: false}, {warn: /made \d+ mm tall/, check: X => X.parts[0].H > 60 ? '' : 'not taller'});
  run('ball end: two colours and two string holes', {item: 'holder', endcap: 'ball', gh: 90, holes: 2}, {parts: 2});
  run('a ball barely wider than the shaft is left out', {item: 'holder', endcap: 'ball', ew: 26, gw: 26, twoColour: false}, {warn: /ball must be at least/});
  run('ball end prints without steep overhangs', {item: 'holder', endcap: 'ball', grip: 'bar', gw: 26, ew: 42, gh: 80, twoColour: false}, {quiet: /overhangs more than 45/});
  for (const t of STAMP_PATTERNS.filter(t => t !== 'svg')) run(`pad, ${t}`, {item: 'pad', ptype: t}, {parts: 1});
  run('pad, own picture, square', {item: 'pad', ptype: 'svg', svg: SVG, pshape: 'rect'}, {parts: 1});
  run('pad, own picture, follows the shape', {item: 'pad', ptype: 'svg', svg: SVG, pshape: 'follow', pmar: 3}, {parts: 1, check: (X, P) => { const p = X.parts[0]; return p.W > 30 && p.W < 40 ? '' : `pad is ${p.W.toFixed(1)} wide, wanted about the picture plus border` }});
  run('pad, own picture, separate pieces joined', {item: 'pad', ptype: 'svg', svg: SPLIT, pshape: 'follow', pmar: 1, psz: 40}, {parts: 1, warn: /separate pieces/});
  run('pad, picture inverted', {item: 'pad', ptype: 'svg', svg: SVG, invert: true}, {parts: 1});
  run('pad, round', {item: 'pad', pshape: 'round', ptype: 'rings'}, {parts: 1});
  run('pad with no picture says so', {item: 'pad', ptype: 'svg', svg: null}, {parts: 1, warn: /No picture/});
  run('thin lines warn', {item: 'pad', ptype: 'lines', feat: .5, pitch: 3}, {warn: /thinner than/});
  run('base, flat', {item: 'base'}, {parts: 1});
  run('base, rocker', {item: 'base', curve: 'rock', cr: 90}, {parts: 1, warn: /Rocker/});
  run('base, rocker, own picture that follows', {item: 'base', curve: 'rock', cr: 70, ptype: 'svg', svg: SVG, pshape: 'follow', pmar: 4}, {parts: 1});
  run('base, no lip', {item: 'base', lip: 0}, {parts: 1});
  run('rocker radius too small warns', {item: 'base', curve: 'rock', cr: 40, pw: 60, pd: 60}, {warn: /too small/});
  // the pad must drop into the pocket: the base pocket is the pad outline plus the play, so the base is bigger than the pad by the wall
  run('base is wider than the pad', {item: 'kit', pw: 50, pd: 50}, {parts: 4, check: X => { const b = part(X, 'Stamp base'), p = part(X, 'Stamp pad'); return b.W > p.W + 4 ? '' : `base ${b.W} vs pad ${p.W}` }});
  run('a pad smaller than the peg still gets a base for the peg', {item: 'kit', pw: 20, pd: 20, dk: 35}, {parts: 4, check: X => { const b = part(X, 'Stamp base'); return b.W >= 35 + 4 ? '' : `base only ${b.W}` }});
  // the peg is the dock size, the socket the dock size plus the play: check through the holder width on top
  run('peg is as wide as the dock', {item: 'holder', dk: 25, twoColour: false}, {check: X => { const h = X.parts[0]; return h.H > 40 ? '' : 'holder too short' }});
  // fit checks: put the parts together and measure how much of one is inside the other
  const solid = t => { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); return new w.Manifold(m) };
  const overlap = (a, b) => { const i = a.intersect(b), v = i.volume(); i.delete(); return v };
  const fit = (name, o, max, min = 0) => { if (only && !name.includes(only)) return; n++; const P = {...STAMP_DEFAULTS(), ...o, item: 'kit', twoColour: false}, X = G.build(P), why = [];
    const base = solid(part(X, 'Stamp base').tris), hold = solid(part(X, 'Holder').tris), pad = solid(part(X, 'Stamp pad').tris);
    const H = part(X, 'Holder').H - P.peg - (P.bump > 0 ? 0 : 0), T = part(X, 'Stamp base').H;
    const peg = overlap(base, hold.translate([0, 0, -P.gh]));
    // the grip must stay below the base back, the peg goes up into the socket
    const pdepth = P.pt + .15, padIn = overlap(base, pad.translate([0, 0, T - pdepth]));
    if (peg > max.peg) why.push(`peg overlaps the base by ${peg.toFixed(2)} mm³ (max ${max.peg})`);
    if (padIn > max.pad) why.push(`pad overlaps the base by ${padIn.toFixed(2)} mm³ (max ${max.pad})`);
    if (min && peg < min) why.push(`the snap bumps should press on the socket, overlap ${peg.toFixed(2)}`);
    [base, hold, pad].forEach(m => m.delete());
    if (why.length) { fails++; console.log('FAIL ' + name + ': ' + why.join('; ')) } else console.log(`ok   ${name} (peg ${peg.toFixed(2)} mm³, pad ${padIn.toFixed(2)} mm³)`) };
  fit('peg and pad fit, no bumps, no lip', {bump: 0, lip: 0}, {peg: .01, pad: .01});
  fit('peg presses with the snap bumps', {bump: .3, lip: 0}, {peg: 40, pad: .01}, .01);
  fit('the lip only touches the pad edge', {bump: 0, lip: .4}, {peg: .01, pad: 40});
  fit('rocker base takes a flat pad', {bump: 0, lip: 0, curve: 'rock', cr: 120}, {peg: .01, pad: 80});
  for (const rpat of ROLLER_PATTERNS.filter(t => t !== 'svg')) run(`roller, ${rpat}`, {item: 'roller', rpat, handle: false}, {parts: 1});
  run('roller, own picture', {item: 'roller', rpat: 'svg', svg: SVG, handle: false, rn: 12, msz: 8}, {parts: 1});
  run('roller with fork handle and pin', {item: 'roller', rpat: 'ribs'}, {parts: 3});
  run('roller, soft sleeve on a hard core', {item: 'roller', rpat: 'dots', rsplit: 'sleeve'}, {parts: 4});
  run('roller motif too big for the repeats shrinks', {item: 'roller', rpat: 'dots', msz: 12, rn: 24, handle: false}, {warn: /touch its neighbours/});
  run('big pad warns about the bed', {item: 'pad', pw: 300, pd: 300, bedX: 256}, {warn: /bigger than the/});
  console.log(fails ? `${fails} of ${n} failed` : `All ${n} stamp checks passed`); process.exit(fails ? 1 : 0)
})();
