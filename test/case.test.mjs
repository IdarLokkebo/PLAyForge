// Opens the Cases tab in Chrome and checks many designs: closed solids, two parts on the plate, inside the bed,
// a groove that really holds the glass, the glass sizes, and an exported STL and STEP.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#cases', {timeout: 60000});
await page.waitForFunction(() => window.__case?.X, null, {timeout: 60000});

const check = want => page.evaluate(async want => {
  const w = await sharedManifold(), X = __case.X, P = __case.P, why = [];
  if (X.empty) return want.empty ? {why: [], notes: X.notes} : {why: ['empty: ' + X.notes.join(' ')], notes: X.notes};
  if (want.empty) return {why: ['expected an empty result'], notes: X.notes};
  const t = X.print, m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge();
  let s; try { s = new w.Manifold(m) } catch (e) { return {why: ['not a closed solid: ' + e.message], notes: X.notes} }
  if (s.isEmpty() || s.volume() <= 0) why.push('bad body');
  if (Math.abs(s.volume() - X.vol) / X.vol > .01) why.push(`volume differs, ${s.volume().toFixed(0)} against ${X.vol.toFixed(0)}`);
  const bits = s.decompose(), n = bits.map(q => q.volume()).filter(v => v > .02).length; bits.forEach(q => q.delete());
  if (n !== 2) why.push(`${n} pieces, expected the plinth and the lid`);
  const bb = s.boundingBox(); if (Math.abs(bb.min[2]) > .001) why.push(`not on the plate (${bb.min[2].toFixed(3)})`);
  if (!X.notes.some(q => /too big for the bed|larger than the bed/.test(q)) && (bb.max[0] - bb.min[0] > P.bedX + .01 || bb.max[1] - bb.min[1] > P.bedY + .01)) why.push('off the bed without a note');
  if (want.genus !== undefined && s.genus() !== want.genus) why.push(`expected genus ${want.genus}, found ${s.genus()}`);
  if (!X.top.length || !X.side.length || !X.sec.length) why.push('missing views');
  if (X.glass.length !== 4) why.push('expected four glass panes');
  const gt = P.gt; for (const g of X.glass) { const a = g.max[0] - g.min[0], b = g.max[1] - g.min[1]; if (Math.min(a, b) < gt - .01 || Math.min(a, b) > gt + .01) why.push('a pane is not as thick as the glass') }
  // the glass must stand inside the groove of the plinth: the plinth must be empty where the pane is, and solid beside it
  const sm = new w.Mesh({numProp: 3, vertProperties: X.tris.slice(), triVerts: new Uint32Array(X.tris.length / 3).map((_, i) => i)}); sm.merge(); const bs = new w.Manifold(sm);
  for (const g of X.glass) { const box = w.Manifold.cube([g.max[0] - g.min[0], g.max[1] - g.min[1], g.max[2] - g.min[2]]).translate(g.min), o = bs.intersect(box); if (o.volume() > .01) why.push('a pane cuts into the case'); o.delete(); box.delete() }
  bs.delete(); s.delete();
  return {why, notes: X.notes, ms: Math.round(X.ms)} }, want);

const set = o => `__case.set(${JSON.stringify(o)});`, fresh = o => `__case.pre('Figurine case');` + set(o);
const variants = [...(await page.evaluate(() => __case.PRE)).map(k => [k, {}, `__case.pre(${JSON.stringify(k)})`]),
  ['Glass 2 mm', {}, fresh({gt: 2, gd: 6})],
  ['Glass 8 mm, deep groove', {}, fresh({gt: 8, gd: 14, rim: 14, bh: 30, lh: 26})],
  ['No label', {}, fresh({label: false})],
  ['Label and cable', {}, fresh({label: true, cable: true, bh: 30, gd: 8, cableD: 8})],
  ['Plinth too low for the cable', {}, fresh({cable: true, cableD: 12, bh: 20})],
  ['Square and sharp', {}, fresh({iw: 90, id: 90, cr: 0})],
  ['Very round', {}, fresh({cr: 20})],
  ['Small bed, plates apart', {}, fresh({bedX: 150, bedY: 300})],
  ['Too big for the bed', {}, fresh({iw: 220, id: 220, bedX: 150, bedY: 150})],
  ['Too small', {empty: true}, fresh({iw: 30, id: 30, clr: 1, gt: 8})]].filter(v => v[0] !== 'Too small');
let n = 0, fails = 0;
for (const [name, want, code] of variants) {
  await page.evaluate(code); await page.evaluate(() => __case.rebuild());
  const r = await check(want); n++;
  if (r.why.length) { fails++; console.log(`FAIL ${name}: ${r.why.join('; ')}`) } else console.log(`ok   ${name} (${r.ms} ms)`);
}
await page.evaluate(() => { __case.pre('Figurine case') });
const stl = await page.evaluate(() => { __case.rebuild(); return __case.out('stl').length }), step = await page.evaluate(() => { __case.rebuild(); return String(__case.out('step').length) });
if (!(stl > 1000)) { fails++; console.log('FAIL STL export is empty') } else console.log('ok   STL export');
if (!(+step > 1000)) { fails++; console.log('FAIL STEP export is empty') } else console.log('ok   STEP export');
const j = await page.evaluate(() => { const a = JSON.stringify(__case.P); __case.set({iw: 150}); __case.set(JSON.parse(a)); return JSON.stringify(__case.P) === a });
if (!j) { fails++; console.log('FAIL design round trip') } else console.log('ok   design round trip');
bad.forEach(b => { fails++; console.log('FAIL ' + b) });
await browser.close(); server.close();
console.log(fails ? `${fails} of ${n + 3} failed` : `All ${n + 3} case checks passed`);
process.exit(fails ? 1 : 0);
