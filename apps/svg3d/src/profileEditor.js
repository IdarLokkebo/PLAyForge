// Edge profile editor: a cross-section drawing of the edge (true scale)
// with draggable points, a list of steps, and saved presets.
import { SHAPES, resolveProfile, cloneSegments } from './profile.js';

const ACCENT = '#e9a23b';

export class ProfileEditor {
  /**
   * @param {HTMLElement} root
   * @param {object} o
   *   getSegments() / setSegments(segs, live)
   *   getHeight()   → total height the profile sits within (mm)
   *   presets       → PresetStore shared by all editors
   */
  constructor(root, o) {
    this.o = o;
    this.root = root;
    root.classList.add('profile');
    root.innerHTML = `
      <div class="profile-head">
        <select class="preset" title="Edge presets"></select>
        <button class="icon save" title="Save as preset">Save</button>
        <button class="icon del" title="Delete this saved preset">✕</button>
      </div>
      <canvas class="profile-canvas" tabindex="0" title="Click a point to select it · Ctrl+click adds to the selection · drag on empty space to box-select&#10;Arrow keys nudge 0.05 mm (Shift: 0.5 mm) · hold Shift while dragging to lock the direction · Del removes"></canvas>
      <div class="profile-legend"><span>outside</span><span>← edge · centre →</span></div>
      <ol class="steps"></ol>
      <button class="add ghost">+ Add step</button>`;
    this.select = root.querySelector('.preset');
    this.canvas = root.querySelector('canvas');
    this.list = root.querySelector('.steps');
    this.sel = new Set(); // selected point indices (point k = end of step k)

    this.select.addEventListener('change', () => {
      const p = this.o.presets.get(this.select.value);
      if (p) this.commit(cloneSegments(p.segments));
    });
    root.querySelector('.save').addEventListener('click', () => {
      const name = prompt('Name for this edge preset:');
      if (!name) return;
      const id = this.o.presets.save(name.trim(), this.o.getSegments());
      this.o.presets.notify();
      this.select.value = id;
    });
    root.querySelector('.del').addEventListener('click', () => {
      const p = this.o.presets.get(this.select.value);
      if (!p || p.builtin) return;
      if (!confirm(`Delete preset "${p.name}"?`)) return;
      this.o.presets.remove(p.id);
      this.o.presets.notify();
    });
    root.querySelector('.add').addEventListener('click', () => {
      const segs = cloneSegments(this.o.getSegments());
      segs.push({ shape: 'straight', inset: 0.5, rise: 0.5 });
      this.commit(segs);
    });

    this.bindCanvas();
    new ResizeObserver(() => this.draw()).observe(this.canvas);
    o.presets.listen(() => this.refresh());
  }

  commit(segs, live = false) {
    this.o.setSegments(segs, live);
    if (!live) this.refresh();
    else this.draw();
  }

  /** Re-render everything from the current segments. */
  refresh() {
    const n = this.o.getSegments().length;
    for (const i of [...this.sel]) if (i >= n) this.sel.delete(i);
    this.renderPresets();
    this.renderSteps();
    this.draw();
  }

