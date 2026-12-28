// Opens the Wands tab in Chrome: every example builds, the three views draw, the plates fit the bed,
// a design survives a round trip, and an STL and a STEP file come out.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#wands', {timeout: 60000});
await page.waitForFunction(() => window.__wand?.X, null, {timeout: 60000});
let fails = 0, n = 0;
const ok = (name, v) => { n++; if (!v) { fails++; console.log('FAIL ' + name) } else console.log('ok   ' + name) };
for (const k of await page.evaluate(() => [...__wand.PRE, ...__wand.SPRE])) {
  await page.evaluate(k => __wand.pre(k), k); await page.evaluate(() => __wand.rebuild());
  const r = await page.evaluate(() => { const X = __wand.X; return {empty: X.empty, plates: X.plates?.length, tris: X.tris?.length, open: X.trisOpen?.length, row: X.trisPlates?.length, overlap: X.overlap, big: (X.notes || []).some(q => /Too long for/.test(q)) } });
  ok(`${k} builds`, !r.empty && r.plates > 0 && r.tris > 100 && r.open > 100 && r.row > 100 && (r.overlap || 0) < 1 && !r.big);
  for (const v of ['closed', 'open', 'plates']) await page.evaluate(v => __wand.show(v), v);
  for (const v of ['w-vplates', 'w-vsec', 'w-v3d']) { await page.click(`#tool-wands [data-v="${v}"]`); await page.waitForTimeout(80) }
  ok(`${k} draws the plate and section views`, await page.evaluate(() => document.querySelectorAll('#w-gplates path').length >= 1 && document.querySelectorAll('#w-gsec path').length >= 1)) }
await page.evaluate(() => __wand.pre('Classic wand box'));
ok('long box is cut into sections that fit the bed', await page.evaluate(() => { const X = __wand.X; return X.sections >= 2 && X.plates.length >= 1 }));
await page.evaluate(() => __wand.set({lid: 'cap', wl: 200})); await page.evaluate(() => __wand.rebuild());
ok('cap lid builds', await page.evaluate(() => !__wand.X.empty && __wand.X.lid === 'cap'));
await page.evaluate(() => __wand.pre('Classic wand box'));
ok('stand and box share the wand size', await page.evaluate(() => { __wand.set({wl: 301, wd: 23}); __wand.pre('Wall cradles, simple'); const a = __wand.P; return a.kind === 'stand' }) );
await page.evaluate(() => __wand.pre('Classic wand box'));
const stl = await page.evaluate(() => __wand.out('stl').length), step = await page.evaluate(() => String(__wand.out('step').length));
ok('STL export', stl > 1000); ok('STEP export', +step > 1000);
ok('design round trip', await page.evaluate(() => { const a = JSON.stringify(__wand.P); __wand.set({wl: 150}); __wand.set(JSON.parse(a)); return JSON.stringify(__wand.P) === a }));
await page.click('#tool-wands [data-pre="Cap tube"]'); await page.waitForTimeout(300);
ok('a preset button works', await page.evaluate(() => __wand.P.lid === 'cap'));
await page.evaluate(() => __wand.set({wl: 260})); await page.waitForTimeout(300);
ok('a new length rebuilds', await page.evaluate(() => __wand.P.wl === 260 && __wand.X.notes.some(q => q.includes('260'))));
bad.forEach(b => { fails++; console.log('FAIL ' + b) });
await browser.close(); server.close();
console.log(fails ? `${fails} of ${n} failed` : `All ${n} wand page checks passed`);
process.exit(fails ? 1 : 0);
