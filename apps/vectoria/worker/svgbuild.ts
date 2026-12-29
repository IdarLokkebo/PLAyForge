/** Shapes of ImageTracer's trace output (only the fields we use). */
export interface Segment {
  type: 'L' | 'Q';
  x1: number; y1: number;
  x2: number; y2: number;
  x3?: number; y3?: number;
}
export interface TracedPath {
  segments: Segment[];
  holechildren: number[];
  isholepath: boolean;
}

export function makeFormatter(precision: number) {
  const p = Math.max(0, Math.min(3, Math.round(precision)));
  const m = Math.pow(10, p);
  return (v: number) => {
    const r = Math.round(v * m) / m;
    return String(r === 0 ? 0 : r); // avoids "-0"
  };
}

/**
 * Converts one ImageTracer layer into a single compact path `d` string.
 * Outlines and their holes go into the same path; rendered with fill-rule="evenodd".
 */
export function layerToPathData(layer: TracedPath[], fmt: (v: number) => string, ox = 0, oy = 0): { d: string; count: number } {
  const parts: string[] = [];
  let count = 0;
  const X = (v: number) => fmt(v + ox);
  const Y = (v: number) => fmt(v + oy);
  for (const path of layer) {
    if (path.isholepath || path.segments.length === 0) continue;
    const segs = path.segments;
    let s = `M${X(segs[0].x1)} ${Y(segs[0].y1)}`;
    for (const g of segs) {
      s += g.type === 'Q' && g.x3 !== undefined ? `Q${X(g.x2)} ${Y(g.y2)} ${X(g.x3)} ${Y(g.y3!)}` : `L${X(g.x2)} ${Y(g.y2)}`;
    }
    s += 'Z';
    count++;
    // Holes are traced in reverse so they also work with the nonzero rule.
    for (const hi of path.holechildren ?? []) {
      const hole = layer[hi];
      if (!hole || hole.segments.length === 0) continue;
      const hs = hole.segments;
      const last = hs[hs.length - 1];
      s += last.x3 !== undefined ? `M${X(last.x3)} ${Y(last.y3!)}` : `M${X(last.x2)} ${Y(last.y2)}`;
      for (let i = hs.length - 1; i >= 0; i--) {
        const g = hs[i];
        s += g.type === 'Q' && g.x3 !== undefined ? `Q${X(g.x2)} ${Y(g.y2)} ${X(g.x1)} ${Y(g.y1)}` : `L${X(g.x1)} ${Y(g.y1)}`;
      }
      s += 'Z';
      count++;
    }
    parts.push(s);
  }
  return { d: parts.join(''), count };
}

/**
 * Potrace writes paths in its own space: units of 1/10 px, y axis pointing up,
 * mostly relative commands (M/m, L/l, C/c, Z). This converts them to absolute
 * pixel coordinates (y down) and rounds to `precision`:
 *   x' = x * sx,  y' = height - y * sx   (absolute)
 *   dx' = dx * sx, dy' = -dy * sx        (relative)
 */
export function potracePathToPixels(d: string, height: number, fmt: (v: number) => string, sx = 0.1): string {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? [];
  let out = '';
  let cmd = '';
  let cx = 0, cy = 0; // current point (pixels)
  let sx0 = 0, sy0 = 0; // subpath start
  let i = 0;
  const num = () => parseFloat(tokens[i++]);
  const arity: Record<string, number> = { m: 2, l: 2, c: 6, z: 0 };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const lc = cmd.toLowerCase();
    const rel = cmd === lc;
    if (lc === 'z') {
      out += 'Z';
      cx = sx0;
      cy = sy0;
      continue;
    }
    const n = arity[lc];
    if (n === undefined) throw new Error(`Unsupported path command "${cmd}" from Potrace`);
    const pts: number[] = [];
    for (let k = 0; k < n; k += 2) {
      const x = num();
      const y = num();
      pts.push(rel ? cx + x * sx : x * sx, rel ? cy - y * sx : height - y * sx);
    }
    out += (lc === 'm' ? 'M' : lc === 'l' ? 'L' : 'C') + pts.map(fmt).join(' ').replace(/ -/g, '-');
    cx = pts[pts.length - 2];
    cy = pts[pts.length - 1];
    if (lc === 'm') {
      sx0 = cx;
      sy0 = cy;
      cmd = rel ? 'l' : 'L'; // implicit lineto after moveto
    }
  }
  return out;
}

/**
 * Writes the final SVG.
 * `stroke` = outline style: paths get no fill and a stroke of that width instead.
 * The width is given in output pixels (outWidth) and converted to viewBox units here,
 * because tracing happens at the working size, which can differ from the original.
 */
export function buildSvg(
  width: number,
  height: number,
  outWidth: number,
  outHeight: number,
  layers: { color: string; d: string }[],
  stroke?: { width: number },
): string {
  const visible = layers.filter((l) => l.d);
  let open = '';
  let close = '';
  let body: string;
  if (stroke) {
    const sw = Math.round(((stroke.width * width) / outWidth) * 1000) / 1000;
    open = `<g fill="none" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round">\n`;
    close = '\n</g>';
    body = visible.map((l) => `<path stroke="${l.color}" d="${l.d}"/>`).join('\n');
  } else {
    body = visible.map((l) => `<path fill="${l.color}" fill-rule="evenodd" d="${l.d}"/>`).join('\n');
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${outWidth}" height="${outHeight}">\n` +
    open +
    body +
    close +
    `\n</svg>\n`
  );
}