  renderPresets() {
    const segs = this.o.getSegments();
    const match = this.o.presets.match(segs);
    const all = this.o.presets.list();
    const opt = (p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`;
    this.select.innerHTML =
      (match ? '' : '<option value="" selected>Custom</option>') +
      `<optgroup label="Built-in">${all.filter((p) => p.builtin).map(opt).join('')}</optgroup>` +
      (all.some((p) => !p.builtin) ? `<optgroup label="Saved">${all.filter((p) => !p.builtin).map(opt).join('')}</optgroup>` : '');
    if (match) this.select.value = match.id;
    this.root.querySelector('.del').disabled = !match || match.builtin;
  }

  renderSteps() {
    const segs = this.o.getSegments();
    this.list.innerHTML = '';
    if (!segs.length) {
      this.list.innerHTML = '<li class="empty">Sharp edge — no steps</li>';
      return;
    }
    segs.forEach((s, i) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="n">${i + 1}</span>
        <select title="Shape">${SHAPES.map((sh) => `<option value="${sh.value}">${sh.label}</option>`).join('')}</select>
        <label title="Distance inward (mm)">in<input type="number" step="0.1" min="0" class="inset"></label>
        <label title="Height change (mm). Negative goes down.">up<input type="number" step="0.1" class="rise"></label>
        <button class="icon rm" title="Remove step">✕</button>`;
      const sel = li.querySelector('select');
      const inset = li.querySelector('.inset');
      const rise = li.querySelector('.rise');
      li.classList.toggle('sel', this.sel.has(i));
      sel.value = s.shape;
      inset.value = s.inset;
      rise.value = s.rise;
      const update = () => {
        const next = cloneSegments(this.o.getSegments());
        next[i] = { shape: sel.value, inset: Math.max(0, parseFloat(inset.value) || 0), rise: parseFloat(rise.value) || 0 };
        this.commit(next);
      };
      sel.addEventListener('change', update);
      inset.addEventListener('change', update);
      rise.addEventListener('change', update);
      li.querySelector('.rm').addEventListener('click', () => {
        const next = cloneSegments(this.o.getSegments());
        next.splice(i, 1);
        this.commit(next);
      });
      this.list.appendChild(li);
    });
  }

  // ---------- Drawing ----------
  layout() {
    const segs = this.o.getSegments();
    const height = this.o.getHeight();
    const prof = resolveProfile(segs, height, 0.2, 24);
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight;
    if (!this.frozen) {
      const dMax = Math.max(prof.depth * 1.35 + 0.6, 2.5);
      const dMin = -Math.max(0.35, dMax * 0.12);
      const zMax = Math.max(prof.top, height) * 1.12 + 0.2;
      const pad = 10;
      const s = Math.min((W - 2 * pad) / (dMax - dMin), (H - 2 * pad) / zMax);
      this.view = { s, ox: pad - dMin * s, oy: H - pad, dMin, dMax: (W - pad - (pad - dMin * s)) / s };
    }
    return { prof, height, W, H };
  }

  sx(d) { return this.view.ox + d * this.view.s; }
  sy(z) { return this.view.oy - z * this.view.s; }

  draw() {
    const c = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W0 = c.clientWidth, H0 = c.clientHeight;
    if (!W0) return;
    if (c.width !== W0 * dpr || c.height !== H0 * dpr) { c.width = W0 * dpr; c.height = H0 * dpr; }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { prof, height, W, H } = this.layout();
    this.prof = prof;

    ctx.fillStyle = '#121316';
    ctx.fillRect(0, 0, W, H);

    // Millimetre grid
    let g = 0.5;
    while (g * this.view.s < 10) g *= 2;
    ctx.strokeStyle = '#1f2125';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let d = Math.ceil(this.view.dMin / g) * g; this.sx(d) < W; d += g) { const x = Math.round(this.sx(d)) + 0.5; ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let z = 0; this.sy(z) > 0; z += g) { const y = Math.round(this.sy(z)) + 0.5; ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    // Height limit
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = '#44474f';
    ctx.beginPath(); ctx.moveTo(0, this.sy(height) + 0.5); ctx.lineTo(W, this.sy(height) + 0.5); ctx.stroke();
    ctx.setLineDash([]);

    // Material
    const right = this.view.dMax + 1;
    const pts = prof.pts;
    ctx.beginPath();
    ctx.moveTo(this.sx(0), this.sy(0));
    for (const p of pts) ctx.lineTo(this.sx(p.d), this.sy(p.z));
    ctx.lineTo(this.sx(right), this.sy(prof.centre));
    ctx.lineTo(this.sx(right), this.sy(0));
    ctx.closePath();
    ctx.fillStyle = '#e9a23b22';
    ctx.fill();

    // Bed
    ctx.strokeStyle = '#5a5d66';
    ctx.beginPath(); ctx.moveTo(0, this.sy(0) + 0.5); ctx.lineTo(W, this.sy(0) + 0.5); ctx.stroke();

    // Profile line
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(this.sx(0), this.sy(0));
    for (const p of pts) ctx.lineTo(this.sx(p.d), this.sy(p.z));
    ctx.lineTo(this.sx(right), this.sy(prof.centre));
    ctx.stroke();

    // Points (segment ends) — draggable
    this.nodes = pts.filter((p) => p.node).slice(1); // skip the wall top
    this.nodes.forEach((p, i) => {
      const x = this.sx(p.d), y = this.sy(p.z);
      const on = this.sel.has(i);
      const hot = this.hover === i;
      ctx.fillStyle = on ? ACCENT : hot ? '#e9a23b66' : '#121316';
      ctx.strokeStyle = on ? '#fff' : ACCENT;
      ctx.lineWidth = 1.5;
      const r = on ? 4.5 : 4;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
      ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
    });

    // Box selection
    if (this.box) {
      const { x0, y0, x1, y1 } = this.box;
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 1;
      ctx.fillStyle = '#e9a23b14';
      ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
      ctx.strokeRect(Math.min(x0, x1) + 0.5, Math.min(y0, y1) + 0.5, Math.abs(x1 - x0), Math.abs(y1 - y0));
      ctx.setLineDash([]);
    }
    if (this.drag?.lock) {
      ctx.font = '10px ui-monospace, Consolas, monospace';
      ctx.fillStyle = ACCENT;
      const t = this.drag.lock === 'd' ? 'locked: sideways' : 'locked: up/down';
      ctx.fillText(t, W - 6 - ctx.measureText(t).width, H - 8);
    }

    // Labels
    ctx.font = '10px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#8b8a86';
    ctx.fillText(`${height} mm`, W - 6 - ctx.measureText(`${height} mm`).width, this.sy(height) - 4);
    ctx.fillText(`${g} mm grid`, 6, 12);
    if (prof.clamped) {
      ctx.fillStyle = '#ff6a5c';
      ctx.fillText('taller than height', 6, 24);
    }
  }

  // ---------- Selecting, dragging and nudging points ----------
  /** Point positions relative to the top of the outer wall (sum of steps). */
  relNodes(segs) {
    let d = 0, z = 0;
    return segs.map((s) => ({ d: (d += Math.max(0, +s.inset || 0)), z: (z += +s.rise || 0) }));
  }

  /** Turn point positions back into steps (keeps each step's shape). */
  segsFromNodes(segs, nodes) {
    let pd = 0, pz = 0;
    return segs.map((s, k) => {
      const out = { shape: s.shape, inset: round3(Math.max(0, nodes[k].d - pd)), rise: round3(nodes[k].z - pz) };
      pd = nodes[k].d; pz = nodes[k].z;
      return out;
    });
  }

  /**
   * Move the selected points by (dd, dz) mm from `base` positions.
   * Sideways movement is limited so points never pass an unselected neighbour.
   */
  moveSelection(base, dd, dz, live) {
    const segs = this.o.getSegments();
    if (!this.sel.size || !segs.length) return;
    let lo = -Infinity, hi = Infinity;
    for (const k of this.sel) {
      const prevD = k === 0 ? 0 : base[k - 1].d;
      if (k === 0 || !this.sel.has(k - 1)) lo = Math.max(lo, prevD - base[k].d);
      if (k + 1 < base.length && !this.sel.has(k + 1)) hi = Math.min(hi, base[k + 1].d - base[k].d);
    }
    dd = Math.min(hi, Math.max(lo, dd));
    const nodes = base.map((p, k) => (this.sel.has(k) ? { d: p.d + dd, z: p.z + dz } : p));
    this.commit(this.segsFromNodes(segs, nodes), live);
  }

  /** Remove the selected points; the points after them stay where they are. */
  deleteSelection() {
    const segs = cloneSegments(this.o.getSegments());
    if (!this.sel.size) return;
    const nodes = this.relNodes(segs);
    const keep = segs.map((_, k) => k).filter((k) => !this.sel.has(k));
    this.sel.clear();
    this.commit(this.segsFromNodes(keep.map((k) => segs[k]), keep.map((k) => nodes[k])));
  }

  bindCanvas() {
    const c = this.canvas;
    const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const pick = (x, y) => {
      let best = -1, bestD = 10;
      (this.nodes || []).forEach((p, i) => {
        const d = Math.hypot(this.sx(p.d) - x, this.sy(p.z) - y);
        if (d < bestD) { bestD = d; best = i; }
      });
      return best;
    };

    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      c.focus({ preventScroll: true });
      const { x, y } = pos(e);
      const i = pick(x, y);
      const add = e.ctrlKey || e.metaKey;
      c.setPointerCapture(e.pointerId);
      if (i < 0) {
        // Empty space: box-select (Ctrl keeps the current selection)
        this.box = { x0: x, y0: y, x1: x, y1: y, base: add ? new Set(this.sel) : new Set() };
        if (!add) this.sel.clear();
        this.renderSteps();
        this.draw();
        return;
      }
      if (add) {
        if (this.sel.has(i)) { this.sel.delete(i); this.renderSteps(); this.draw(); return; }
        this.sel.add(i);
      } else if (!this.sel.has(i)) {
        this.sel = new Set([i]);
      }
      this.drag = { x, y, base: this.relNodes(this.o.getSegments()), lock: null, moved: false };
      this.frozen = true; // keep the view still while dragging
      this.renderSteps();
      this.draw();
    });

    c.addEventListener('pointermove', (e) => {
      const { x, y } = pos(e);
      if (this.box) {
        Object.assign(this.box, { x1: x, y1: y });
        const { x0, y0 } = this.box;
        const [ax, bx] = [Math.min(x0, x), Math.max(x0, x)];
        const [ay, by] = [Math.min(y0, y), Math.max(y0, y)];
        this.sel = new Set(this.box.base);
        (this.nodes || []).forEach((p, k) => {
          const px = this.sx(p.d), py = this.sy(p.z);
          if (px >= ax && px <= bx && py >= ay && py <= by) this.sel.add(k);
        });
        this.draw();
        return;
      }
      if (!this.drag) {
        const h = pick(x, y);
        if (h !== this.hover) { this.hover = h; c.style.cursor = h >= 0 ? 'grab' : ''; this.draw(); }
        return;
      }
      const g = this.drag;
      let dx = x - g.x, dy = y - g.y;
      if (!g.moved && Math.hypot(dx, dy) < 2) return;
      g.moved = true;
      // Shift: lock to the direction you start moving in, until the mouse is released
      if (e.shiftKey && !g.lock && Math.hypot(dx, dy) > 3) g.lock = Math.abs(dx) >= Math.abs(dy) ? 'd' : 'z';
      if (g.lock === 'd') dy = 0;
      if (g.lock === 'z') dx = 0;
      const snap = (v) => Math.round(v * 20) / 20; // 0.05 mm steps
      this.moveSelection(g.base, snap(dx / this.view.s), snap(-dy / this.view.s), true);
    });

    const end = () => {
      if (this.box) { this.box = null; this.renderSteps(); this.draw(); return; }
      if (!this.drag) return;
      const moved = this.drag.moved;
      this.drag = null;
      this.frozen = false;
      if (moved) this.commit(cloneSegments(this.o.getSegments()), false);
      else this.draw();
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);

    c.addEventListener('keydown', (e) => {
      const n = this.o.getSegments().length;
      const mod = e.ctrlKey || e.metaKey;
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      let handled = true;
      if (arrows[e.key] && this.sel.size) {
        const step = e.shiftKey ? 0.5 : 0.05;
        const [ux, uz] = arrows[e.key];
        this.moveSelection(this.relNodes(this.o.getSegments()), ux * step, uz * step, false);
      } else if (mod && e.key.toLowerCase() === 'a') {
        this.sel = new Set([...Array(n).keys()]);
        this.renderSteps(); this.draw();
      } else if (e.key === 'Escape' && this.sel.size) {
        this.sel.clear(); this.renderSteps(); this.draw();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && this.sel.size) {
        this.deleteSelection();
      } else handled = false;
      if (handled) { e.preventDefault(); e.stopPropagation(); }
    });
    c.addEventListener('blur', () => { if (this.hover != null) { this.hover = null; this.draw(); } });
  }
}

