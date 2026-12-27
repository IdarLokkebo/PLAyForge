// Opens the Frames tab in Chrome and checks many frames: closed parts, colours that never share space,
// pieces that hang together and fit the bed, and pieces that add up to the whole frame.
import {chromium} from 'playwright-core';
import {serve} from '../tools/serve.mjs';

const server = await serve(0), url = `http://127.0.0.1:${server.address().port}/`, bad = [];
const browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport: {width: 1360, height: 860}}); page.setDefaultTimeout(15000);
page.on('pageerror', e => bad.push('Page error: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad.push('Console: ' + m.text()) });
await page.goto(url + '#frames', {timeout: 60000});
await page.waitForFunction(() => window.__frame?.X, null, {timeout: 60000});

const check = () => page.evaluate(async () => {
  const w = await sharedManifold(), X = __frame.X, P = __frame.P, why = [], made = [];
  const solid = t => { const m = new w.Mesh({numProp: 3, vertProperties: t.slice(), triVerts: new Uint32Array(t.length / 3).map((_, i) => i)}); m.merge(); const s = new w.Manifold(m); made.push(s); return s };
  const open = t => { const id = new Map(), E = new Map(), f = []; for (let i = 0; i < t.length; i += 3) { const k = [0, 1, 2].map(j => Math.round(t[i + j] * 1e4)).join(); if (!id.has(k)) id.set(k, id.size); f.push(id.get(k)) }
    for (let i = 0; i < f.length; i += 3) { if (f[i] === f[i + 1] || f[i + 1] === f[i + 2] || f[i] === f[i + 2]) continue; for (let j = 0; j < 3; j++) { const a = f[i + j], b = f[i + (j + 1) % 3]; if (E.get(b + '_' + a)) E.set(b + '_' + a, E.get(b + '_' + a) - 1); else E.set(a + '_' + b, (E.get(a + '_' + b) || 0) + 1) } } let n = 0; E.forEach(v => n += v); return n };
  let total = 0;
  for (const p of X.pieces) {
    const S = p.print.map(b => solid(b.tris));
    if (!S.length) why.push(p.name + ' is empty');
    p.print.forEach((b, i) => { const n = open(b.tris); if (n) why.push(`${p.name}: ${n} open edges`); if (S[i].isEmpty() || S[i].volume() <= 0) why.push(`${p.name}: bad body`) });
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const o = S[i].intersect(S[j]); made.push(o); if (o.volume() > .01) why.push(`${p.name}: colours overlap ${o.volume().toFixed(3)} mm3`) }
    const u = S.length > 1 ? w.Manifold.union(S) : S[0]; if (S.length > 1) made.push(u);
    const parts = u.decompose(), loose = parts.map(q => q.volume()).filter(v => v > .02); parts.forEach(q => q.delete()); if (loose.length > 1) why.push(`${p.name}: ${loose.length} loose bits (${loose.sort((a, b) => a - b).slice(0, 3).map(v => v.toFixed(2))})`);
    if (!p.loose) total += u.volume();
    const bb = u.boundingBox(); if (Math.abs(bb.min[2]) > .001) why.push(`${p.name} is not on the plate`);
    if (P.make !== 'whole' && (bb.min[0] < -P.bedX / 2 || bb.max[0] > P.bedX / 2 || bb.min[1] < -P.bedY / 2 || bb.max[1] > P.bedY / 2)) why.push(`${p.name} is off the bed`);
  }
  // pieces on one plate keep apart
  for (let i = 0; i < X.pieces.length; i++) for (let j = i + 1; j < X.pieces.length; j++) { const a = X.pieces[i], b = X.pieces[j]; if (a.plate === b.plate && !(a.inside !== b.inside) && a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.d && b.y < a.y + a.d) why.push(`${a.name} and ${b.name} lie on top of each other`) }
  // parts laid in the opening of a frame, and turn-clips in place, may not touch the frame
  const frame = X.pieces.filter(p => !p.loose), hit = (a, b) => { const A = solid(a), B = solid(b), o = A.intersect(B); made.push(o); return o.volume() > .01 };
  for (const p of X.pieces.filter(p => p.inside)) if (frame[0].print.some(b => hit(b.tris, p.print[0].tris))) why.push(`${p.name} touches the frame on the plate`);
  const F = X.clips.length ? frame.flatMap(p => p.bodies.map(b => solid(b.tris))) : [], C = X.clips.map(solid);
  C.forEach((c, i) => { if (F.some(f => { const o = c.intersect(f); made.push(o); return o.volume() > .01 })) why.push(`Clip ${i + 1} cuts into the frame`); C.slice(i + 1).forEach(d => { const o = c.intersect(d); made.push(o); if (o.volume() > .01) why.push('Two clips overlap') }) });
  if (X.clips.length) { // every clip has its screw hole: the frame is solid round it and empty in it
    const {r, d} = X.fix; X.clips.forEach((t, i) => { let x = 0, y = 0, far = -1; const v = []; for (let j = 0; j < t.length; j += 3) v.push([t[j], t[j + 1]]);
      for (const [px, py] of v) { const e = Math.max(Math.abs(px) - X.A, Math.abs(py) - X.B); if (e > far) far = e }
      const out = v.filter(([px, py]) => Math.max(Math.abs(px) - X.A, Math.abs(py) - X.B) > far - .01)[0], side = Math.abs(out[0]) - X.A > Math.abs(out[1]) - X.B, cw = Math.max(P.clipW, P.screwD + 3.5);
      const mid = k => { const q = v.map(p => p[k]); return (Math.min(...q) + Math.max(...q)) / 2 }; x = side ? out[0] - Math.sign(out[0]) * cw / 2 : mid(0); y = side ? mid(1) : out[1] - Math.sign(out[1]) * cw / 2;
      const tube = (R, h) => { const a = w.Manifold.cylinder(h, R, R, 32), b = a.translate([x, y, 0]); made.push(a, b); return b }, vol = m => F.reduce((s, f) => { const o = m.intersect(f); made.push(o); return s + o.volume() }, 0);
      const inn = vol(tube(r * .95, d - .05)), full = tube(r + 1, d), all = vol(full), want = full.volume() - Math.PI * r * r * d;
      if (inn > .01) why.push(`Clip ${i + 1} has no clear screw hole`); if (all < want * .97) why.push(`The screw of clip ${i + 1} breaks into something (${(all / want).toFixed(2)})`) }) }
  made.forEach(m => m.delete());
  return {why, total, pieces: X.pieces.length - X.loose, loose: X.loose, plates: X.plates, notes: X.notes, ms: Math.round(X.ms)} });

const leaf = {kind: 'motif', shape: 'Laurel leaf', size: 14, gap: 18}, variants = [...(await page.evaluate(() => __frame.PRE)).map(k => [k, `__frame.pre(${JSON.stringify(k)})`]),
  ['Four sides, pins, on edge', "__frame.pre('Leaf vine');__frame.set({make:'sides',joint:'pins',lay:'edge'})"],
  ['Four sides, glue, flat lip', "__frame.pre('Leaf vine');__frame.set({make:'sides',joint:'glue',lip:'flat'})"],
  ['Diagonal of the bed', "__frame.pre('Canvas floater');__frame.set({diag:true})"],
  ['Very large, on edge', "__frame.pre('Large canvas');__frame.set({w:1200,h:900,lay:'edge',joint:'pins'})"],
  ['Engraved and coloured', `__frame.pre('Laurel');__frame.set({orn:[${JSON.stringify({...leaf, mode: 'engrave', d: 1})},${JSON.stringify({...leaf, shape: 'Palmette', where: 'centres', mode: 'flush', d: .6, slot: 1})}]})`],
  ['Clips, one piece', "__frame.pre('Leaf vine');__frame.set({clips:true,hang:'key'})"],
  ['Clips, keys, keyholes', "__frame.pre('Baroque');__frame.set({clips:true})"],
  ['Shadow box', "__frame.pre('Shadow box')"],
  ['Shadow box, four sides', "__frame.pre('Shadow box');__frame.set({make:'sides',w:215,h:225})"],
  ['Clips, many pieces, pins', "__frame.pre('Large canvas');__frame.set({clips:true,joint:'pins',orn:[]})"],
  ['Clips, many pieces, keys', "__frame.pre('Large canvas');__frame.set({clips:true,fixGap:60,orn:[]})"],
  ['Clips, small picture', "__frame.pre('Plain gallery');__frame.set({w:40,h:50,clips:true,make:'sides'})"],
  ['Clips, too narrow', "__frame.pre('Plain gallery');__frame.set({pw:12,clips:true})"],
  ['Floater, glue, close screws', "__frame.pre('Canvas floater');__frame.set({joint:'glue',fixGap:40,w:400,h:900})"],
  ['Floater, thin ledge, one piece', "__frame.pre('Canvas floater');__frame.set({w:100,h:150,ledgeT:1.6})"],
  ['Tiny frame', "__frame.pre('Plain gallery');__frame.set({w:40,h:50,pw:10,ph:10,rabW:2.5,rabD:3})"],
  ...(await page.evaluate(() => Object.keys(FRAME_PROFILES))).map(k => ['Profile: ' + k, `__frame.pre('Leaf vine');__frame.set({make:'sides',nodes:FRAME_PROFILES[${JSON.stringify(k)}].map(([x,y,c])=>({x,y,c}))})`])];
// PART=1/3 runs one third of the frames and PART=page only the page itself, so they can run side by side
const only = process.env.PART || '', [part, of] = only === 'page' ? [0, 1] : (only || '1/1').split('/').map(Number);
for (const [name, js] of variants.filter((_, i) => i % of === part - 1)) {
  await page.evaluate(js); await page.evaluate(() => __frame.rebuild());
  const r = await check(), st = await page.textContent('#fr-st'); if (/could not|too small/.test(st)) r.why.push(st);
  if (r.why.length) bad.push(`${name}: ${[...new Set(r.why)].slice(0, 8).join('; ')}`);
  console.log(r.why.length ? 'FAIL' : 'ok  ', name, '-', `${r.pieces} pieces, ${r.loose} keys or pins, ${r.plates} plates, ${r.ms} ms`, r.notes.length ? `(${r.notes.join(' | ')})` : '');
}
if (!only || only === 'page') {
// cutting without joints must not lose or add material
const vol = async o => { await page.evaluate(o => { __frame.pre('Leaf vine'); __frame.set(o); __frame.rebuild() }, o); return (await check()).total };
const a = await vol({make: 'whole'}), b = await vol({make: 'sides', joint: 'glue'}); if (Math.abs(a - b) > a * 1e-4) bad.push(`Four sides hold ${b.toFixed(1)} mm3, the whole frame ${a.toFixed(1)}`); else console.log('ok   the four sides add up to the whole frame');

// a profile of your own: change a point, save it, pick another one, and get it back after a reload
await page.evaluate(() => __frame.pre('Leaf vine'));
await page.click('#tool-frames [data-act="pt-next"]'); await page.click('#tool-frames [data-act="pt-add"]'); await page.fill('#fr-n-y', '15'); await page.fill('#fr-pname', 'Test profile'); await page.click('#tool-frames [data-act="prof-save"]');
const own = await page.evaluate(() => JSON.stringify(__frame.P.nodes)); await page.click('#tool-frames [data-prof="Flat"]'); await page.waitForTimeout(700); await page.reload({timeout: 60000}); await page.waitForFunction(() => window.__frame?.X, null, {timeout: 60000});
await page.click('#tool-frames [data-mine="0"]'); if (await page.evaluate(() => JSON.stringify(__frame.P.nodes)) !== own) bad.push('A saved profile did not come back the same'); else console.log('ok   own profile saved and loaded');
for (const id of ['fr-stl', 'fr-step', 'fr-mf3']) { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#' + id)]); console.log('ok  ', 'saved', d.suggestedFilename()); }

}
await browser.close(); server.close();
bad.forEach(b => console.log('FAIL', b)); console.log(bad.length ? `${bad.length} problems` : 'All frames passed'); process.exit(bad.length ? 1 : 0);
