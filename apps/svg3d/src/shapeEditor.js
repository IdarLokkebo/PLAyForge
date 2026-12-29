// 2D shape editor: select a path, drag its nodes and bezier handles,
// move whole shapes, add or delete nodes. Edits the document in place
// and reports changes so the 3D model can update live.
import { segPoint, splitSegment, deleteNode, toggleSegmentType, docBounds, cloneDoc } from './svgDoc.js';

const ACCENT = '#e9a23b';
const NODE = 7;      // node square size in px
const HANDLE = 4.5;  // handle circle radius in px
const HIT = 8;       // pick distance in px

export class ShapeEditor {
  /**
   * @param {HTMLElement} container
   * @param {object} o
   *   getDoc()            → current document
   *   isEnabled(i)        → whether path i's colour is included
   *   mmPerUnit()         → millimetres per SVG unit (for the scale bar)
   *   onChange(paths, live) → paths were edited (live = still dragging)
   *   onReplace()         → whole document replaced (undo/redo)
   */
  constructor(container, o) {
    this.o = o;
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.canvas.tabIndex = 0;
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.view = { s: 1, ox: 0, oy: 0 };
    this.sel = { path: null, sp: null, node: null };
    this.drag = null;
    this.undoStack = [];
    this.redoStack = [];
    this.space = false;

    new ResizeObserver(() => this.resize()).observe(container);
    this.bindEvents();
    this.resize();
  }

