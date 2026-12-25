// Checks the textures in Node, then opens the Bases tab in Chrome and builds many bases: closed parts, colours that never overlap and add up to the base,
// heights, sockets, the model preview (STL, OBJ and 3MF, placed, turned and leaned) and the page itself.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const bad = [];
{ // textures: finite, in range, the same twice, and a layer mask that really limits where a texture shows
  await import('../js/base-tex.js'); const B = globalThis.BaseTex;
  for (const [id] of B.LIST) { const L = [B.layer(id, {seed: 5})], a = {}, b = {}; let lo = 9, hi = -9;
    for (let i = 0; i < 3000; i++) { const x = i * 1.37 % 70 - 35, y = i * 2.91 % 70 - 35; B.point(L, x, y, 5, a, 99); B.point(L, x, y, 5, b, 99);
      if (!Number.isFinite(a.drop) || a.drop < 0 || a.drop > L[0].depth + 1e-6 || (a.slot !== 0 && a.slot !== 1)) bad.push(`${id}: bad value ${a.drop} ${a.slot}`); if (a.drop !== b.drop) bad.push(`${id}: not repeatable`); lo = Math.min(lo, a.drop); hi = Math.max(hi, a.drop) }
    if (id !== 'smooth' && hi - lo < L[0].depth * .3) bad.push(`${id}: almost flat (${lo.toFixed(2)} to ${hi.toFixed(2)})`) }
  const flat = [B.layer('smooth', {c1: 0}), B.layer('brick', {mask: 'circle', zx: 0, zy: 0, zw: 20, zd: 20, feather: 1, c1: 2, c2: 3, seed: 3})], o = {}; let inside = 0, outside = 0;
  for (let i = 0; i < 2000; i++) { const x = i * 1.13 % 60 - 30, y = i * 3.17 % 60 - 30; B.point(flat, x, y, 5, o, 99); const r = Math.hypot(x, y); if (r > 12 && (o.drop > 0 || o.slot !== 0)) outside++; if (r < 8 && o.slot === 0) inside++ }
  if (outside) bad.push(`circle mask leaks outside: ${outside}`); if (inside > 700) bad.push('circle mask shows nothing inside');
  const pa = [B.layer('smooth', {c1: 0}), B.layer('grass', {mask: 'patches', cover: 30, msize: 20, c1: 1, c2: 1, seed: 9})]; let c = 0; for (let i = 0; i < 6000; i++) { B.point(pa, i * .91 % 200, i * 1.73 % 200, 5, o, 99); if (o.slot === 1) c++ }
  if (c / 6000 < .12 || c / 6000 > .5) bad.push(`patches cover ${(c / 60).toFixed(0)}% for a 30% setting`) }

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(60000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#bases', {timeout: 60000});
await page.waitForFunction(() => window.__base?.X, null, {timeout: 60000});

// every design: closed parts, no overlap, the colours add up to the base, right height, inside the bed
const check = (name, o) => page.evaluate(async ([name, o]) => {
  const w = await sharedManifold(), why = [], made = [];
  const solid = t => { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m); made.push(s); return s };
  try {
    typeof o === 'string' ? __base.pre(o) : __base.set(o); __base.rebuild(); const X = __base.X, P = __base.P; if (X.empty) return {why: ['empty: ' + X.notes.join(' ')]};
    document.getElementById('b-which').value = '-1'; const parts = __base.parts(), S = parts.map(p => solid(p.tris)); let sum = 0, ms = 0;
    parts.forEach((p, i) => { const st = S[i].status(); if (st.value !== 0) why.push(`${P.colors[p.slot].name}: not a closed solid (error ${st.value})`); if (S[i].isEmpty() || S[i].volume() <= 0) why.push('bad part'); sum += S[i].volume(); const b = S[i].boundingBox(); if (b.min[2] < -1e-3 || b.max[2] > X.h + .03) why.push(`part z ${b.min[2].toFixed(2)}..${b.max[2].toFixed(2)}`) });
    for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { const o2 = S[a].intersect(S[b]); made.push(o2); if (o2.volume() > .05) why.push(`colours overlap ${o2.volume().toFixed(2)}`) }
    if (Math.abs(sum - X.vol) > X.vol * .004) why.push(`colours add up to ${sum.toFixed(1)} but the base is ${X.vol.toFixed(1)}`);
    if (Math.abs(X.bb.min[2]) > 1e-3 || Math.abs(X.bb.max[2] - P.h) > .03) why.push(`height ${X.bb.min[2].toFixed(2)}..${X.bb.max[2].toFixed(2)} for h ${P.h}`);
    if (X.W0 > P.bedX || X.D0 > P.bedY) why.push('does not fit the bed');
    return {why, vol: +X.vol.toFixed(1), tris: X.tris, ms: Math.round(X.ms), parts: parts.length, slots: X.slots, notes: X.notes}
  } catch (e) { return {why: ['threw ' + e.message]} } finally { made.forEach(m => { try { m.delete() } catch (e) {} }) }
}, [name, o]);
const report = (name, r) => { if (r.why.length) bad.push(`${name}: ${r.why.join('; ')}`); return r };

