/**
 * Area-based speckle filter on the index map.
 * Every 4-connected region smaller than minArea gets the index of its most
 * common neighbouring region. Works for any number of colors (and for
 * transparent holes, index -1).
 */
export function removeSpeckles(index: Int16Array, w: number, h: number, minArea: number) {
  if (minArea <= 1) return;
  const total = w * h;
  const label = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  let nextLabel = 0;

  for (let start = 0; start < total; start++) {
    if (label[start] !== -1) continue;
    const v = index[start];
    const lab = nextLabel++;
    let head = 0, tail = 0;
    queue[tail++] = start;
    label[start] = lab;
    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      if (x > 0 && label[p - 1] === -1 && index[p - 1] === v) { label[p - 1] = lab; queue[tail++] = p - 1; }
      if (x < w - 1 && label[p + 1] === -1 && index[p + 1] === v) { label[p + 1] = lab; queue[tail++] = p + 1; }
      if (p >= w && label[p - w] === -1 && index[p - w] === v) { label[p - w] = lab; queue[tail++] = p - w; }
      if (p < total - w && label[p + w] === -1 && index[p + w] === v) { label[p + w] = lab; queue[tail++] = p + w; }
    }
    if (tail >= minArea) continue;

    // Small region: find the most common neighbouring index.
    const votes = new Map<number, number>();
    for (let q = 0; q < tail; q++) {
      const p = queue[q];
      const x = p % w;
      const vote = (n: number) => {
        const nv = index[n];
        if (nv !== v) votes.set(nv, (votes.get(nv) ?? 0) + 1);
      };
      if (x > 0) vote(p - 1);
      if (x < w - 1) vote(p + 1);
      if (p >= w) vote(p - w);
      if (p < total - w) vote(p + w);
    }
    let best = v, bestN = 0;
    for (const [k, n] of votes) if (n > bestN) { bestN = n; best = k; }
    if (best !== v) for (let q = 0; q < tail; q++) index[queue[q]] = best;
  }
}
