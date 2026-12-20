// Opens the real page in Chrome, with the network switched off, and builds every coin preset.
// Uses the Chrome on this computer. Set CHROME to a path if it is not found.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport: {width: 1360, height: 860}});
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('requestfailed', r => bad.push('Could not load ' + r.url()));
page.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
await page.route(u => !u.href.startsWith(url) && !/^(data|blob):/.test(u.protocol), r => { bad.push('Asks for an outside file: ' + r.request().url()); return r.abort(); });

await page.goto(url + '#coins');
await page.waitForFunction(() => window.__coin?.X && window.__star?.R, null, {timeout: 60000});
// the colours of a coin must never share space
const overlap = () => page.evaluate(async () => {
  const w = await sharedManifold(), M = __coin.X.bodies.map(b => { const m = new w.Mesh({numProp: 3, vertProperties: b.tris.slice(), triVerts: new Uint32Array(b.tris.length / 3).map((_, i) => i)}); m.merge(); return new w.Manifold(m); });
  let o = 0; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) o = Math.max(o, M[i].intersect(M[j]).volume());
  return {o, n: M.length, files: __coin.out('stl', 0).length};
});
for (const name of await page.evaluate(() => [].concat(__coin.PRE))) {
  await page.evaluate(k => { __coin.pre(k); __coin.rebuild(); }, name);
  const r = await overlap(), ok = r.n > 0 && r.files > 0 && r.o < .01;
  if (!ok) bad.push(`${name}: overlap ${r.o.toFixed(3)} mm3, ${r.n} bodies`);
  console.log(ok ? 'ok  ' : 'FAIL', name, '-', r.n, 'bodies');
}
// plaques: every preset and the main options, each part closed and colours apart
await page.click('.tools a[href="#plaques"]');
await page.waitForFunction(() => window.__plaque?.X, null, {timeout: 60000});
const plaqueCheck = () => page.evaluate(async () => {
  const w = await sharedManifold(), X = __plaque.X, res = [];
  for (const p of X.parts) {
    const M = p.bodies.map(b => { const m = new w.Mesh({numProp: 3, vertProperties: b.tris.slice(), triVerts: new Uint32Array(b.tris.length / 3).map((_, i) => i)}); m.merge(); return new w.Manifold(m) });
    let o = 0; for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) o = Math.max(o, M[i].intersect(M[j]).volume());
    const bad = M.filter(m => m.isEmpty() || m.volume() <= 0).length;
    res.push({name: p.name, o, bad, n: M.length}) }
  return {res, notes: X.notes} });
const variants = [...(await page.evaluate(() => __plaque.PRE)).map(k => [k, `__plaque.pre(${JSON.stringify(k)})`]),
  ['Halo, nubs, light channels', "__plaque.pre('Backlit badge');__plaque.set({halo:1.5,sk:'nubs',chan:'light',fChan:true})"],
  ['Open channels, thin light, edge on the front', "__plaque.pre('Backlit badge');__plaque.set({chan:'open',lightT:1.2,edgeFront:true})"],
  ['Tray with space behind', "__plaque.pre('Window sign');__plaque.set({behind:6,win:'logo'})"],
  ['Raised layers, open ring', "__plaque.pre('Hexagon glow');__plaque.set({ins:__plaque.P.ins.map(q=>({...q,mode:'raise'}))})"],
  ['Insert only', "__plaque.pre('Backlit badge');__plaque.set({frame:'none'})"]];
for (const [name, js] of variants) {
  await page.evaluate(js); await page.evaluate(() => __plaque.rebuild());
  const r = await plaqueCheck(), ok = r.res.every(q => q.o < .01 && !q.bad && q.n > 0);
  if (!ok) bad.push(`Plaque ${name}: ${JSON.stringify(r.res)}`);
  console.log(ok ? 'ok  ' : 'FAIL', 'Plaque:', name, '-', r.res.map(q => `${q.name} ${q.n} colours`).join(', '), r.notes.length ? `(${r.notes.length} notes)` : '');
}
for (const t of ['stars', 'coins', 'filaments']) { await page.click(`.tools a[href="#${t}"]`); await page.waitForTimeout(250); if (!await page.isVisible('#tool-' + t)) bad.push(t + ' did not open'); }

// a download, as on a normal web page
await page.click('.tools a[href="#stars"]');
for (const id of ['stl', 'step', 'mf3']) { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#' + id)]); console.log('ok  ', 'saved', d.suggestedFilename()); }

await browser.close(); server.close();
bad.forEach(b => console.log('FAIL', b)); console.log(bad.length ? `${bad.length} problems` : 'The page passed'); process.exit(bad.length ? 1 : 0);
