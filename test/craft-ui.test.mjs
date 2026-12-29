// Opens the Crafting tab in Chrome: every example builds and shows in 3D, the sections follow the choice of tool,
// the needle width reaches the hole, parts export, and a design survives a round trip.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#crafting', {timeout: 60000});
await page.waitForFunction(() => window.__craft?.X, null, {timeout: 60000});
let fails = 0, n = 0;
const ok = (name, v) => { n++; if (!v) { fails++; console.log('FAIL ' + name) } else console.log('ok   ' + name) };
const ev = f => page.evaluate(f);
shot: for (const k of await ev(() => __craft.PRE)) {
  await page.evaluate(k => __craft.pre(k), k); await ev(() => __craft.rebuild()); await page.waitForTimeout(150);
  const r = await ev(() => { const X = __craft.X; return {empty: X.empty, parts: X.parts?.length, tris: X.parts?.[0].tris.length} });
  ok(`${k} builds`, !r.empty && r.parts >= 1 && r.tris > 300);
  ok(`${k} lists its parts for export`, await ev(() => document.querySelectorAll('#cf-which option').length === __craft.X.parts.length));
  if (process.env.SHOTS) await page.screenshot({path: `${process.env.SHOTS}/${k.replace(/[^a-z0-9]+/gi, '-')}.png`}) }
ok('no id is used twice on the page', await ev(() => { const s = new Set(); return [...document.querySelectorAll('[id]')].every(e => !s.has(e.id) && s.add(e.id)) }));
await ev(() => __craft.pre('Spoon and needle handle'));
ok('the needle tool shows the needle and spoon sections', await ev(() => ['needle', 'spoon', 'tools'].every(t => document.querySelector(`#tool-crafting details[data-t="${t}"]`)) && !document.querySelector('#tool-crafting details[data-t="fit"]')));
ok('the tray sections are gone for the needle tool', await ev(() => !document.querySelector('#tool-crafting details[data-t="shape"]')));
await ev(() => document.querySelector('#tool-crafting details[data-t="needle"]').open = true);
await page.fill('#cfp-nd', '1.8'); await page.dispatchEvent('#cfp-nd', 'change'); await page.waitForTimeout(600);
ok('the needle width reaches the design', await ev(() => __craft.P.nd === 1.8 && /thick so there is plastic/.test(document.querySelector('#cf-notes').textContent) === false));
await page.click('#tool-crafting [data-seg="hold"][data-val="screw"]'); await page.waitForTimeout(600);
ok('a set screw makes the handle thicker', await ev(() => /thick so there is plastic/.test(document.querySelector('#cf-notes').textContent)));
await ev(() => __craft.pre('Ridged tray, midi beads'));
ok('midi beads give wider grooves and fewer of them', await ev(() => __craft.P.bd === 5 && __craft.P.n === 8 && __craft.X.parts[0].W > 50 && __craft.X.parts[0].W < 60));
await page.click('#tool-crafting [data-seg="bead"][data-val="mini"]'); await page.waitForTimeout(600);
ok('switching back to mini beads resets the grooves', await ev(() => __craft.P.bd === 2.5 && __craft.P.n === 14));
await ev(() => __craft.pre('Organizer with lid, mini beads')); await page.waitForTimeout(500);
ok('the organizer has a box and a lid to export', await ev(() => document.querySelectorAll('#cf-which option').length === 2));
await page.selectOption('#cf-which', 'p1');
const stl = await ev(() => __craft.out('stl', 'p1').length), step = await ev(() => String(__craft.out('step', 'p0').length));
ok('STL export of the lid', stl > 500); ok('STEP export of the box', +step > 1000);
ok('design round trip', await ev(() => { const a = JSON.stringify(__craft.P); __craft.set({rows: 3}); __craft.set(JSON.parse(a)); return JSON.stringify(__craft.P) === a }));
ok('Crafting has a rail link', await ev(() => !!document.querySelector('.tools a[href="#crafting"]')));
ok('no errors on the page', bad.length === 0); bad.forEach(b => console.log('  ' + b));
console.log(fails ? `${fails} of ${n} failed` : `All ${n} crafting page checks passed`);
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
