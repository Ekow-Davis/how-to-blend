/**
 * The three.js demos — Orientation, Modeling, Materials. This module is the ONLY
 * thing that imports three, and it is itself always dynamically imported, so three
 * lands in its own lazy chunk and never in the first-load bundle (SPEC §5).
 *
 * Every scene accepts { static: true } for prefers-reduced-motion: one rendered
 * frame, no rAF loop, no auto-rotation. Sliders still re-render on demand.
 */
import * as THREE from "three";

export interface Disposable {
  dispose(): void;
}

interface SceneOpts {
  static?: boolean;
}

const FOV = 38;

/**
 * Pull the camera back far enough that a sphere of `radius` fits the frame on BOTH
 * axes. The demo strip's canvas is wide and short, so fitting vertically is what
 * actually binds — a fixed camera distance clips the subject the moment the strip
 * gets shorter than it is wide.
 */
function distanceFor(radius: number, aspect: number): number {
  const vFov = (FOV * Math.PI) / 180;
  const vertical = radius / Math.tan(vFov / 2);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const horizontal = radius / Math.tan(hFov / 2);
  return Math.max(vertical, horizontal) * 1.12;
}

interface Base {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  isStatic: boolean;
  render(): void;
  setFrame(fn: (() => void) | null): void;
  dispose(): void;
}

function base(canvas: HTMLCanvasElement, opts: SceneOpts, fitRadius = 1.5): Base {
  const isStatic = opts.static === true;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, distanceFor(fitRadius, 1));

  // Coloured rig rather than white-on-grey. A warm key against a cool sky
  // bounce is the standard setup from 05.2, and it makes the demo objects read
  // as lit things rather than as flat clay tests.
  scene.add(new THREE.HemisphereLight(0xbcd4f5, 0x3a3230, 1.15));
  const key = new THREE.DirectionalLight(0xfff0d8, 2.1);
  key.position.set(2.4, 3, 2.6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fb8ef, 0.95);
  rim.position.set(-3, -1, -2);
  scene.add(rim);

  let raf = 0;
  let onFrame: (() => void) | null = null;
  const render = (): void => renderer.render(scene, camera);

  function resize(): void {
    const w = canvas.clientWidth || 400;
    const h = canvas.clientHeight || 300;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = distanceFor(fitRadius, camera.aspect);
    camera.updateProjectionMatrix();
    if (isStatic) render();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  if (!isStatic) {
    const loop = (): void => {
      raf = requestAnimationFrame(loop);
      onFrame?.();
      render();
    };
    loop();
  }

  return {
    scene,
    camera,
    isStatic,
    render,
    setFrame(fn) {
      onFrame = fn;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
    }
  };
}

/** Cheap deterministic ridged noise — enough to read as bumps, then as spikes. */
function noise3(x: number, y: number, z: number): number {
  const a =
    Math.sin(x * 2.3 + Math.cos(y * 1.7)) *
    Math.sin(y * 2.9 + Math.cos(z * 2.1)) *
    Math.sin(z * 2.5 + Math.cos(x * 1.3));
  const b = Math.sin(x * 5.1) * Math.sin(y * 4.7) * Math.sin(z * 5.3);
  return Math.max(0, a * 0.7 + b * 0.3);
}

/* ── 04 Materials — smooth → spiked, fresh → weathered ───────────────────── */

export interface MaterialsScene extends Disposable {
  setBumps(v: number): void;
  setWear(v: number): void;
}