const pre = await page.evaluate(() => __base.PRE); const times = [];
for (const k of pre) { const r = report('example ' + k, await check(k, k)); times.push(`${k}: ${r.ms} ms, ${r.tris} tris, ${r.parts} colours`) }
console.log(times.join('\n'));
// every texture on its own over the whole base, and as a colour-only layer
const texes = await page.evaluate(() => Object.keys(BaseTex.INFO));
for (const t of texes) { const r = report('texture ' + t, await check('texture ' + t, {layers: [BaseTex.layer(t, {seed: 3, c1: 0, c2: 1})]})); if (t !== 'smooth' && r.slots && r.slots.length < 2 && !['dunes'].includes(t)) bad.push(`texture ${t}: only one colour shows`) }
report('colour only', await check('colour only', {layers: [BaseTex.layer('smooth', {c1: 0}), BaseTex.layer('flagstone', {relief: 'off', c1: 2, c2: 3, seed: 4, mask: 'patches', cover: 50})]}));
// shapes and profiles
for (const [n, o] of [['oval', {kind: 'round', w: 60, d: 35}], ['rectangle', {kind: 'rect', w: 80, d: 40, soft: 8}], ['hexagon', {kind: 'poly', sides: 6}], ['octagon turned', {kind: 'poly', sides: 8, turn: 22.5}], ['heart', {kind: 'shape', shape: 'Heart'}], ['star', {kind: 'shape', shape: 'Star', w: 70, d: 70}],
  ['straight', {taper: 0, topEdge: 'none', botCh: 0}], ['round top', {topEdge: 'round', topR: 3, taper: 1}], ['plinth', {skirt: true, skirtH: 3, skirtO: 3, taper: 2}], ['bevelled', {taper: 6, topEdge: 'chamfer', topR: 2}], ['flared', {taper: -3, topEdge: 'none'}],
  ['round socket', {socket: {type: 'round', w: 8, d: 8, depth: 5, x: 3, y: -2}}], ['box socket', {socket: {type: 'rect', w: 10, d: 5, depth: 4, x: 0, y: 0}}], ['magnet', {magnet: {on: true, d: 8, depth: 2.5, clr: .15, x: 0, y: 0}}],
  ['thin', {h: 2}], ['tall', {h: 40, w: 30, d: 30}], ['coarse', {detail: 1.6}], ['fine and big', {w: 150, d: 150, detail: .4}], ['edge layers', {layers: [BaseTex.layer('smooth', {c1: 0}), BaseTex.layer('rocky', {mask: 'edge', zw: 8, c1: 3, c2: 1, seed: 2}), BaseTex.layer('water', {mask: 'path', zw: 14, rot: 30, wob: 5, c1: 6, c2: 0, seed: 7})]}]]) {
  const r = report(n, await check(n, typeof o.layers === 'undefined' ? {...o, layers: [BaseTex.layer('brick', {seed: 2, c1: 5, c2: 1}), BaseTex.layer('moss', {mask: 'patches', cover: 40, c1: 2, c2: 2, seed: 8})]} : o)); if (r.ms > 12000) bad.push(`${n}: slow, ${r.ms} ms`) }
const big = await page.evaluate(() => { __base.set({w: 250, d: 250, detail: .3}); __base.rebuild(); const X = __base.X; return {pts: X.pts, notes: X.notes} }); if (big.pts > 230000 || !big.notes.some(t => /detail was set/.test(t))) bad.push(`big base: ${big.pts} points, notes ${big.notes}`);
await page.evaluate(() => __base.pre('Smooth with brick patches'));

