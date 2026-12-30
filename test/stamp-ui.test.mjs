// Opens the Stamps tab in Chrome: every example builds and shows in 3D, the sections follow the choice of part,
// a picture can be loaded and the pad follows it, parts export, and a design survives a round trip.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.CHROME ? ['--no-sandbox'] : [])]});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#stamps', {timeout: 60000});
await page.waitForFunction(() => window.__stamp?.X, null, {timeout: 60000});
let fails = 0, n = 0;
const ok = (name, v) => { n++; if (!v) { fails++; console.log('FAIL ' + name) } else console.log('ok   ' + name) };
const ev = f => page.evaluate(f);
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#000" d="M50 90C10 60 5 35 25 20c12-8 22-2 25 10 3-12 13-18 25-10 20 15 15 40-25 70z"/><circle cx="50" cy="50" r="8" fill="#fff"/></svg>`;
for (const k of await ev(() => __stamp.PRE)) {
  await page.evaluate(k => __stamp.pre(k), k); await ev(() => __stamp.rebuild()); await page.waitForTimeout(150);
  const r = await ev(() => { const X = __stamp.X; return {empty: X.empty, parts: X.parts?.length, tris: X.parts?.[0].tris.length} });
  ok(`${k} builds`, !r.empty && r.parts >= 1 && r.tris > 100);
  ok(`${k} lists its parts for export`, await ev(() => document.querySelectorAll('#sp-which option').length === __stamp.X.parts.length + (__stamp.X.parts.length > 1 ? 1 : 0)));
  if (process.env.SHOTS) await page.screenshot({path: `${process.env.SHOTS}/${k.replace(/[^a-z0-9]+/gi, '-')}.png`}) }