export function materialsScene(canvas: HTMLCanvasElement, opts: SceneOpts = {}): MaterialsScene {
  // radius 1.25 plus up to 0.85 of displacement at full bump
  const ctx = base(canvas, opts, 2.1);
  const geo = new THREE.IcosahedronGeometry(1.25, 40);
  const rest = Float32Array.from(geo.attributes.position.array);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe8a34d, roughness: 0.35, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  ctx.scene.add(mesh);
  mesh.rotation.set(0.24, 0.6, 0);
  let bumps = 0;

  function apply(): void {
    const pos = geo.attributes.position;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const j = i * 3;
      const x = rest[j];
      const y = rest[j + 1];
      const z = rest[j + 2];
      // displacement along the normal — height, not colour. That is the lesson.
      const d = 1 + bumps * Math.pow(noise3(x, y, z), 1.8) * 0.85;
      arr[j] = x * d;
      arr[j + 1] = y * d;
      arr[j + 2] = z * d;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    if (ctx.isStatic) ctx.render();
  }
  apply();
  if (!ctx.isStatic) {
    ctx.setFrame(() => {
      mesh.rotation.y += 0.004;
      mesh.rotation.x = 0.24;
    });
  }

  return {
    setBumps(v) {
      bumps = v;
      apply();
    },
    setWear(v) {
      mat.roughness = 0.08 + v * 0.9;
      // Subdivided reads warmer and richer; the blocky state stays pale and raw.
      mat.color.setHex(v > 0.55 ? 0xe87d0d : 0xe8c9a0);
      if (ctx.isStatic) ctx.render();
    },
    dispose() {
      ctx.dispose();
      geo.dispose();
      mat.dispose();
    }
  };
}

/* ── 02 Modeling — cube → subdivided form, cage visible ──────────────────── */

export interface ModelingScene extends Disposable {
  setLevel(n: number): void;
  setCage(on: boolean): void;
}

export function modelingScene(canvas: HTMLCanvasElement, opts: SceneOpts = {}): ModelingScene {
  // half the 1.72 cage's body diagonal, so the corners stay in frame while it spins
  const ctx = base(canvas, opts, 1.55);
  const geo = new THREE.BoxGeometry(1.7, 1.7, 1.7, 14, 14, 14);
  const rest = Float32Array.from(geo.attributes.position.array);
  const mat = new THREE.MeshStandardMaterial({ color: 0xc98a63, roughness: 0.62, metalness: 0.02 });
  const mesh = new THREE.Mesh(geo, mat);

  // The cage stays cubic while the surface it controls does not — the whole point
  // about control loops rather than more subdivisions.
  const cageGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.72, 1.72, 1.72, 2, 2, 2));
  const cageMat = new THREE.LineBasicMaterial({ color: 0x2a5da8 });
  const cage = new THREE.LineSegments(cageGeo, cageMat);

  ctx.scene.add(mesh, cage);
  mesh.rotation.set(0.3, 0.7, 0);
  cage.rotation.copy(mesh.rotation);
  let t = 0;

  function apply(): void {
    const pos = geo.attributes.position;
    const arr = pos.array as Float32Array;
    const r = 1.25;
    for (let i = 0; i < pos.count; i++) {
      const j = i * 3;
      const x = rest[j];
      const y = rest[j + 1];
      const z = rest[j + 2];
      const len = Math.hypot(x, y, z) || 1;
      arr[j] = x * (1 - t) + (x / len) * r * t;
      arr[j + 1] = y * (1 - t) + (y / len) * r * t;
      arr[j + 2] = z * (1 - t) + (z / len) * r * t;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    if (ctx.isStatic) ctx.render();
  }
  apply();
  if (!ctx.isStatic) {
    ctx.setFrame(() => {
      mesh.rotation.y += 0.005;
      mesh.rotation.x = 0.3;
      cage.rotation.copy(mesh.rotation);
    });
  }

  return {
    setLevel(n) {
      t = Math.max(0, Math.min(1, n / 3));
      apply();
    },
    setCage(on) {
      cage.visible = on;
      if (ctx.isStatic) ctx.render();
    },
    dispose() {
      ctx.dispose();
      geo.dispose();
      mat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
    }
  };
}

/* ── 01 Orientation — orbit, ortho snaps, and the 3D cursor ──────────────── */

export interface OrientationScene extends Disposable {
  setView(name: "front" | "right" | "top" | "user"): void;
  clearCursor(): void;
}

