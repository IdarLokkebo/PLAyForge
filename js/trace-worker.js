/* Traces a picture into an SVG, away from the page so it stays responsive.
   Gets {id, w, h, buf (RGBA), o (the settings)}; answers {id, svg, paths, colours} or {id, error}. */
importScripts('../vendor/imagetracer.min.js');

const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function prepare(d, w, h, o) {
  const n = w * h, bg = [255, 255, 255];
  const k = o.contrast ? (259 * (o.contrast * 2.55 + 255)) / (255 * (259 - o.contrast * 2.55)) : 1;
  for (let i = 0; i < n; i++) {
    const j = i * 4, a = d[j + 3] / 255;
    let r = d[j] * a + bg[0] * (1 - a), g = d[j + 1] * a + bg[1] * (1 - a), b = d[j + 2] * a + bg[2] * (1 - a);
    if (k !== 1) { r = k * (r - 128) + 128; g = k * (g - 128) + 128; b = k * (b - 128) + 128 }
    if (o.mode !== 'colour') { const y = .299 * r + .587 * g + .114 * b; r = g = b = y }
    if (o.mode === 'bw') { r = g = b = (r >= o.threshold ? 255 : 0) }
    if (o.invert) { r = 255 - r; g = 255 - g; b = 255 - b }
    d[j] = r; d[j + 1] = g; d[j + 2] = b; d[j + 3] = 255 }
}
// drops the slivers and specks the tracer leaves along edges: a part with no area breaks the 3D tools
const area = pts => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1] } return Math.abs(a) / 2 };
function solid(dd, min) {
  const keep = [];
  for (const sub of dd.split(/(?=M\s)/)) {
    const n = (sub.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) || []).map(Number), pts = [];
    for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
    if (pts.length >= 4 && area(pts) >= min) keep.push(sub.trim()) }
  return keep.join(' ') }
const unit = s => 2 ** (s / 20) / 4; // smoothness 0..100 -> 0.25..8

onmessage = ev => {
  const {id, w, h, buf, o} = ev.data;
  try {
    const d = new Uint8ClampedArray(buf); prepare(d, w, h, o);
    const t = unit(o.smooth), opt = {ltres: t, qtres: t, pathomit: o.speckle, rightangleenhance: o.smooth < 15, colorsampling: 2, numberofcolors: o.mode === 'bw' ? 2 : o.colours,
      mincolorratio: 0, colorquantcycles: 3, layering: o.stacked ? 0 : 1, strokewidth: 0, linefilter: false, scale: 1, roundcoords: o.decimals, viewbox: true, desc: false, lcpr: 0, qcpr: 0,
      blurradius: o.blur, blurdelta: Math.round(300 - 3 * o.edge)};
    if (o.mode === 'bw') opt.pal = [{r: 0, g: 0, b: 0, a: 255}, {r: 255, g: 255, b: 255, a: 255}];
    const raw = ImageTracer.imagedataToSVG({width: w, height: h, data: d}, opt);
    // the corner colour is the background
    const px = (x, y) => { const j = (y * w + x) * 4; return [d[j], d[j + 1], d[j + 2]] }, cs = [px(0, 0), px(w - 1, 0), px(0, h - 1), px(w - 1, h - 1)];
    const bgc = cs.find(c => cs.filter(q => dist(q, c) < 40).length >= 3) || null;
    const out = []; const seen = new Set(); let dropped = 0;
    const re = /<path fill="rgb\((\d+),(\d+),(\d+)\)"[^>]*? opacity="([\d.]+)" d="([^"]*)"/g; let m;
    while ((m = re.exec(raw))) {
      const c = [+m[1], +m[2], +m[3]], op = +m[4], dd = solid(m[5].trim(), Math.max(.6, o.speckle));
      if (op < .05 || !dd) continue;
      const white = c[0] > 245 && c[1] > 245 && c[2] > 245;
      if (o.mode === 'bw' && (o.invert ? !white : white)) { dropped++; continue }           // black and white: only the ink is kept
      if (o.removeBg && bgc && dist(c, bgc) < 40) {
        const nums = dd.match(/-?\d+(\.\d+)?/g).map(Number); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let i = 0; i + 1 < nums.length; i += 2) { x0 = Math.min(x0, nums[i]); x1 = Math.max(x1, nums[i]); y0 = Math.min(y0, nums[i + 1]); y1 = Math.max(y1, nums[i + 1]) }
        if (x1 - x0 > w * .9 && y1 - y0 > h * .9) { dropped++; continue }
      }
      const f = hex(...c); seen.add(f);
      out.push(`<path fill="${f}"${op < .995 ? ` fill-opacity="${op}"` : ''} d="${dd.replace(/\s+/g, ' ').replace(/ ?([MLQZ]) ?/g, '$1')}"/>`) }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n${out.join('\n')}\n</svg>\n`;
    postMessage({id, svg, paths: out.length, colours: seen.size, dropped});
  } catch (e) { postMessage({id, error: String(e && e.message || e)}) }
};