/** Built-in presets plus the user's saved ones (kept in the browser). */
export class PresetStore {
  constructor(builtins, storageKey) {
    this.builtins = builtins.map((p) => ({ ...p, builtin: true }));
    this.key = storageKey;
    this.listeners = [];
    try { this.user = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch { this.user = []; }
  }
  list() { return [...this.builtins, ...this.user]; }
  get(id) { return this.list().find((p) => p.id === id); }
  match(segs) {
    const key = JSON.stringify(cloneSegments(segs));
    return this.list().find((p) => JSON.stringify(cloneSegments(p.segments)) === key) || null;
  }
  save(name, segs) {
    const existing = this.user.find((p) => p.name === name);
    if (existing) existing.segments = cloneSegments(segs);
    else this.user.push({ id: 'user-' + Date.now().toString(36), name, segments: cloneSegments(segs) });
    this.persist();
    return (existing || this.user[this.user.length - 1]).id;
  }
  remove(id) { this.user = this.user.filter((p) => p.id !== id); this.persist(); }
  /** Replace or merge saved presets from a file. */
  importList(list) {
    for (const p of list) {
      if (!p || !p.name || !Array.isArray(p.segments)) continue;
      this.save(String(p.name), p.segments);
    }
  }
  exportList() { return this.user.map(({ name, segments }) => ({ name, segments })); }
  persist() { try { localStorage.setItem(this.key, JSON.stringify(this.user)); } catch { /* ignore */ } }
  listen(fn) { this.listeners.push(fn); }
  notify() { this.listeners.forEach((fn) => fn()); }
}

function round3(v) { return Math.round(v * 1000) / 1000; }

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