export function orientationScene(
  canvas: HTMLCanvasElement,
  opts: SceneOpts & { onCursor?: () => void } = {}
): OrientationScene {
  // the head is 1.06 at the ears; leave room for the cursor rings on the surface
  const ctx = base(canvas, opts, 1.35);
  const onCursor = opts.onCursor ?? (() => {});

  // A Suzanne stand-in built from primitives — no asset to license or download.
  const group = new THREE.Group();
  const grey = new THREE.MeshStandardMaterial({ color: 0x7fa6d9, roughness: 0.55, metalness: 0.05 });
  const headGeo = new THREE.SphereGeometry(1, 48, 32);
  const head = new THREE.Mesh(headGeo, grey);
  head.scale.set(1, 0.92, 1.06);
  const muzzleGeo = new THREE.SphereGeometry(0.52, 32, 24);
  const muzzle = new THREE.Mesh(muzzleGeo, grey);
  muzzle.position.set(0, -0.24, 0.86);
  muzzle.scale.set(1, 0.7, 0.8);
  const earGeo = new THREE.TorusGeometry(0.34, 0.1, 16, 32);
  const earL = new THREE.Mesh(earGeo, grey);
  earL.position.set(-1.06, 0.1, 0);
  earL.rotation.y = Math.PI / 2;
  const earR = new THREE.Mesh(earGeo, grey);
  earR.position.set(1.06, 0.1, 0);
  earR.rotation.y = Math.PI / 2;
  group.add(head, muzzle, earL, earR);
  ctx.scene.add(group);

  // the 3D cursor: accent + ink concentric rings, billboarded to camera
  const cursor = new THREE.Group();
  const ringGeo = new THREE.TorusGeometry(0.16, 0.02, 8, 32);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xe87d0d });
  const ring2Geo = new THREE.TorusGeometry(0.09, 0.015, 8, 24);
  const ring2Mat = new THREE.MeshBasicMaterial({ color: 0x2a5da8 });
  cursor.add(new THREE.Mesh(ringGeo, ringMat), new THREE.Mesh(ring2Geo, ring2Mat));
  cursor.visible = false;
  ctx.scene.add(cursor);

  let rx = 0.1;
  let ry = 0.5;
  let tx = rx;
  let ty = ry;
  let dragging = false;
  let last: { x: number; y: number } | null = null;
  let moved = 0;
  let placed = false;
  const ray = new THREE.Raycaster();
  const v = new THREE.Vector2();

  const apply = (): void => {
    group.rotation.set(rx, ry, 0);
    if (ctx.isStatic) ctx.render();
  };
  apply();
  ctx.setFrame(() => {
    // rotation eased toward the target at 16%/frame — snapping feels mechanical
    rx += (tx - rx) * 0.16;
    ry += (ty - ry) * 0.16;
    group.rotation.set(rx, ry, 0);
    cursor.lookAt(ctx.camera.position);
  });

  const down = (e: PointerEvent): void => {
    dragging = true;
    moved = 0;
    last = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent): void => {
    if (!dragging || !last) return;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    moved += Math.abs(dx) + Math.abs(dy);
    ty += dx * 0.008;
    tx += dy * 0.006;
    tx = Math.max(-1.2, Math.min(1.2, tx));
    last = { x: e.clientX, y: e.clientY };
    if (ctx.isStatic) {
      rx = tx;
      ry = ty;
      apply();
    }
  };
  const up = (e: PointerEvent): void => {
    dragging = false;
    // a click that did not drag places the cursor; 4px of slop keeps a shaky
    // click from being read as an orbit
    if (moved >= 4) return;
    const r = canvas.getBoundingClientRect();
    v.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    v.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(v, ctx.camera);
    const hit = ray.intersectObjects([head, muzzle, earL, earR], false)[0];
    if (!hit) return;
    cursor.position.copy(hit.point);
    cursor.visible = true;
    cursor.lookAt(ctx.camera.position);
    if (ctx.isStatic) ctx.render();
    if (!placed) {
      placed = true;
      onCursor();
    }
  };

  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);

  const VIEWS: Record<string, [number, number]> = {
    front: [0, 0],
    right: [0, Math.PI / 2],
    top: [-Math.PI / 2, 0],
    user: [0.1, 0.5]
  };

  return {
    setView(name) {
      const a = VIEWS[name] ?? VIEWS.user;
      tx = a[0];
      ty = a[1];
      if (ctx.isStatic) {
        rx = tx;
        ry = ty;
        apply();
      }
    },
    clearCursor() {
      cursor.visible = false;
      if (ctx.isStatic) ctx.render();
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      ctx.dispose();
      headGeo.dispose();
      muzzleGeo.dispose();
      earGeo.dispose();
      grey.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
    }
  };
}