// loading and saving a design, and bad input
const rt = await page.evaluate(() => { const a = JSON.stringify(__base.P), b = JSON.stringify(__base.clean(JSON.parse(a))); const junk = __base.clean({kind: 'nope', w: 1e9, layers: [{tex: 'zzz', c1: 99, depth: -4}, null, 5], colors: 'x', model: {scale: -3}}); return {same: a === b, w: junk.w, tex: junk.layers[0].tex, c1: junk.layers[0].c1, depth: junk.layers[0].depth, kind: junk.kind, scale: junk.model.scale} });
if (!rt.same) bad.push('a saved design does not load back the same'); if (rt.w > 300 || rt.tex !== 'smooth' || rt.c1 > 6 || rt.depth < 0 || rt.kind !== 'round' || rt.scale < 5) bad.push('bad input was not cleaned: ' + JSON.stringify(rt));

// the model preview: STL (binary and text), OBJ, 3MF stored and deflated, then placement
const MD = await page.evaluate(async () => {
  const why = [], box = (a, b, c, ox = 0, oy = 0, oz = 0) => { const v = [[0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, c], [a, 0, c], [a, b, c], [0, b, c]].map(p => [p[0] + ox, p[1] + oy, p[2] + oz]), f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]]; return {v, f} };
  const bx = box(10, 20, 40), tris = Float32Array.from(bx.f.flatMap(t => t.flatMap(i => bx.v[i]))), name = (n, t) => new File([t], n);
  const bin = new Uint8Array(84 + 50 * 12), dv = new DataView(bin.buffer); dv.setUint32(80, 12, true); tris.forEach((x, i) => dv.setFloat32(84 + Math.floor(i / 9) * 50 + 12 + (i % 9) * 4, x, true));
  const asc = 'solid t\n' + bx.f.map(t => ' facet normal 0 0 0\n  outer loop\n' + t.map(i => '   vertex ' + bx.v[i].join(' ')).join('\n') + '\n  endloop\n endfacet').join('\n') + '\nendsolid t\n';
  const objt = bx.v.map(v => 'v ' + v.join(' ')).join('\n') + '\n' + bx.f.map(t => 'f ' + t.map(i => i + 1).join(' ')).join('\n') + '\n';
  const xml = `<?xml version="1.0"?><model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="1" type="model"><mesh><vertices>${bx.v.map(v => `<vertex x="${v[0]}" y="${v[1]}" z="${v[2]}"/>`).join('')}</vertices><triangles>${bx.f.map(t => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join('')}</triangles></mesh></object></resources><build><item objectid="1" transform="1 0 0 0 1 0 0 0 1 5 5 0"/></build></model>`;
  const crc = d => { let c, t = [], r = -1; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c } for (const b of d) r = t[(r ^ b) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0 };
  const zip = async (nm, data, deflate) => { const raw = new TextEncoder().encode(data), comp = deflate ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()) : raw, n = new TextEncoder().encode(nm), c = crc(raw);
    const lh = new Uint8Array(30 + n.length), l = new DataView(lh.buffer); l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(8, deflate ? 8 : 0, true); l.setUint32(14, c, true); l.setUint32(18, comp.length, true); l.setUint32(22, raw.length, true); l.setUint16(26, n.length, true); lh.set(n, 30);
    const ch = new Uint8Array(46 + n.length), q = new DataView(ch.buffer); q.setUint32(0, 0x02014b50, true); q.setUint16(4, 20, true); q.setUint16(6, 20, true); q.setUint16(10, deflate ? 8 : 0, true); q.setUint32(16, c, true); q.setUint32(20, comp.length, true); q.setUint32(24, raw.length, true); q.setUint16(28, n.length, true); ch.set(n, 46);
    const off = lh.length + comp.length, en = new Uint8Array(22), e = new DataView(en.buffer); e.setUint32(0, 0x06054b50, true); e.setUint16(8, 1, true); e.setUint16(10, 1, true); e.setUint32(12, ch.length, true); e.setUint32(16, off, true); return new Blob([lh, comp, ch, en]) };
  const files = [name('a.stl', bin), name('b.stl', asc), name('c.obj', objt), name('d.3mf', await zip('3D/3dmodel.model', xml, false)), name('e.3mf', await zip('3D/3dmodel.model', xml, true))], sizes = [];
  for (const f of files) { try { const t = await BaseModel.read(f); const p = BaseModel.place(t, {up: 'z', yaw: 0, pitch: 0, roll: 0, scale: 100, lift: 0, x: 0, y: 0}, 8); sizes.push(p.size.map(v => +v.toFixed(2)).join('x') + ' ' + t.length / 9) } catch (e) { sizes.push('failed ' + f.name + ': ' + e.message) } }
  if (new Set(sizes).size !== 1 || sizes[0] !== '10x20x40 12') why.push('readers disagree: ' + sizes.join(' | '));
  // placement
  const m = {up: 'z', yaw: 0, pitch: 0, roll: 0, scale: 100, lift: 0, x: 0, y: 0}, at = o => { const p = BaseModel.place(tris, {...m, ...o}, 8), e = p.M.elements; let lo = 1e9; for (let i = 0; i < tris.length; i += 3) lo = Math.min(lo, e[2] * tris[i] + e[6] * tris[i + 1] + e[10] * tris[i + 2] + e[14]); return {size: p.size.map(v => +v.toFixed(2)), low: +lo.toFixed(3), top: +p.zTop.toFixed(2)} };
  const a = at({}); if (a.low !== 8 || a.top !== 48) why.push('model not sitting on the base: ' + JSON.stringify(a));
  if (at({lift: 5}).low !== 13) why.push('height does not lift the model'); if (at({lift: -3}).low !== 5) why.push('negative height does not sink the model');
  const y90 = at({yaw: 90}); if (y90.size[0] !== 20 || y90.size[1] !== 10) why.push('turning 90 degrees: ' + y90.size); if (at({scale: 200}).size[2] !== 80) why.push('scale');
  const pt = at({pitch: 90}); if (pt.size[1] !== 40 || pt.size[2] !== 20 || pt.low !== 8) why.push('leaning 90 degrees forward: ' + JSON.stringify(pt)); const up = at({up: 'y'}); if (up.size[2] !== 20) why.push('Y up: ' + up.size); const fl = at({up: '-z'}); if (fl.size[2] !== 40 || fl.low !== 8) why.push('upside down');
  // in the page: the model shows, can be fitted, removed
  __base.setModel(tris, 'box.stl'); __base.set({model: {scale: 100, lift: 6, yaw: 30}}); __base.rebuild(); const MP = __base.MP; if (!MP || Math.abs(MP.zTop - (__base.X.h + 6 + 40)) > .1) why.push('model in the page is not placed: ' + (MP && MP.zTop));
  return {why, sizes} });