  // ---------- View ----------
  resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    if (!this.fitted) this.fit();
    this.redraw();
  }

  fit() {
    const doc = this.o.getDoc();
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!doc || !doc.paths.length || !w) return;
    const b = docBounds(doc);
    const bw = Math.max(1e-6, b.maxX - b.minX);
    const bh = Math.max(1e-6, b.maxY - b.minY);
    const s = Math.min((w - 80) / bw, (h - 80) / bh);
    this.view = { s, ox: w / 2 - ((b.minX + b.maxX) / 2) * s, oy: h / 2 - ((b.minY + b.maxY) / 2) * s };
    this.fitted = true;
    this.redraw();
  }

  /** New document loaded: clear selection and history, fit to view. */
  reset() {
    this.sel = { path: null, sp: null, node: null };
    this.undoStack = [];
    this.redoStack = [];
    this.fitted = false;
    this.fit();
  }

  toScreen(p) { return { x: p.x * this.view.s + this.view.ox, y: p.y * this.view.s + this.view.oy }; }
  toDoc(x, y) { return { x: (x - this.view.ox) / this.view.s, y: (y - this.view.oy) / this.view.s }; }

  redraw() {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
  }

  // ---------- Drawing ----------
  buildPath2D(path) {
    const p2 = new Path2D();
    for (const sp of path.subpaths) {
      const n = sp.nodes.length;
      const s0 = this.toScreen(sp.nodes[0]);
      p2.moveTo(s0.x, s0.y);
      for (let k = 0; k < n; k++) {
        const b = this.toScreen(sp.nodes[(k + 1) % n]);
        const seg = sp.segs[k];
        if (seg.type === 'C') {
          const c1 = this.toScreen(seg.c1), c2 = this.toScreen(seg.c2);
          p2.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, b.x, b.y);
        } else p2.lineTo(b.x, b.y);
      }
      p2.closePath();
    }
    return p2;
  }

  draw() {
    const { ctx, dpr } = this;
    const w = this.canvas.width / dpr, h = this.canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#121316';
    ctx.fillRect(0, 0, w, h);
    this.drawGrid(w, h);

    const doc = this.o.getDoc();
    if (!doc) return;
    this.path2d = doc.paths.map((p) => this.buildPath2D(p));

    doc.paths.forEach((path, i) => {
      const on = this.o.isEnabled(i);
      ctx.globalAlpha = on ? 0.9 : 0.18;
      ctx.fillStyle = path.colour;
      ctx.fill(this.path2d[i], path.fillRule === 'EvenOdd' ? 'evenodd' : 'nonzero');
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
      ctx.strokeStyle = on ? '#ffffff30' : '#ffffff14';
      ctx.stroke(this.path2d[i]);
    });

    if (this.highlight) {
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffffcc';
      doc.paths.forEach((path, i) => { if (path.colour === this.highlight) ctx.stroke(this.path2d[i]); });
      ctx.setLineDash([]);
    }
    if (this.sel.path != null && doc.paths[this.sel.path]) this.drawSelection(doc.paths[this.sel.path], this.path2d[this.sel.path]);
    this.drawScaleBar(w, h);
    this.notify();
  }

  /** Tell the app what's selected (for toolbar buttons and hints). */
  notify() {
    const doc = this.o.getDoc();
    const path = this.sel.path != null ? doc?.paths[this.sel.path] : null;
    const info = {
      path: !!path,
      node: !!path && this.sel.node != null,
      points: path ? path.subpaths.reduce((n, sp) => n + sp.nodes.length, 0) : 0,
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
    };
    const key = JSON.stringify(info);
    if (key !== this.lastInfo) { this.lastInfo = key; this.o.onSelect?.(info); }
  }

  /** Outline all shapes of one colour (null = none). */
  setHighlight(colour) {
    this.highlight = colour;
    this.redraw();
  }

  selectedSubpath() {
    if (this.sel.path == null || this.sel.node == null) return null;
    return this.o.getDoc().paths[this.sel.path]?.subpaths[this.sel.sp] || null;
  }

  deleteSelectedNode() {
    const sp = this.selectedSubpath();
    if (!sp) return;
    this.pushUndo();
    if (deleteNode(sp, this.sel.node)) {
      this.sel.node = Math.min(this.sel.node, sp.nodes.length - 1);
      this.redraw();
      this.o.onChange([this.sel.path], false);
    } else {
      this.undoStack.pop();
      this.o.onMessage?.('A shape needs at least 3 points.');
    }
  }

  toggleSelectedSegment() {
    const sp = this.selectedSubpath();
    if (!sp) return;
    this.pushUndo();
    toggleSegmentType(sp, this.sel.node);
    this.redraw();
    this.o.onChange([this.sel.path], false);
  }

  drawGrid(w, h) {
    const { ctx } = this;
    const mm = this.o.mmPerUnit?.() || 0;
    // Grid every 10 mm when known, otherwise every 10 SVG units
    let unit = mm > 0 ? 10 / mm : 10;
    while (unit * this.view.s < 24) unit *= 5;
    while (unit * this.view.s > 160) unit /= 5;
    const step = unit * this.view.s;
    ctx.strokeStyle = '#1d1f23';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = ((this.view.ox % step) + step) % step; x < w; x += step) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
    for (let y = ((this.view.oy % step) + step) % step; y < h; y += step) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
    ctx.stroke();
  }

  drawScaleBar(w, h) {
    const mm = this.o.mmPerUnit?.();
    if (!mm) return;
    const { ctx } = this;
    const pxPerMm = this.view.s / mm;
    const options = [1, 2, 5, 10, 20, 50, 100, 200];
    const len = options.find((v) => v * pxPerMm >= 60) ?? 200;
    const px = len * pxPerMm;
    const x = 14, y = h - 18;
    ctx.strokeStyle = '#8b8a86';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y - 4); ctx.lineTo(x + 0.5, y + 0.5); ctx.lineTo(x + px + 0.5, y + 0.5); ctx.lineTo(x + px + 0.5, y - 4);
    ctx.stroke();
    ctx.fillStyle = '#8b8a86';
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.fillText(`${len} mm`, x + px + 8, y + 3);
  }

  drawSelection(path, p2) {
    const { ctx } = this;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = ACCENT;
    ctx.stroke(p2);

    path.subpaths.forEach((sp, si) => {
      const n = sp.nodes.length;
      // Handles
      ctx.lineWidth = 1;
      for (let k = 0; k < n; k++) {
        const seg = sp.segs[k];
        if (seg.type !== 'C') continue;
        const a = this.toScreen(sp.nodes[k]);
        const b = this.toScreen(sp.nodes[(k + 1) % n]);
        const c1 = this.toScreen(seg.c1), c2 = this.toScreen(seg.c2);
        ctx.strokeStyle = '#e9a23b99';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c1.x, c1.y); ctx.moveTo(b.x, b.y); ctx.lineTo(c2.x, c2.y); ctx.stroke();
        for (const c of [c1, c2]) {
          ctx.beginPath(); ctx.arc(c.x, c.y, HANDLE, 0, Math.PI * 2);
          ctx.fillStyle = '#121316'; ctx.fill();
          ctx.strokeStyle = ACCENT; ctx.stroke();
        }
      }
      // Nodes
      for (let i = 0; i < n; i++) {
        const p = this.toScreen(sp.nodes[i]);
        const active = this.sel.sp === si && this.sel.node === i;
        ctx.fillStyle = active ? ACCENT : '#121316';
        ctx.strokeStyle = active ? '#fff' : ACCENT;
        ctx.fillRect(p.x - NODE / 2, p.y - NODE / 2, NODE, NODE);
        ctx.strokeRect(p.x - NODE / 2 + 0.5, p.y - NODE / 2 + 0.5, NODE - 1, NODE - 1);
      }
    });
  }

  // ---------- Picking ----------
  pickHandleOrNode(x, y) {
    const doc = this.o.getDoc();
    const path = doc.paths[this.sel.path];
    if (!path) return null;
    let best = null;
    let bestD = HIT;
    path.subpaths.forEach((sp, si) => {
      const n = sp.nodes.length;
      for (let k = 0; k < n; k++) {
        const seg = sp.segs[k];
        if (seg.type === 'C') {
          for (const which of ['c1', 'c2']) {
            const s = this.toScreen(seg[which]);
            const d = Math.hypot(s.x - x, s.y - y);
            if (d < bestD) { bestD = d; best = { kind: 'handle', sp: si, seg: k, which }; }
          }
        }
        const s = this.toScreen(sp.nodes[k]);
        const d = Math.hypot(s.x - x, s.y - y);
        if (d <= bestD) { bestD = d; best = { kind: 'node', sp: si, node: k }; } // nodes win ties
      }
    });
    return best;
  }

  pickPath(x, y) {
    const doc = this.o.getDoc();
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Topmost first; the selected path also counts when clicking near its outline
    for (let i = doc.paths.length - 1; i >= 0; i--) {
      const p2 = this.path2d?.[i];
      if (!p2) continue;
      const rule = doc.paths[i].fillRule === 'EvenOdd' ? 'evenodd' : 'nonzero';
      if (ctx.isPointInPath(p2, x * dpr, y * dpr, rule)) return i;
      ctx.lineWidth = HIT;
      if (i === this.sel.path && ctx.isPointInStroke(p2, x * dpr, y * dpr)) return i;
    }
    return null;
  }

  /** Nearest point on the selected path's outline: { sp, seg, t, dist } in px. */
  nearestOnOutline(x, y) {
    const path = this.o.getDoc().paths[this.sel.path];
    if (!path) return null;
    let best = null;
    path.subpaths.forEach((sp, si) => {
      for (let k = 0; k < sp.nodes.length; k++) {
        for (let i = 1; i < 40; i++) {
          const t = i / 40;
          const s = this.toScreen(segPoint(sp, k, t));
          const d = Math.hypot(s.x - x, s.y - y);
          if (!best || d < best.dist) best = { sp: si, seg: k, t, dist: d };
        }
      }
    });
    return best;
  }

  // ---------- Undo ----------
  pushUndo() {
    this.undoStack.push(cloneDoc(this.o.getDoc()));
    if (this.undoStack.length > 100) this.undoStack.shift();
    this.redoStack = [];
  }
  undo() { this.swapHistory(this.undoStack, this.redoStack); }
  redo() { this.swapHistory(this.redoStack, this.undoStack); }
  swapHistory(from, to) {
    if (!from.length) return;
    const doc = this.o.getDoc();
    to.push(cloneDoc(doc));
    const prev = from.pop();
    doc.paths = prev.paths;
    this.sel.node = null;
    if (this.sel.path != null && !doc.paths[this.sel.path]) this.sel.path = null;
    this.o.onReplace();
    this.redraw();
  }

  // ---------- Events ----------
  bindEvents() {
    const c = this.canvas;
    const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

    c.addEventListener('contextmenu', (e) => e.preventDefault());

    c.addEventListener('pointerdown', (e) => {
      c.focus();
      c.setPointerCapture(e.pointerId);
      const { x, y } = pos(e);
      if (e.button === 1 || e.button === 2 || (e.button === 0 && this.space)) {
        this.drag = { kind: 'pan', x, y, ox: this.view.ox, oy: this.view.oy };
        return;
      }
      if (e.button !== 0) return;
      const doc = this.o.getDoc();
      const hit = this.sel.path != null ? this.pickHandleOrNode(x, y) : null;
      const start = this.toDoc(x, y);

      if (hit?.kind === 'node') {
        this.sel.sp = hit.sp;
        this.sel.node = hit.node;
        this.drag = { kind: 'node', start, sp: hit.sp, node: hit.node, before: snapshotNode(doc.paths[this.sel.path].subpaths[hit.sp], hit.node), moved: false };
      } else if (hit?.kind === 'handle') {
        const sp = doc.paths[this.sel.path].subpaths[hit.sp];
        this.drag = { kind: 'handle', sp: hit.sp, seg: hit.seg, which: hit.which, partner: findPartner(sp, hit.seg, hit.which, e.altKey), moved: false };
      } else {
        const i = this.pickPath(x, y);
        if (i !== this.sel.path) { this.sel = { path: i, sp: null, node: null }; }
        else { this.sel.node = null; }
        if (i != null) {
          this.drag = { kind: 'path', start, last: start, moved: false };
        }
      }
      this.redraw();
    });

    c.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const { x, y } = pos(e);
      const d = this.drag;
      if (d.kind === 'pan') {
        this.view.ox = d.ox + (x - d.x);
        this.view.oy = d.oy + (y - d.y);
        this.redraw();
        return;
      }
      const doc = this.o.getDoc();
      const path = doc.paths[this.sel.path];
      if (!path) return;
      const p = this.toDoc(x, y);
      if (!d.moved) { this.pushUndo(); d.moved = true; }

      if (d.kind === 'node') {
        const sp = path.subpaths[d.sp];
        const dx = p.x - d.start.x, dy = p.y - d.start.y;
        restoreNode(sp, d.node, d.before, dx, dy);
      } else if (d.kind === 'handle') {
        const sp = path.subpaths[d.sp];
        const seg = sp.segs[d.seg];
        seg[d.which] = { x: p.x, y: p.y };
        if (d.partner) {
          // Keep a smooth node smooth: rotate the opposite handle, keep its length
          const node = sp.nodes[d.partner.node];
          const vx = node.x - p.x, vy = node.y - p.y;
          const len = Math.hypot(vx, vy) || 1;
          sp.segs[d.partner.seg][d.partner.which] = {
            x: node.x + (vx / len) * d.partner.length,
            y: node.y + (vy / len) * d.partner.length,
          };
        }
      } else if (d.kind === 'path') {
        const dx = p.x - d.last.x, dy = p.y - d.last.y;
        d.last = p;
        movePath(path, dx, dy);
      }
      this.redraw();
      this.o.onChange([this.sel.path], true);
    });

    const end = () => {
      if (!this.drag) return;
      const moved = this.drag.moved && this.drag.kind !== 'pan';
      this.drag = null;
      if (moved) this.o.onChange([this.sel.path], false);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);

    c.addEventListener('dblclick', (e) => {
      if (this.sel.path == null) return;
      const { x, y } = pos(e);
      const near = this.nearestOnOutline(x, y);
      if (!near || near.dist > HIT) return;
      this.pushUndo();
      const sp = this.o.getDoc().paths[this.sel.path].subpaths[near.sp];
      this.sel.sp = near.sp;
      this.sel.node = splitSegment(sp, near.seg, near.t);
      this.redraw();
      this.o.onChange([this.sel.path], false);
    });

    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const { x, y } = pos(e);
      const f = Math.exp(-e.deltaY * 0.0015);
      const before = this.toDoc(x, y);
      this.view.s *= f;
      this.view.ox = x - before.x * this.view.s;
      this.view.oy = y - before.y * this.view.s;
      this.redraw();
    }, { passive: false });

    c.addEventListener('keydown', (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (e.code === 'Space') { this.space = true; e.preventDefault(); return; }
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); return; }
      if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); this.redo(); return; }
      if (e.key === 'Escape') { this.sel = { path: null, sp: null, node: null }; this.redraw(); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.deleteSelectedNode(); }
      else if (e.key.toLowerCase() === 'c' && !mod) this.toggleSelectedSegment();
      else if (e.key.toLowerCase() === 'f' && !mod) this.fit();
      else if (['1', '2', '3', '?'].includes(e.key)) {
        // Let the app's global shortcuts handle these
        window.dispatchEvent(new KeyboardEvent('keydown', { key: e.key }));
      }
    });
    c.addEventListener('keyup', (e) => { if (e.code === 'Space') this.space = false; });
  }
}

