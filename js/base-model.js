/* Base maker: reading a model to preview on the base (STL, OBJ and 3MF), and placing it.
   Every reader gives a Float32Array of triangles, nine numbers each, in the file's own units. */
globalThis.BaseModel = (() => {
const text = b => new TextDecoder().decode(b);

function stl(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), n = b.byteLength >= 84 ? dv.getUint32(80, true) : 0;
  if (b.byteLength >= 84 && 84 + 50 * n === b.byteLength) { const o = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) o[i * 9 + j] = dv.getFloat32(84 + i * 50 + 12 + j * 4, true); return o }
  const s = text(b), v = [], re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m; while ((m = re.exec(s))) v.push(+m[1], +m[2], +m[3]);
  if (!v.length || v.length % 9) throw new Error('That STL file could not be read.'); return Float32Array.from(v) }

function obj(b) {
  const v = [], o = []; for (const l of text(b).split(/\r?\n/)) { if (l[0] === 'v' && l[1] === ' ') { const p = l.trim().split(/\s+/); v.push([+p[1], +p[2], +p[3]]) }
    else if (l[0] === 'f' && l[1] === ' ') { const f = l.trim().split(/\s+/).slice(1).map(t => { let i = parseInt(t, 10); return i < 0 ? v.length + i : i - 1 }); for (let k = 1; k + 1 < f.length; k++) for (const i of [f[0], f[k], f[k + 1]]) { if (!v[i]) throw new Error('That OBJ file has a face with a missing point.'); o.push(...v[i]) } } }
  if (!o.length) throw new Error('That OBJ file has no faces.'); return Float32Array.from(o) }

async function inflate(d) { // stops early when a small packed file would grow far beyond any real model
  const r = new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
  for (;;) { const {done, value} = await r.read(); if (done) break; n += value.length; if (n > 300e6) { r.cancel(); throw new Error('That file unpacks to far more than any model needs.') } parts.push(value) }
  const o = new Uint8Array(n); let k = 0; for (const q of parts) { o.set(q, k); k += q.length } return o }
async function unzip(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.byteLength - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('That is not a zip file.');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
  for (let i = 0; i < n; i++) { if (dv.getUint32(p, true) !== 0x02014b50) break; const meth = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true), name = text(b.subarray(p + 46, p + 46 + nl));
    const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), raw = b.subarray(ds, ds + cs); out[name] = {get: async () => meth === 0 ? raw : meth === 8 ? inflate(raw) : Promise.reject(new Error('That zip uses a packing this reader does not know.'))}; p += 46 + nl + xl + cl }
  return out }

