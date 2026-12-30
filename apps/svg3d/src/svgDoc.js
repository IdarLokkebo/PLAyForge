// Editable shape document.
//
// An imported SVG becomes a list of paths with nodes and bezier handles
// that the 2D editor can move. Coordinates stay in SVG units (y down).
//
// doc = { paths: [ { colour, fillRule, subpaths: [ { nodes, segs } ] } ] }
//   nodes: [{ x, y }]                      — anchor points, closed loop
//   segs[k]: from nodes[k] to nodes[k+1]   — { type: 'L' } or { type: 'C', c1, c2 }
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

const EPS = 1e-9;
const same = (a, b) => Math.abs(a.x - b.x) < 1e-7 && Math.abs(a.y - b.y) < 1e-7;
const pt = (v) => ({ x: v.x, y: v.y });

/** Parse SVG text into an editable document. */
export function svgToDoc(svgText) {
  const data = new SVGLoader().parse(svgText);
  const paths = [];
  let skippedStrokes = 0;

  for (const path of data.paths) {
    const style = path.userData?.style ?? {};
    const hasFill = style.fill !== undefined && style.fill !== 'none' && style.fill !== 'transparent';
    if (!hasFill) { skippedStrokes++; continue; }

    const subpaths = [];
    for (const sub of path.subPaths) {
      const sp = curvesToSubpath(sub.curves);
      if (sp && sp.nodes.length >= 2) subpaths.push(sp);
    }
    if (!subpaths.length) continue;
    paths.push({
      colour: '#' + path.color.getHexString(),
      fillRule: style.fillRule === 'evenodd' ? 'EvenOdd' : 'NonZero',
      subpaths,
    });
  }
  return { doc: { paths }, skippedStrokes };
}

function curvesToSubpath(curves) {
  const nodes = [];
  const segs = [];
  const push = (start, seg) => { nodes.push(pt(start)); segs.push(seg); };

  for (const c of curves) {
    if (c.isLineCurve) {
      if (!same(c.v1, c.v2)) push(c.v1, { type: 'L' });
    } else if (c.isCubicBezierCurve) {
      push(c.v0, { type: 'C', c1: pt(c.v1), c2: pt(c.v2) });
    } else if (c.isQuadraticBezierCurve) {
      // Exact conversion: quadratic → cubic
      const q0 = c.v0, q1 = c.v1, q2 = c.v2;
      push(q0, {
        type: 'C',
        c1: { x: q0.x + (2 / 3) * (q1.x - q0.x), y: q0.y + (2 / 3) * (q1.y - q0.y) },
        c2: { x: q2.x + (2 / 3) * (q1.x - q2.x), y: q2.y + (2 / 3) * (q1.y - q2.y) },
      });
    } else {
      // Arcs and anything else: approximate with cubic pieces of ≤ 90°
      const isArc = c.isEllipseCurve;
      const sweep = isArc ? arcSweep(c) : 0;
      const pieces = isArc
        ? Math.max(1, Math.ceil(sweep / (Math.PI / 2) - 1e-6))
        : 8;
      // For arcs, the ideal handle length is 4/3·tan(θ/4) of the radius
      // (θ = angle per piece); plain derivatives would give θ/3.
      const piece = sweep / pieces;
      const fix = isArc && piece > 0 ? ((4 / 3) * Math.tan(piece / 4)) / (piece / 3) : 1;
      for (let i = 0; i < pieces; i++) {
        const t0 = i / pieces, t1 = (i + 1) / pieces;
        const p0 = c.getPoint(t0), p3 = c.getPoint(t1);
        const d0 = deriv(c, t0), d1 = deriv(c, t1);
        const k = ((t1 - t0) / 3) * fix;
        if (!same(p0, p3)) {
          push(p0, {
            type: 'C',
            c1: { x: p0.x + d0.x * k, y: p0.y + d0.y * k },
            c2: { x: p3.x - d1.x * k, y: p3.y - d1.y * k },
          });
        }
      }
    }
  }
  if (!nodes.length) return null;
  // Closed loop: if the last segment already returns to the start as a line, drop it
  const last = curves[curves.length - 1];
  const end = last.getPoint(1);
  if (!same(end, nodes[0])) {
    // final segment goes from the last start to `end`, then a line back home
    nodes.push(pt(end));
    segs.push({ type: 'L' });
  }
  // Remove a trailing zero-length segment
  if (nodes.length > 1 && same(nodes[nodes.length - 1], nodes[0]) && segs[segs.length - 1].type === 'L') {
    nodes.pop();
    segs.pop();
  }
  return { nodes, segs };
}

/** Absolute angle swept by a three.js EllipseCurve (same rules as three.js). */
function arcSweep(c) {
  const TAU = Math.PI * 2;
  let delta = c.aEndAngle - c.aStartAngle;
  const samePoints = Math.abs(delta) < Number.EPSILON;
  while (delta < 0) delta += TAU;
  while (delta > TAU) delta -= TAU;
  if (delta < Number.EPSILON) delta = samePoints ? 0 : TAU;
  if (c.aClockwise === true && !samePoints) delta = delta === TAU ? -TAU : delta - TAU;
  return Math.abs(delta);
}

function deriv(curve, t) {
  const h = 1e-4;
  const a = curve.getPoint(Math.max(0, t - h));
  const b = curve.getPoint(Math.min(1, t + h));
  const dt = Math.min(1, t + h) - Math.max(0, t - h);
  return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
}

// ---------- Bezier helpers ----------

export function bezierPoint(p0, c1, c2, p3, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return {
    x: a * p0.x + b * c1.x + c * c2.x + d * p3.x,
    y: a * p0.y + b * c1.y + c * c2.y + d * p3.y,
  };
}

