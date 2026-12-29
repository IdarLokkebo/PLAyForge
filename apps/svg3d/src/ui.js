// Small UI helpers: icons, dropdown menus, toasts, collapsible sections,
// drag-to-scrub number labels and the shortcuts dialog.

// ---------- Icons (24×24, stroke) ----------
const ICONS = {
  import: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>',
  send: '<path d="M4 12h12m0 0-5-5m5 5-5 5M20 5v14"/>',
  undo: '<path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-3"/>',
  redo: '<path d="m15 7 5 5-5 5m5-5H9a5 5 0 0 0 0 10h3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5"/>',
  fit: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  curve: '<path d="M4 18C8 4 16 4 20 18"/><circle cx="4" cy="18" r="1.5"/><circle cx="20" cy="18" r="1.5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  folder: '<path d="M3 7h6l2 2h10v10H3z"/>',
  path: '<path d="M4 20 20 4M14 4h6v6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  iso: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  top: '<rect x="4" y="4" width="16" height="16"/><path d="M4 12h16M12 4v16" opacity=".4"/>',
  edges: '<path d="M4 17 9 7h6l5 10z"/><path d="M9 7v10M15 7v10" opacity=".45"/>',
  front: '<rect x="4" y="9" width="16" height="10"/><path d="M4 19h16" stroke-width="2.5"/>',
};

export function icon(name, size = 16) {
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/** Replace <i data-icon="name"></i> placeholders with SVG icons. */
export function renderIcons(root = document) {
  for (const el of root.querySelectorAll('i[data-icon]')) {
    el.outerHTML = icon(el.dataset.icon, +(el.dataset.size || 16));
  }
}

// ---------- Dropdown menus ----------
let openMenu = null;

export function closeMenus() {
  if (!openMenu) return;
  openMenu.menu.hidden = true;
  openMenu.button.setAttribute('aria-expanded', 'false');
  openMenu = null;
}

/**
 * Attach a dropdown to a button. `build(menuEl)` fills the menu each time
 * it opens, so it always shows current state.
 */
export function attachMenu(button, menu, build) {
  button.setAttribute('aria-haspopup', 'menu');
  button.setAttribute('aria-expanded', 'false');
  menu.hidden = true;
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasOpen = openMenu?.menu === menu;
    closeMenus();
    if (wasOpen) return;
    build(menu);
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    openMenu = { menu, button };
    menu.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  });
  menu.addEventListener('click', (e) => {
    if (e.target.closest('button[data-keep-open]')) return;
    if (e.target.closest('button')) closeMenus();
  });
}

document.addEventListener('click', (e) => {
  if (openMenu && !openMenu.menu.contains(e.target)) closeMenus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenus();
  if (!openMenu || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
  const items = [...openMenu.menu.querySelectorAll('button:not(:disabled)')];
  const i = items.indexOf(document.activeElement);
  const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
  next?.focus();
  e.preventDefault();
});

// ---------- Toasts ----------
/** Short message at the bottom of the screen. kind: '' | 'ok' | 'warn' | 'error' */
export function toast(text, kind = '', ms) {
  const box = document.getElementById('toasts');
  if (!box || !text) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.innerHTML = `<span></span><button class="toast-x" title="Dismiss">${icon('close', 12)}</button>`;
  el.querySelector('span').textContent = text;
  const remove = () => { el.classList.add('out'); setTimeout(() => el.remove(), 200); };
  el.querySelector('button').addEventListener('click', remove);
  box.appendChild(el);
  while (box.children.length > 4) box.firstElementChild.remove();
  setTimeout(remove, ms ?? (kind === 'error' ? 9000 : 3500));
  return el;
}

// ---------- Collapsible sidebar sections ----------
const UI_KEY = 'svg3d.ui.v1';
function loadUi() { try { return JSON.parse(localStorage.getItem(UI_KEY) || '{}'); } catch { return {}; } }
function saveUi(ui) { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch { /* ignore */ } }

export function setupGroups() {
  const ui = loadUi();
  ui.collapsed = ui.collapsed || {};
  for (const group of document.querySelectorAll('.group[data-group]')) {
    const id = group.dataset.group;
    const head = group.querySelector('.group-head');
    const set = (collapsed) => {
      group.classList.toggle('collapsed', collapsed);
      head.setAttribute('aria-expanded', String(!collapsed));
    };
    set(!!ui.collapsed[id]);
    head.addEventListener('click', () => {
      const collapsed = !group.classList.contains('collapsed');
      set(collapsed);
      ui.collapsed[id] = collapsed;
      saveUi(ui);
    });
  }
}

// ---------- Drag a label to change its number ----------
/**
 * Drag left/right on a slider's label to change the value, like in
 * design tools. Hold Shift for fine steps.
 */
export function makeScrubbable(label, { get, set, step, min, max }) {
  label.classList.add('scrub');
  label.title = 'Drag left or right to change · Shift for fine steps';
  label.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    label.setPointerCapture(e.pointerId);
    const startX = e.clientX;
    const start = get();
    document.body.classList.add('scrubbing');
    const decimals = (String(step).split('.')[1] || '').length;
    const move = (ev) => {
      const px = ev.shiftKey ? 12 : 4; // pixels per step
      let v = start + Math.round((ev.clientX - startX) / px) * step;
      v = Math.min(max, Math.max(min, +v.toFixed(decimals)));
      if (v !== get()) set(v);
    };
    const up = () => {
      label.removeEventListener('pointermove', move);
      label.removeEventListener('pointerup', up);
      label.removeEventListener('pointercancel', up);
      document.body.classList.remove('scrubbing');
    };
    label.addEventListener('pointermove', move);
    label.addEventListener('pointerup', up);
    label.addEventListener('pointercancel', up);
  });
}

/** True when the user is typing in a field (so global shortcuts stay quiet). */
export function isTyping(e) {
  const t = e.target;
  return t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
    && !(t instanceof HTMLInputElement && ['checkbox', 'range', 'color', 'button'].includes(t.type));
}