async function mf3(b) {
  const z = await unzip(b), names = Object.keys(z).filter(k => /\.model$/i.test(k)); if (!names.length) throw new Error('That 3MF file has no model in it.');
  const UN = {micron: .001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000}, objs = {}; let main = names.find(k => /^3D\/3dmodel\.model$/i.test(k)) || names[0], unit = 1;
  for (const f of names) { const d = new DOMParser().parseFromString(text(await z[f].get()), 'application/xml'); if (d.querySelector('parsererror')) throw new Error('That 3MF file could not be read.');
    if (f === main) unit = UN[d.documentElement.getAttribute('unit') || 'millimeter'] || 1;
    for (const o of d.getElementsByTagName('object')) { const id = o.getAttribute('id'), me = o.getElementsByTagName('mesh')[0], e = {};
      if (me) { e.v = [...me.getElementsByTagName('vertex')].map(q => [+q.getAttribute('x'), +q.getAttribute('y'), +q.getAttribute('z')]); e.t = [...me.getElementsByTagName('triangle')].map(q => [+q.getAttribute('v1'), +q.getAttribute('v2'), +q.getAttribute('v3')]) }
      else e.c = [...o.getElementsByTagName('component')].map(q => ({id: q.getAttribute('objectid'), path: (q.getAttribute('p:path') || q.getAttribute('path') || '').replace(/^\//, '') || f, m: q.getAttribute('transform')}));
      objs[f + '#' + id] = e }
    if (f === main) objs.__items = [...d.getElementsByTagName('item')].map(q => ({id: q.getAttribute('objectid'), m: q.getAttribute('transform')})) }
  const mul = (A, B) => { const r = new Array(12).fill(0), a = [A.slice(0, 3), A.slice(3, 6), A.slice(6, 9), A.slice(9)], bm = [B.slice(0, 3), B.slice(3, 6), B.slice(6, 9), B.slice(9)]; // row-vector convention: x' = x * M
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { let s = i === 3 ? bm[3][j] : 0; for (let k = 0; k < 3; k++) s += a[i][k] * bm[k][j]; r[i * 3 + j] = s } return r };
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], pm = s => s ? s.trim().split(/\s+/).map(Number) : I, out = [];
  const emit = (key, M, depth) => { const o = objs[key]; if (!o || depth > 8) return; if (o.v) { for (const t of o.t) for (const i of t) { const p = o.v[i]; if (!p) continue; out.push(p[0] * M[0] + p[1] * M[3] + p[2] * M[6] + M[9], p[0] * M[1] + p[1] * M[4] + p[2] * M[7] + M[10], p[0] * M[2] + p[1] * M[5] + p[2] * M[8] + M[11]) } } else for (const c of o.c) emit(c.path + '#' + c.id, mul(pm(c.m), M), depth + 1) };
  for (const it of objs.__items || []) emit(main + '#' + it.id, pm(it.m), 0);
  if (!out.length) for (const k of Object.keys(objs)) if (objs[k].v) emit(k, I, 0);
  if (!out.length) throw new Error('That 3MF file has no mesh in it.'); return Float32Array.from(out, v => v * unit) }

async function read(file) {
  if (file.size > 150e6) throw new Error('That file is too big for the preview (over 150 MB).');
  const b = new Uint8Array(await file.arrayBuffer()), n = (file.name || '').toLowerCase(); let t;
  if (n.endsWith('.stl')) t = stl(b); else if (n.endsWith('.obj')) t = obj(b); else if (n.endsWith('.3mf')) t = await mf3(b); else throw new Error('Use an STL, OBJ or 3MF file.');
  if (t.length < 9 || t.length > 9 * 4e6) throw new Error('That model is empty or far too big for the preview.'); return t }

/* where the model goes: up-axis fix, lean forward and sideways, turn, scale, then set down on the base */
function place(tris, m, top) {
  const T = THREE, U = new T.Matrix4(); if (m.up === 'y') U.makeRotationX(Math.PI / 2); else if (m.up === 'x') U.makeRotationY(-Math.PI / 2); else if (m.up === '-z') U.makeRotationX(Math.PI);
  const rad = d => d * Math.PI / 180, R = new T.Matrix4().makeRotationZ(rad(m.yaw)).multiply(new T.Matrix4().makeRotationY(rad(m.roll))).multiply(new T.Matrix4().makeRotationX(rad(m.pitch))).multiply(U), S = new T.Matrix4().makeScale(m.scale / 100, m.scale / 100, m.scale / 100);
  const A = S.clone().multiply(R), e = A.elements, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < tris.length; i += 3) { const x = tris[i], y = tris[i + 1], z = tris[i + 2], p = [e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z]; for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k] } }
  const t = new T.Matrix4().makeTranslation(m.x - (lo[0] + hi[0]) / 2, m.y - (lo[1] + hi[1]) / 2, top + m.lift - lo[2]);
  return {M: t.multiply(A), size: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], zTop: top + m.lift + hi[2] - lo[2]} }

// the model seen from above: convex outline of its points, and the same from the front
function hull(tris, M, ax = 0, bx = 1) {
  const e = M.elements, P = [], step = Math.max(1, Math.floor(tris.length / 3 / 30000)) * 3;
  for (let i = 0; i < tris.length; i += step) { const x = tris[i], y = tris[i + 1], z = tris[i + 2], v = [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; P.push([v[ax], v[bx]]) }
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p) }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p) }
  return lo.slice(0, -1).concat(up.slice(0, -1)) }
return {read, parse: {stl, obj, mf3}, place, hull} })();
