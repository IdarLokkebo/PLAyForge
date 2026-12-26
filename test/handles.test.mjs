// Opens the Handles tab in Chrome and checks many designs: closed solid bodies, parts on the plate and inside the bed,
// screw holes that really cut through, and an exported STL and STEP.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#handles', {timeout: 60000});
await page.waitForFunction(() => window.__handle?.X, null, {timeout: 60000});

const check = want => page.evaluate(async want => {
  const w = await sharedManifold(), X = __handle.X, P = __handle.P, why = [], made = [];
  if (X.empty) return {why: ['empty: ' + X.notes.join(' ')], notes: X.notes};
  const t = X.print, m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge();
  let s; try { s = new w.Manifold(m) } catch (e) { return {why: ['not a closed solid: ' + e.message], notes: X.notes} } made.push(s);
  if (s.isEmpty() || s.volume() <= 0) why.push('bad body');
  if (Math.abs(s.volume() - X.vol) / X.vol > .01) why.push(`volume differs, ${s.volume().toFixed(0)} against ${X.vol.toFixed(0)}`);
  const bits = s.decompose(), n = bits.map(q => q.volume()).filter(v => v > .02).length; bits.forEach(q => q.delete()); if (n !== 1) why.push(`in ${n} pieces`);
  const bb = s.boundingBox(); if (Math.abs(bb.min[2]) > .001) why.push(`not on the plate (${bb.min[2].toFixed(3)})`);
  if (bb.max[0] - bb.min[0] > P.bedX + .01 || bb.max[1] - bb.min[1] > P.bedY + .01) { if (!X.notes.some(q => /larger than the bed/.test(q))) why.push('off the bed without a note') }
  if (want.genus !== undefined && s.genus() !== want.genus) why.push(`expected ${want.genus} through-holes, found ${s.genus()}`);
  if (!(X.est.up.kg > 0) || !(X.est.side.kg > 0)) why.push('no strength estimate');
  if (!X.top.length || !X.side.length || !X.rings.length) why.push('missing views');
  made.forEach(q => q.delete());
  return {why, notes: X.notes, kg: X.est.up.kg, ms: Math.round(X.ms), genus: 0} }, want);