if (MD.why.length) bad.push('model: ' + MD.why.join('; '));

// the page: views, panel, examples, undo, no errors
await page.click('[data-v="b-vtop"]'); await page.waitForTimeout(300); const hasImg = await page.evaluate(() => !!document.querySelector('#b-gtop image') && !!document.querySelector('#b-gtop path[data-drag=model]')); if (!hasImg) bad.push('Top view has no colour map or no model outline');
await page.click('[data-v="b-vprof"]'); await page.waitForTimeout(300); const prof = await page.evaluate(() => document.querySelectorAll('#b-gprof path').length); if (prof < 2) bad.push('Profile view is empty');
await page.click('[data-v="b-v3d"]'); await page.click('button[data-pre="Swamp"]'); await page.waitForTimeout(600);
const ui = await page.evaluate(async () => { const n0 = __base.P.layers.length, sel = document.getElementById('b-add'); sel.value = 'brick'; sel.dispatchEvent(new Event('change', {bubbles: true})); await new Promise(r => setTimeout(r, 400)); const n1 = __base.P.layers.length;
  document.getElementById('b-undo').click(); await new Promise(r => setTimeout(r, 500)); return {n0, n1, n2: __base.P.layers.length, tex: document.querySelectorAll('#tool-bases .tex button').length} });
if (ui.n1 !== ui.n0 + 1 || ui.n2 !== ui.n0 || ui.tex !== texes.length) bad.push('layer add or undo: ' + JSON.stringify(ui));
await browser.close(); server.close();
if (bad.length) { console.error('Problems:\n- ' + bad.join('\n- ')); process.exit(1) } console.log('Base tests passed.');