const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Point on segment k of a subpath at t. */
export function segPoint(sp, k, t) {
  const a = sp.nodes[k];
  const b = sp.nodes[(k + 1) % sp.nodes.length];
  const s = sp.segs[k];
  return s.type === 'C' ? bezierPoint(a, s.c1, s.c2, b, t) : lerp(a, b, t);
}

/** Split segment k at t, inserting a new node. Returns the new node index. */
export function splitSegment(sp, k, t) {
  const n = sp.nodes.length;
  const a = sp.nodes[k];
  const b = sp.nodes[(k + 1) % n];
  const s = sp.segs[k];
  let mid, segA, segB;
  if (s.type === 'C') {
    // de Casteljau
    const p01 = lerp(a, s.c1, t), p12 = lerp(s.c1, s.c2, t), p23 = lerp(s.c2, b, t);
    const p012 = lerp(p01, p12, t), p123 = lerp(p12, p23, t);
    mid = lerp(p012, p123, t);
    segA = { type: 'C', c1: p01, c2: p012 };
    segB = { type: 'C', c1: p123, c2: p23 };
  } else {
    mid = lerp(a, b, t);
    segA = { type: 'L' };
    segB = { type: 'L' };
  }
  sp.nodes.splice(k + 1, 0, mid);
  sp.segs.splice(k, 1, segA, segB);
  return k + 1;
}

/** Remove node i, joining its two neighbouring segments. */
export function deleteNode(sp, i) {
  const n = sp.nodes.length;
  if (n <= 3) return false;
  const prev = (i - 1 + n) % n;
  const sIn = sp.segs[prev];
  const sOut = sp.segs[i];
  let joined;
  if (sIn.type === 'L' && sOut.type === 'L') joined = { type: 'L' };
  else {
    const a = sp.nodes[prev], b = sp.nodes[(i + 1) % n], m = sp.nodes[i];
    joined = {
      type: 'C',
      c1: sIn.type === 'C' ? sIn.c1 : lerp(a, m, 1 / 3),
      c2: sOut.type === 'C' ? sOut.c2 : lerp(m, b, 2 / 3),
    };
  }
  sp.segs[prev] = joined;
  sp.nodes.splice(i, 1);
  sp.segs.splice(i, 1);
  return true;
}

/** Turn a straight segment into a curve (handles on the line), or back. */
export function toggleSegmentType(sp, k) {
  const a = sp.nodes[k];
  const b = sp.nodes[(k + 1) % sp.nodes.length];
  const s = sp.segs[k];
  sp.segs[k] = s.type === 'L' ? { type: 'C', c1: lerp(a, b, 1 / 3), c2: lerp(a, b, 2 / 3) } : { type: 'L' };
}

// ---------- Output ----------

/** Polygons (mm-ready contours, y flipped up) for one path. */
export function pathContours(path, curveDetail = 12) {
  const contours = [];
  for (const sp of path.subpaths) {
    const pts = [];
    const n = sp.nodes.length;
    for (let k = 0; k < n; k++) {
      const a = sp.nodes[k];
      pts.push([a.x, -a.y]);
      if (sp.segs[k].type === 'C') {
        for (let i = 1; i < curveDetail; i++) {
          const p = segPoint(sp, k, i / curveDetail);
          pts.push([p.x, -p.y]);
        }
      }
    }
    if (pts.length >= 3) contours.push(pts);
  }
  return contours;
}

/** Colour groups in the format the geometry code expects. */
export function docToGroups(doc, curveDetail = 12) {
  const groups = new Map();
  doc.paths.forEach((path, index) => {
    if (!groups.has(path.colour)) groups.set(path.colour, { colour: path.colour, shapes: [], pathIndices: [] });
    const g = groups.get(path.colour);
    g.shapes.push({ contours: pathContours(path, curveDetail), fillRule: path.fillRule });
    g.pathIndices.push(index);
  });
  return [...groups.values()];
}

export function pathD(path) {
  const f = (v) => +v.toFixed(3);
  let d = '';
  for (const sp of path.subpaths) {
    const n = sp.nodes.length;
    d += `M${f(sp.nodes[0].x)} ${f(sp.nodes[0].y)}`;
    for (let k = 0; k < n; k++) {
      const b = sp.nodes[(k + 1) % n];
      const s = sp.segs[k];
      d += s.type === 'C'
        ? `C${f(s.c1.x)} ${f(s.c1.y)} ${f(s.c2.x)} ${f(s.c2.y)} ${f(b.x)} ${f(b.y)}`
        : `L${f(b.x)} ${f(b.y)}`;
    }
    d += 'Z';
  }
  return d;
}

export function docBounds(doc) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = (p) => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  };
  for (const path of doc.paths) {
    for (const sp of path.subpaths) {
      sp.nodes.forEach(add);
      sp.segs.forEach((s) => { if (s.type === 'C') { add(s.c1); add(s.c2); } });
    }
  }
  return { minX, minY, maxX, maxY };
}

/** Write the (edited) document back out as an SVG file. */
export function docToSvg(doc) {
  const b = docBounds(doc);
  const pad = 1;
  const w = b.maxX - b.minX + 2 * pad;
  const h = b.maxY - b.minY + 2 * pad;
  const body = doc.paths
    .map((p) => `  <path fill="${p.colour}" fill-rule="${p.fillRule === 'EvenOdd' ? 'evenodd' : 'nonzero'}" d="${pathD(p)}"/>`)
    .join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${+(b.minX - pad).toFixed(3)} ${+(b.minY - pad).toFixed(3)} ${+w.toFixed(3)} ${+h.toFixed(3)}">\n${body}\n</svg>\n`;
}

export const cloneDoc = (doc) => JSON.parse(JSON.stringify(doc));
export { EPS };
