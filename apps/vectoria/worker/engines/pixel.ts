/**
 * Exact pixel-edge tracer (used when "Curve smoothness" = 0, e.g. pixel art).
 * Follows the boundaries between inside/outside pixels, so every pixel stays a
 * perfect square. Collinear points are merged, so flat areas stay small.
 *
 * Edges are directed with the inside on the right-hand side (y axis down).
 * Where two pixels touch only diagonally, the walk always turns right, which
 * keeps them as separate loops. Output is meant for fill-rule="evenodd".
 */
export function tracePixelEdges(mask: Uint8Array, w: number, h: number, fmt: (v: number) => string): { d: string; count: number } {
  const W = w + 1;
  const nV = W * (h + 1);
  const out1 = new Int32Array(nV).fill(-1);
  const out2 = new Int32Array(nV).fill(-1);
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  const addEdge = (from: number, to: number) => {
    if (out1[from] === -1) out1[from] = to;
    else out2[from] = to;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const tl = y * W + x, tr = tl + 1, bl = tl + W, br = bl + 1;
      if (!inside(x, y - 1)) addEdge(tl, tr); // top: left -> right
      if (!inside(x + 1, y)) addEdge(tr, br); // right: top -> bottom
      if (!inside(x, y + 1)) addEdge(br, bl); // bottom: right -> left
      if (!inside(x - 1, y)) addEdge(bl, tl); // left: bottom -> top
    }
  }

  const take = (v: number, prefer: number): number => {
    // Returns the next vertex from v (removing that edge), preferring `prefer`.
    const a = out1[v], b = out2[v];
    let pick: number;
    if (b !== -1 && b === prefer) {
      pick = b;
      out2[v] = -1;
    } else if (a !== -1) {
      pick = a;
      out1[v] = b;
      out2[v] = -1;
    } else return -1;
    return pick;
  };

  const parts: string[] = [];
  let count = 0;
  for (let start = 0; start < nV; start++) {
    while (out1[start] !== -1) {
      const pts: number[] = [start];
      let prev = start;
      let cur = take(start, -1);
      while (cur !== -1 && cur !== start) {
        pts.push(cur);
        // Preferred next vertex = right turn relative to the incoming direction.
        const dx = (cur % W) - (prev % W);
        const dy = Math.floor(cur / W) - Math.floor(prev / W);
        const rx = (cur % W) - dy, ry = Math.floor(cur / W) + dx;
        const prefer = rx >= 0 && rx < W && ry >= 0 && ry <= h ? ry * W + rx : -1;
        prev = cur;
        cur = take(cur, prefer);
      }
      // Drop collinear points.
      const n = pts.length;
      const keep: number[] = [];
      for (let i = 0; i < n; i++) {
        const p = pts[(i - 1 + n) % n], c = pts[i], q = pts[(i + 1) % n];
        const d1x = (c % W) - (p % W), d1y = Math.floor(c / W) - Math.floor(p / W);
        const d2x = (q % W) - (c % W), d2y = Math.floor(q / W) - Math.floor(c / W);
        if (d1x !== d2x || d1y !== d2y) keep.push(c);
      }
      if (keep.length < 3) continue;
      let s = '';
      keep.forEach((v, i) => {
        s += `${i === 0 ? 'M' : 'L'}${fmt(v % W)} ${fmt(Math.floor(v / W))}`;
      });
      parts.push(s + 'Z');
      count++;
    }
  }
  return { d: parts.join(''), count };
}
