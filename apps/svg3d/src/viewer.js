// The 3D preview: camera, lights, print bed and the model meshes.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toMeshArrays } from './geometry.js';

const CREASE = THREE.MathUtils.degToRad(32); // sharper than this stays a hard edge
const EDGE_ANGLE = 32; // outline edges sharper than this (degrees)

const COLOURS = {
  art: '#e9a23b',
  plate: '#8d9096',
  thin: '#ff3b30',
};

export class Viewer {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16171a);

    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 5000);
    this.camera.up.set(0, 0, 1); // Z up, like a slicer
    this.camera.position.set(90, -140, 120);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.addEventListener('change', () => this.requestRender());

    // Lighting: soft studio reflections + a key light that follows the camera
    // (from the upper left) and casts shadows, so relief reads on one colour.
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.3;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x1c1d21, 0.35));
    this.key = new THREE.DirectionalLight(0xffffff, 2.2);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.04;
    this.scene.add(this.key, this.key.target);
    const fill = new THREE.DirectionalLight(0xbfd4ff, 0.35);
    fill.position.set(80, 120, 40);
    this.scene.add(fill);

    this.showEdges = true;
    this.addBed();
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.compass = new Compass(container, this);

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.loop();
  }

  addBed() {
    // Invisible floor that only shows the model's shadow
    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(2000, 2000),
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.35 }),
    );
    this.floor.position.z = -0.02;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
    const grid = new THREE.GridHelper(256, 26, 0x3a3c42, 0x26272b);
    grid.rotation.x = Math.PI / 2; // lie flat on the XY plane
    grid.position.z = -0.01;
    this.scene.add(grid);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  /** Preview colours, e.g. { art: '#ff8800', plate: '#333333' }. Not exported. */
  setColours(colours) {
    Object.assign(COLOURS, colours);
    for (const obj of this.group.children) {
      if (obj.isMesh) obj.material.color.set(COLOURS[obj.userData.kind]);
    }
    this.requestRender();
  }

  /** Replace the shown model. Each entry: { manifold, kind: 'art'|'plate'|'thin' } */
  setParts(parts) {
    for (const child of [...this.group.children]) {
      child.geometry.dispose();
      child.material.dispose();
      this.group.remove(child);
    }
    for (const { manifold, kind } of parts) {
      if (!manifold) continue;
      const { positions, indices } = toMeshArrays(manifold);
      const indexed = new THREE.BufferGeometry();
      indexed.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      indexed.setIndex(new THREE.BufferAttribute(indices, 1));
      // Smooth shading across curves, hard edges at sharp corners
      const geo = toCreasedNormals(indexed, CREASE);
      const thin = kind === 'thin';
      const mat = new THREE.MeshStandardMaterial({
        color: COLOURS[kind],
        roughness: thin ? 0.9 : 0.5,
        metalness: 0.0,
        transparent: thin,
        opacity: thin ? 0.85 : 1,
        polygonOffset: true, // lets the outline lines sit on top cleanly
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.kind = kind;
      mesh.castShadow = !thin;
      mesh.receiveShadow = !thin;
      this.group.add(mesh);
      if (!thin) {
        const lines = new THREE.LineSegments(
          new THREE.EdgesGeometry(indexed, EDGE_ANGLE),
          new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }),
        );
        lines.userData.kind = 'edges';
        lines.visible = this.showEdges;
        this.group.add(lines);
      }
      indexed.dispose();
    }
    this.fitShadow();
    this.requestRender();
  }

  /** Dark outlines along sharp edges, so details show on single-colour models. */
  setEdges(on) {
    this.showEdges = on;
    for (const obj of this.group.children) if (obj.userData.kind === 'edges') obj.visible = on;
    this.requestRender();
  }

  /** Size the shadow camera to the model so shadows stay crisp. */
  fitShadow() {
    const box = new THREE.Box3().setFromObject(this.group);
    if (box.isEmpty()) return;
    const r = box.getSize(new THREE.Vector3()).length() / 2 + 5;
    this.modelRadius = r;
    this.modelCentre = box.getCenter(new THREE.Vector3());
    const cam = this.key.shadow.camera;
    cam.left = cam.bottom = -r * 1.3;
    cam.right = cam.top = r * 1.3;
    cam.near = 0.1;
    cam.far = r * 6;
    cam.updateProjectionMatrix();
  }

  /** Key light sits above and to the left of the camera, aimed at the model. */
  placeKeyLight() {
    const centre = this.modelCentre || this.controls.target;
    const r = this.modelRadius || 100;
    const cam = this.camera;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const toCam = cam.position.clone().sub(centre).normalize();
    const dir = toCam.addScaledVector(right, -0.9).add(new THREE.Vector3(0, 0, 0.9)).normalize();
    if (dir.z < 0.25) { dir.z = 0.25; dir.normalize(); } // always light from above the bed
    this.key.position.copy(centre).addScaledVector(dir, r * 3);
    this.key.target.position.copy(centre);
  }

  /** Camera presets: 'iso' (angled), 'top', 'front'. */
  setView(kind) {
    this.viewDir = {
      iso: new THREE.Vector3(0.45, -0.75, 0.6),
      top: new THREE.Vector3(0, -0.0001, 1),
      front: new THREE.Vector3(0, -1, 0.12),
      'x+': new THREE.Vector3(1, 0, 0.0001),
      'x-': new THREE.Vector3(-1, 0, 0.0001),
      'y+': new THREE.Vector3(0, 1, 0.0001),
      'y-': new THREE.Vector3(0, -1, 0.0001),
      'z+': new THREE.Vector3(0, -0.0001, 1),
      'z-': new THREE.Vector3(0, -0.0001, -1),
    }[kind] || null;
    this.frame();
  }

  /** Point the camera at the whole model. */
  frame() {
    const box = new THREE.Box3().setFromObject(this.group);
    if (box.isEmpty()) return;
    const radius = box.getSize(new THREE.Vector3()).length() / 2;
    const centre = box.getCenter(new THREE.Vector3());
    const dir = (this.viewDir || new THREE.Vector3(0.45, -0.75, 0.6)).clone().normalize();
    // Distance that fits a sphere around the model in both directions
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const dist = (radius / Math.sin(Math.min(vFov, hFov) / 2)) * 1.05;
    this.controls.target.copy(centre);
    this.camera.position.copy(centre).addScaledVector(dir, dist);
    this.controls.update();
    this.requestRender();
  }

  requestRender() {
    this.needsRender = true;
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    if (this.controls.update() || this.needsRender) {
      this.needsRender = false;
      this.placeKeyLight();
      this.renderer.render(this.scene, this.camera);
      this.compass?.draw();
    }
  }
}