ok('no id is used twice on the page', await ev(() => { const s = new Set(); return [...document.querySelectorAll('[id]')].every(e => !s.has(e.id) && s.add(e.id)) }));
await ev(() => __stamp.pre('Square stamp with dots'));
ok('the whole stamp shows holder, base and pad sections', await ev(() => ['holder', 'base', 'pad'].every(t => document.querySelector(`#tool-stamps details[data-t="${t}"]`)) && !document.querySelector('#tool-stamps details[data-t="roller"]')));
ok('the whole stamp makes four parts to export (two colours of the holder)', await ev(() => __stamp.X.parts.length === 4));
await page.click('#tool-stamps [data-seg="dock"][data-val="L"]'); await page.waitForTimeout(700);
ok('the large peg makes a bigger base', await ev(() => __stamp.P.dk === 50 && __stamp.X.parts.find(p => p.name === 'Stamp base').W >= 54));
await ev(() => __stamp.set({dock: 'M', item: 'roller', rpat: 'ribs'})); await page.waitForTimeout(500);
ok('the roller shows its own section and no holder section', await ev(() => !!document.querySelector('#tool-stamps details[data-t="roller"]') && !document.querySelector('#tool-stamps details[data-t="holder"]')));
// pattern thumbnails
await ev(() => __stamp.pre('Spare pads, honeycomb'));
ok('every pad pattern has a thumbnail', await ev(() => document.querySelectorAll('#tool-stamps .shp.pat button').length === 9 && [...document.querySelectorAll('#tool-stamps .shp.pat button')].every(b => b.querySelector('svg path'))));
await page.click('#tool-stamps .shp.pat button[data-pat="waves"]'); await page.waitForTimeout(600);
ok('a thumbnail picks the pattern and shows its name', await ev(() => __stamp.P.ptype === 'waves' && document.querySelector('#sp-patname').textContent === 'Waves' && document.querySelector('.shp.pat button[data-pat="waves"]').getAttribute('aria-pressed') === 'true'));
await ev(() => __stamp.set({item: 'roller'})); await page.waitForTimeout(400);
ok('the roller patterns have thumbnails too', await ev(() => document.querySelectorAll('#tool-stamps .shp.pat button').length === 7));
await ev(() => __stamp.pre('Ball grip, easy to hold')); await page.waitForTimeout(700);
ok('the ball grip example makes a wide holder', await ev(() => __stamp.P.endcap === 'ball' && __stamp.X.parts.some(p => p.W >= 54)));
await page.click('#tool-stamps [data-seg="endcap"][data-val="none"]'); await page.waitForTimeout(600);
ok('a plain end brings the old grip back', await ev(() => __stamp.P.endcap === 'none' && !document.querySelector('#spp-ew')));
// the picture
await ev(() => __stamp.set({item: 'roller', rpat: 'ribs'})); await page.waitForTimeout(400);
await page.setInputFiles('#sp-svg', {name: 'heart.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG)}); await page.waitForTimeout(800);
ok('a picture can be loaded for the roller', await ev(() => __stamp.P.rpat === 'svg' && !!__stamp.P.svg && __stamp.P.svg.all.length > 0));
await ev(() => __stamp.set({item: 'pad', ptype: 'svg', pshape: 'follow', pmar: 3, psz: 30})); await page.waitForTimeout(700);
ok('the pad follows the shape of the picture', await ev(() => { const p = __stamp.X.parts[0]; return p.W > 30 && p.W < 42 && p.D > 28 && p.D < 42 && Math.abs(p.W - p.D) < 12 }));
await ev(() => __stamp.set({item: 'kit', pshape: 'follow'})); await page.waitForTimeout(700);
ok('the base is built round that pad', await ev(() => __stamp.X.parts.some(p => p.name === 'Stamp base')));
await ev(() => __stamp.set({item: 'base', curve: 'rock', cr: 80})); await page.waitForTimeout(700);
ok('a rocker base is thicker in the middle than a flat one', await ev(() => { const a = __stamp.X.parts[0].H; __stamp.set({curve: 'flat'}); __stamp.rebuild(); return a > __stamp.X.parts[0].H + .5 }));
await ev(() => __stamp.set({item: 'kit', curve: 'flat'})); await page.waitForTimeout(700);
await page.selectOption('#sp-which', 'all');
const stl = await ev(() => __stamp.out('stl', 'all').length), step = await ev(() => String(__stamp.out('step', 'p2').length));
ok('STL export of all parts', stl > 5000); ok('STEP export of the base', +step > 1000);
ok('design round trip, with the picture', await ev(() => { const a = JSON.stringify(__stamp.P); __stamp.set({rn: 5}); __stamp.set(JSON.parse(a)); return JSON.stringify(__stamp.P) === a }));
// saving: a pad with the user's own picture is kept in My designs and comes back
await ev(() => __stamp.set({item: 'pad', ptype: 'svg', pshape: 'follow'}));
await page.keyboard.press('Control+s'); await page.waitForSelector('#sh-n'); await page.fill('#sh-n', 'Heart pad'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
ok('a pad design is saved in My designs with its picture', await ev(() => { const l = JSON.parse(localStorage.getItem('playforge-designs') || '[]').filter(q => q.tool === 'stamps' && q.name === 'Heart pad'); return l.length === 1 && JSON.parse(l[0].json).svg?.all?.length > 0 }));
await ev(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
await ev(() => __stamp.set({item: 'roller', rpat: 'dots'}));
await page.keyboard.press('Control+s'); await page.waitForSelector('#sh-n'); await page.click('button[data-load]'); await page.waitForTimeout(500);
ok('and it opens again later', await ev(() => __stamp.P.item === 'pad' && __stamp.P.pshape === 'follow' && !!__stamp.P.svg));
ok('the art library lists Stamps in Send to', await ev(() => ArtLib.targets.has('stamps')));
await ev(() => ArtLib.add({name: 'Star', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#000" d="M50 5l12 28 30 3-23 20 7 30-26-16-26 16 7-30L8 36l30-3z"/></svg>'}));
await ev(() => { const q = ArtLib.items[0]; ArtLib.go('stamps', q.svg, q.name) }); await page.waitForTimeout(900);
ok('Send to puts a library picture on the pad', await ev(() => __stamp.P.ptype === 'svg' && __stamp.P.svg.all.length === 1));
ok('Stamps has a rail link', await ev(() => !!document.querySelector('.tools a[href="#stamps"]')));
ok('no errors on the page', bad.length === 0); bad.forEach(b => console.log('  ' + b));
console.log(fails ? `${fails} of ${n} failed` : `All ${n} stamp page checks passed`);
await browser.close(); server.close(); process.exit(fails ? 1 : 0);