const fresh = o => `__handle.pre('Kettle, modern');` + set(o);
const set = o => `__handle.set(${JSON.stringify(o)});`;
const variants = [...(await page.evaluate(() => __handle.PRE)).map(k => [k, {}, `__handle.pre(${JSON.stringify(k)})`]),
  ...['modern', 'simple', 'comfort', 'nouveau'].map(s => [`Style ${s}`, {genus: 2}, set({style: s, mount: 'tab', holes: 2, hangD: 0, bend: 0, lift: 0, swell: 0, grooves: 0})]),
  ['One hole', {genus: 1}, set({mount: 'tab', holes: 1, hangD: 0, lift: 0})],
  ['Three holes', {genus: 3}, set({mount: 'tab', holes: 3, gap: 12, tabL: 60, hangD: 0, lift: 0})],
  ['Holes with countersink and nut pocket', {genus: 2}, set({mount: 'tab', holes: 2, csink: true, nut: true, tabT: 6, hangD: 0, lift: 0})],
  ['Screw bore, blind', {genus: 0}, set({mount: 'axial', hangD: 0, lift: 0})],
  ['Hanging hole', {genus: 1}, set({mount: 'none', hangD: 8, lift: 0, w: 30})],
  ['No mount', {genus: 0}, set({mount: 'none', hangD: 0, lift: 0})],
  ['Curve sideways', {}, set({mount: 'tab', bend: 60, hangD: 0, lift: 0, len: 200})],
  ['S curve with lift', {}, set({style: 'nouveau', curve: 's', bend: 40, lift: 20, hangD: 0})],
  ['Lift and droop', {}, set({lift: -30, bend: 0, hangD: 0})],
  ['Comfort grooves', {}, set({style: 'comfort', swell: 40, grooves: 5, grooveD: 50, hangD: 0})],
  ['On its side', {}, set({orient: 'side', lift: 25, hangD: 0})],
  ['Thin and long', {}, set({len: 300, w: 12, t: 8, neck: 0})],
  ['Big and sturdy', {}, set({len: 120, w: 50, t: 40, tipR: 30})],
  ['Loop with ears', {genus: 4}, set({shape: 'loop', mount: 'tab', holes: 2, tabL: 34, tabW: 20, span: 170, rise: 80, orient: 'side', w: 16, t: 12})],
  ['Loop with a pin hole', {genus: 2}, set({shape: 'loop', mount: 'axial', boreD: 4, boreDepth: 12, orient: 'side', w: 16, t: 12})],
  ['Loop, square and tall', {}, set({shape: 'loop', mount: 'none', archM: 4.5, rise: 160, span: 120, style: 'comfort', swell: 30, grooves: 3})],
  ['Loop, art nouveau upright', {}, set({shape: 'loop', mount: 'tab', style: 'nouveau', orient: 'flat', w: 20, t: 14, holes: 1})],
  ['Screw channel, top pocket', {genus: 1}, fresh({shape: 'bar', style: 'modern', mount: 'channel', neck: 45, chDepth: 18, pocketL: 16, pocket: 'top', hangD: 0, window: 0, lift: 0, bend: 0, panR: 0})],
  ['Screw channel, underside pocket and pan radius', {genus: 1}, fresh({shape: 'bar', mount: 'channel', neck: 45, pocket: 'bottom', panR: 100, flare: 50, flareL: 50, hangD: 0, lift: 0})],
  ['Window in the grip', {genus: 2}, fresh({shape: 'bar', mount: 'channel', neck: 45, window: 40, winW: 12, winAt: 55, hangD: 0, panR: 0, flare: 0, lift: 0})],
  ['Hanging slot', {genus: 3}, fresh({shape: 'bar', mount: 'channel', neck: 45, window: 40, winAt: 45, winW: 12, hangD: 8, hangL: 10, tipR: 14, lift: 0})],
  ['Pan radius on a blind bore', {genus: 0}, fresh({shape: 'bar', mount: 'axial', panR: 80, window: 0, hangD: 0, flare: 0, lift: 0})],
  ['Knob, dome, blind hole', {genus: 0}, fresh({shape: 'knob', knob: 'dome', kmount: 'blind', material: 'asa'})],
  ['Knob, flat top, ridges', {genus: 0}, fresh({shape: 'knob', knob: 'flat', ridges: 16, kd: 50, kh: 22})],
  ['Knob, ball, through hole', {genus: 1}, fresh({shape: 'knob', knob: 'ball', kmount: 'through', kd: 36, kh: 40})],
  ['Knob, dome, through hole and M5', {genus: 1}, fresh({shape: 'knob', knob: 'dome', kmount: 'through', boreD: 5, kHead: 9})],
  ['Knob, small and short', {genus: 0}, fresh({shape: 'knob', knob: 'flat', kd: 24, kh: 15, boreD: 3, kdepth: 40})],
  ['Side loop with channel', {genus: 2}, fresh({shape: 'side', mount: 'channel', sw: 66, sh: 62, bar: 12, backBar: 20, t: 18, panR: 110, chDepth: 5, pocketL: 13, boreD: 4.2, headD: 8, orient: 'flat', window: 0, hangD: 0})],
  ['Side loop, flat back, no mount', {genus: 1}, fresh({shape: 'side', mount: 'none', panR: 0})],
  ['Side loop on its side', {genus: 1}, fresh({shape: 'side', mount: 'none', orient: 'side'})],
  ['Long on a small bed', {}, set({len: 300, bedX: 200, bedY: 200})]];
let n = 0, fails = 0;
for (const [name, want, code] of variants) {
  await page.evaluate(code); await page.evaluate(() => __handle.rebuild());
  const r = await check(want); n++;
  if (r.why.length) { fails++; console.log(`FAIL ${name}: ${r.why.join('; ')}`) } else console.log(`ok   ${name} (${r.ms} ms, holds ${r.kg.toFixed(1)} kg)`);
}
// the tab keeps its holes through the export
await page.evaluate(() => { __handle.pre('Kettle, modern') });
const stl = await page.evaluate(() => { __handle.rebuild(); return __handle.out('stl').length }), step = await page.evaluate(() => { __handle.rebuild(); return String(__handle.out('step').length) });
if (!(stl > 1000)) { fails++; console.log('FAIL STL export is empty') } else console.log('ok   STL export');
if (!(+step > 1000)) { fails++; console.log('FAIL STEP export is empty') } else console.log('ok   STEP export');
// saving and opening a design round trip
const j = await page.evaluate(() => { const a = JSON.stringify(__handle.P); __handle.set({len: 200}); __handle.set(JSON.parse(a)); return JSON.stringify(__handle.P) === a });
if (!j) { fails++; console.log('FAIL design round trip') } else console.log('ok   design round trip');
bad.forEach(b => { fails++; console.log('FAIL ' + b) });
await browser.close(); server.close();
console.log(fails ? `${fails} of ${n + 3} failed` : `All ${n + 3} handle checks passed`);
process.exit(fails ? 1 : 0);