/**
 * 3D compass in the corner of the view: shows which way X, Y and Z point.
 * Click an axis end to look at the model from that side.
 */
class Compass {
  constructor(container, viewer) {
    this.viewer = viewer;
    this.size = 92;
    const c = (this.canvas = document.createElement('canvas'));
    c.className = 'compass';
    c.title = 'Click an axis to view from that side';
    container.appendChild(c);
    this.ends = [];
    c.addEventListener('pointermove', (e) => {
      const hit = this.pick(e);
      const id = hit?.id ?? null;
      c.style.cursor = hit ? 'pointer' : '';
      if (id !== this.hover) { this.hover = id; this.draw(); }
    });
    c.addEventListener('pointerleave', () => { this.hover = null; this.draw(); });
    c.addEventListener('click', (e) => {
      const hit = this.pick(e);
      if (hit) viewer.setView(hit.id);
    });
  }

  pick(e) {
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bestD = 11;
    for (const end of this.ends) {
      const d = Math.hypot(end.x - x, end.y - y);
      if (d < bestD) { bestD = d; best = end; }
    }
    return best;
  }

  draw() {
    const c = this.canvas;
    const S = this.size;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== S * dpr) { c.width = c.height = S * dpr; c.style.width = c.style.height = S + 'px'; }
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    const mid = S / 2, len = S / 2 - 14;

    ctx.fillStyle = '#16171acc';
    ctx.beginPath(); ctx.arc(mid, mid, S / 2 - 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff14'; ctx.lineWidth = 1; ctx.stroke();

    const inv = this.viewer.camera.quaternion.clone().invert();
    const axes = [
      ['x', new THREE.Vector3(1, 0, 0), '#e5574f'],
      ['y', new THREE.Vector3(0, 1, 0), '#6cc04a'],
      ['z', new THREE.Vector3(0, 0, 1), '#4b8fe5'],
    ];
    this.ends = [];
    for (const [name, v, col] of axes) {
      const p = v.clone().applyQuaternion(inv); // camera space: x right, y up, z toward you
      for (const sign of [1, -1]) {
        this.ends.push({
          id: name + (sign > 0 ? '+' : '-'), label: name.toUpperCase(), col, pos: sign > 0,
          x: mid + p.x * len * sign, y: mid - p.y * len * sign, z: p.z * sign,
        });
      }
    }
    // Draw far ends first, so near ones sit on top
    for (const e of [...this.ends].sort((a, b) => a.z - b.z)) {
      const hot = this.hover === e.id;
      const fade = e.z < -0.05 ? 0.55 : 1;
      ctx.globalAlpha = fade;
      if (e.pos) {
        ctx.strokeStyle = e.col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(mid, mid); ctx.lineTo(e.x, e.y); ctx.stroke();
        ctx.fillStyle = e.col;
        ctx.beginPath(); ctx.arc(e.x, e.y, hot ? 9 : 8, 0, Math.PI * 2); ctx.fill();
        if (hot) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
        ctx.fillStyle = '#111';
        ctx.font = '600 10px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(e.label, e.x, e.y + 0.5);
      } else {
        ctx.fillStyle = hot ? e.col : '#16171a';
        ctx.strokeStyle = e.col; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(e.x, e.y, hot ? 6 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}