// ---------- Helpers ----------

/** Remember a node and its two neighbouring handles before a drag. */
function snapshotNode(sp, i) {
  const n = sp.nodes.length;
  const prev = (i - 1 + n) % n;
  return {
    node: { ...sp.nodes[i] },
    inH: sp.segs[prev].type === 'C' ? { ...sp.segs[prev].c2 } : null,
    outH: sp.segs[i].type === 'C' ? { ...sp.segs[i].c1 } : null,
  };
}

/** Move a node and its handles by (dx, dy) from their snapshot. */
function restoreNode(sp, i, b, dx, dy) {
  const n = sp.nodes.length;
  const prev = (i - 1 + n) % n;
  sp.nodes[i] = { x: b.node.x + dx, y: b.node.y + dy };
  if (b.inH && sp.segs[prev].type === 'C') sp.segs[prev].c2 = { x: b.inH.x + dx, y: b.inH.y + dy };
  if (b.outH && sp.segs[i].type === 'C') sp.segs[i].c1 = { x: b.outH.x + dx, y: b.outH.y + dy };
}

/**
 * The handle on the other side of the same node, if the node is smooth
 * (both handles in a straight line). Hold Alt to break the pair.
 */
function findPartner(sp, segIdx, which, altKey) {
  if (altKey) return null;
  const n = sp.nodes.length;
  // c1 of seg k sits at node k; its partner is c2 of seg k-1. c2 of seg k sits at node k+1; partner is c1 of seg k+1.
  const nodeIdx = which === 'c1' ? segIdx : (segIdx + 1) % n;
  const otherSeg = which === 'c1' ? (segIdx - 1 + n) % n : (segIdx + 1) % n;
  const otherWhich = which === 'c1' ? 'c2' : 'c1';
  const s0 = sp.segs[segIdx];
  const s1 = sp.segs[otherSeg];
  if (s1.type !== 'C' || otherSeg === segIdx) return null;
  const node = sp.nodes[nodeIdx];
  const h0 = s0[which], h1 = s1[otherWhich];
  const ax = h0.x - node.x, ay = h0.y - node.y;
  const bx = h1.x - node.x, by = h1.y - node.y;
  const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
  if (la < 1e-9 || lb < 1e-9) return null;
  const cos = (ax * bx + ay * by) / (la * lb);
  if (cos > -0.985) return null; // not opposite (≈ 10° tolerance): corner node
  return { seg: otherSeg, which: otherWhich, node: nodeIdx, length: lb };
}

function movePath(path, dx, dy) {
  for (const sp of path.subpaths) {
    for (const p of sp.nodes) { p.x += dx; p.y += dy; }
    for (const s of sp.segs) {
      if (s.type === 'C') { s.c1.x += dx; s.c1.y += dy; s.c2.x += dx; s.c2.y += dy; }
    }
  }
}
