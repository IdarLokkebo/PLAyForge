// Trace (picture to SVG), the art library, Send to, and the SVG 3D tab, in Chrome.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(30000);
page.on('pageerror', e => bad.push('Page error: ' + e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
page.on('response', r => { if (r.status() === 404 && !/favicon/.test(r.url())) bad.push('404: ' + r.url()) }); page.on('console', m => { if (m.type() === 'error' && !/favicon|status of 429/.test(m.text())) bad.push('Console: ' + m.text()) });
const ok = (name, v) => { if (!v) bad.push(name); console.log(v ? 'ok  ' : 'FAIL', name) }, ev = (f, a) => page.evaluate(f, a);
const traced = () => page.waitForFunction(() => window.__trace && !__trace.busy && __trace.OUT, null, {timeout: 30000});
const settle = async () => { await page.waitForTimeout(450); await page.waitForFunction(() => !__trace.busy, null, {timeout: 30000}) };

await page.goto(url + '#trace', {timeout: 60000}); await page.waitForFunction(() => window.__trace);
ok('the Trace tab is on the rail and opens', await ev(() => !!document.querySelector('.tools a[href="#trace"]') && !document.getElementById('tool-trace').hidden));
ok('the empty preview invites you to open a picture', await ev(() => !document.getElementById('tr-empty').hidden));

// a picture: a red circle and a blue square with a hole, on white
await ev(async () => {
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 200);
  x.fillStyle = '#d02020'; x.beginPath(); x.arc(90, 100, 60, 0, 7); x.fill(); x.fillStyle = '#2040c0'; x.fillRect(170, 40, 100, 120); x.fillStyle = '#fff'; x.fillRect(200, 80, 40, 40);
  const b = await new Promise(r => c.toBlob(r, 'image/png')); await __trace.open(new File([b], 'shapes.png', {type: 'image/png'})) });
await traced(); await settle(); await ev(() => __trace.set({removeBg: true})); await settle();
let o = await ev(() => ({svg: __trace.OUT.svg, paths: __trace.OUT.paths, colours: __trace.OUT.colours}));
ok(`a picture is traced into shapes (${o.paths} shapes, ${o.colours} colours)`, o.paths >= 2 && o.colours >= 2 && /viewBox="0 0 300 200"/.test(o.svg));
ok('the background is left out', !/<path fill="#f[0-9a-f]f[0-9a-f]f[0-9a-f]"[^>]* d="M0 0/i.test(o.svg));
ok('the result is plain filled shapes (no strokes, no scripts)', !/stroke|<script|onload/i.test(o.svg));
ok('the traced picture is shown', await ev(() => document.getElementById('tr-out').complete && document.getElementById('tr-out').naturalWidth > 0));
await page.screenshot({path: '/tmp/trace-1.png'}); (await import('node:fs')).writeFileSync('/tmp/traced.svg', o.svg);

// every preset runs
for (const k of await ev(() => __trace.BUILT)) { await ev(k => __trace.pre(k), k); await page.waitForTimeout(400); await page.waitForFunction(() => !__trace.busy, null, {timeout: 30000}); const n = await ev(() => __trace.OUT.paths); ok(`preset ${k}: ${n} shapes`, n > 0) }
await ev(() => __trace.pre('silhouette')); await settle(); ok('black and white keeps only the dark shapes', await ev(() => !/fill="#(?!000000)/.test(__trace.OUT.svg) && __trace.OUT.paths > 0));

// undo
const m0 = await ev(() => __trace.P.colors); await ev(() => __trace.set({colors: 5})); await settle(); await page.click('#tr-undo'); await settle();
ok('undo brings the settings back', await ev(() => __trace.P.colors) === m0);

// saving a preset of your own
await page.fill('#tr-pn', 'My look'); await page.press('#tr-pn', 'Enter');
ok('a preset of your own is saved', await ev(() => JSON.parse(localStorage.getItem('playforge-trace-presets')).some(q => q.name === 'My look')));

// the art library and Send to
await ev(() => __trace.pre('logo')); await settle();
await page.click('#tr-lib'); ok('Add to library keeps the drawing', await ev(() => ArtLib.items.length === 1 && /<svg/.test(ArtLib.items[0].svg)));
await page.click('#tr-send'); ok('Send to lists the tools that take an SVG', await ev(() => [...document.querySelectorAll('#artlib .sendto button')].map(b => b.dataset.go).sort().join()) === 'art,bases,coins,frames,illusions,knives,plaques,sewing,stamps,svg3d,thermo,vessels');
await page.click('#artlib [data-go=coins]'); await page.waitForTimeout(800);
ok('Send to opens the Coins tool with the drawing on the coin', await ev(() => location.hash === '#coins' && JSON.stringify(__coin.P).includes('"kind":"svg"')));
await page.waitForTimeout(4000);
for (const [id, chk] of [['frames', () => JSON.stringify(__frame.P).includes('"kind":"svg"')], ['art', () => JSON.stringify(__art.P).includes('"kind":"svg"')], ['plaques', () => JSON.stringify(__plaque.P).includes('"kind":"svg"')]]) {
  await ev(id => ArtLib.go(id, ArtLib.items[0].svg, 'Sent'), id); await page.waitForTimeout(2500); const okk = await ev(chk); ok(`Send to ${id}`, okk); if (!okk) console.log(await ev(() => [...document.querySelectorAll('.msg')].map(m => m.textContent).filter(Boolean).join(' | '))) }

// a tool's own SVG button offers the library first
await page.evaluate(() => { location.hash = '#coins' }); await page.waitForTimeout(200);
await ev(() => document.getElementById('c-svg').click()); ok('an SVG button offers the art library first', await page.isVisible('#artlib[open]'));
await page.click('#artlib [data-use]'); await page.waitForTimeout(600); ok('picking from the library adds it', await ev(() => JSON.stringify(__coin.P).split('"kind":"svg"').length > 2));
await page.keyboard.press('Escape');

// the file menu opens the library
await page.evaluate(() => { location.hash = '#trace' }); await page.click('#tool-trace [data-sh=file]'); await page.click('.menu [data-do=artlib]'); ok('File > Art library opens it', await page.isVisible('#artlib[open]')); await page.keyboard.press('Escape');

// SVG 3D
await page.evaluate(() => { location.hash = '#svg3d' }); await page.waitForFunction(() => window.__svg3d.ready, null, {timeout: 60000});
await page.waitForFunction(() => { const w = __svg3d.frame.contentWindow; return w.svg3d && w.svg3d.state.doc }, null, {timeout: 60000});
ok('SVG 3D opens in its tab', await ev(() => !!__svg3d.frame.contentWindow.svg3d.state.doc));
await ev(() => ArtLib.go('svg3d', ArtLib.items[0].svg, 'From trace')); await page.waitForFunction(() => __svg3d.frame.contentWindow.svg3d.state.fileName === 'From trace', null, {timeout: 20000}).catch(() => {});
ok('Send to SVG 3D loads the drawing', await ev(() => __svg3d.frame.contentWindow.svg3d.state.fileName) === 'From trace');
await page.waitForTimeout(1500); await page.screenshot({path: '/tmp/svg3d-1.png'});
await ev(() => document.documentElement.dataset.look = 'light'); 

await browser.close(); server.close();
if (bad.length) { console.log('\nProblems:\n' + bad.join('\n')); process.exit(1) } console.log('\nAll good.');
