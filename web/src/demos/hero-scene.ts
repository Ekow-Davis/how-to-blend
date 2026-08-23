/**
 * The landing hero's 3D object. Like `three-scenes.ts`, this module is the only
 * other thing that imports three and is always reached through `await import()`,
 * so it joins the same lazy chunk and never enters the first-load bundle.
 *
 * Two ways it can render, in priority order:
 *
 *   1. `/assets/brand/blender-logo.svg` — the official mark, downloaded from
 *      blender.org and dropped in by hand. It is NOT vendored into this repo:
 *      the Blender logo is a Blender Foundation trademark, and shipping a
 *      hand-traced approximation would be both a worse likeness and a worse
 *      idea than loading the real file. `content/assets.yaml` carries the
 *      licence line for it.
 *
 *   2. A built-in fallback — an extruded, bevelled ring-and-sphere form built
 *      from primitives. Not anyone's logo. It exists so the hero works on a
 *      clean checkout, and so the site is never broken by a missing asset.
 *
 * Either way the object is lit and shaded like a clay render in a Blender
 * viewport, because that is the thing the site is about.
 */
import * as THREE from "three";

export interface HeroHandle {
  /** Nudge the object's rotation — called by pointer drag. */
  rotateBy(dx: number, dy: number): void;
  /** Re-measure the canvas and redraw. Call after any layout change. */
  refresh(): void;
  /** True once the object is in the scene and the first frame has drawn. */
  ready: Promise<void>;
  /** Which of the two objects ended up rendering. */
  source(): "brand" | "fallback";
  dispose(): void;
}

const BRAND_SVG = "/assets/brand/blender-logo.svg";

/** Clay-render material — matte, slightly warm, reads as an unshaded viewport object. */
function clay(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.44,
    metalness: 0.08,
    flatShading: false
  });
}

/**
 * The fallback object. A torus at a tilt with a sphere nested inside it — the
 * generic vocabulary of 3D software (primitives, an orbit) rather than any
 * particular brand's mark.
 */
function fallbackObject(): THREE.Group {
  const g = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.2, 20, 72),
    clay(0xe87d0d)
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.rotation.z = -0.32;
  g.add(ring);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.66, 42, 30), clay(0xf4f1ea));
  g.add(core);

  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 2.1, 20),
    clay(0x2a5da8)
  );
  pin.rotation.z = Math.PI * 0.5;
  pin.rotation.y = 0.3;
  g.add(pin);

  return g;
}

/**
 * Extrude every path in an SVG into a solid. Centred on its own bounding box and
 * normalised to roughly the same size as the fallback, so swapping the asset in
 * does not require retuning the camera.
 */
async function extrudeSvg(url: string): Promise<THREE.Group> {
  const { SVGLoader } = await import("three/examples/jsm/loaders/SVGLoader.js");
  const loader = new SVGLoader();

  const data = await new Promise<Awaited<ReturnType<typeof loader.parse>>>(
    (resolve, reject) => {
      loader.load(url, resolve, undefined, () => reject(new Error("svg load failed")));
    }
  );

  const g = new THREE.Group();
  let layer = 0;
  for (const path of data.paths) {
    const fill = path.userData?.style?.fill;
    const color =
      fill && fill !== "none" ? new THREE.Color().setStyle(fill).getHex() : 0xe87d0d;
    // Pure white reads as blown out under the key light; warm it very slightly
    // so the back layer still shows shading rather than clipping to flat.
    const material = clay(color === 0xffffff ? 0xf6f1e8 : color);

    // Layered depth rather than one flat slab.
    //
    // The official mark is three stacked solid shapes — a white disc behind, the
    // Blender blue over it, the orange arc in front. Extruding all three to the
    // same depth makes their front faces coplanar, which z-fights into a
    // flickering mess. Giving each successive path more depth turns the stack
    // into actual relief: the mark reads as machined out of layers, which is
    // what "a 3D render of the logo" should look like.
    const depth = 10 + layer * 7;
    for (const shape of SVGLoader.createShapes(path)) {
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 1.6,
        bevelSize: 1.2,
        bevelSegments: 3
      });
      const mesh = new THREE.Mesh(geo, material);
      // Push each layer forward as well as making it thicker, so the silhouette
      // of every colour stays visible from an angle.
      mesh.position.z = layer * 1.5;
      g.add(mesh);
    }
    layer++;
  }

  // SVG's Y axis points down; three's points up.
  g.scale.y *= -1;

  const box = new THREE.Box3().setFromObject(g);
  const size = new THREE.Vector3();
  const centre = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(centre);

  if (g.children.length === 0) {
    // Nothing parsed — hand back an empty group so the caller's child-count
    // check rejects it rather than mounting an invisible object.
    return new THREE.Group();
  }

  const inner = new THREE.Group();
  g.position.sub(centre);
  inner.add(g);
  const scale = 2.7 / Math.max(size.x, size.y, size.z || 1);
  inner.scale.setScalar(scale);
  return inner;
}

export async function heroScene(
  canvas: HTMLCanvasElement,
  opts: { static?: boolean } = {}
): Promise<HeroHandle> {
  const isStatic = opts.static === true;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0.35, 6.4);

  // Three-point-ish rig: a warm key, a cool blue fill from the opposite side, and
  // a soft ambient so the shadow side never goes to black.
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const key = new THREE.DirectionalLight(0xfff2df, 2.6);
  key.position.set(3.2, 4, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9dc0f5, 1.1);
  fill.position.set(-4.5, -1.4, 2.2);
  scene.add(fill);

  const pivot = new THREE.Group();
  scene.add(pivot);

  let usedSource: "brand" | "fallback" = "fallback";
  let raf = 0;
  let disposed = false;

  function fit(): void {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    // Round once, compare and assign the same value — comparing a rounded target
    // against a truncated assignment makes the condition true forever and clears
    // the bitmap on every call. (See docs/decisions.md §6.)
    const tw = Math.round(w * renderer.getPixelRatio());
    const th = Math.round(h * renderer.getPixelRatio());
    if (canvas.width !== tw || canvas.height !== th) {
      renderer.setSize(w, h, false);
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function render(): void {
    fit();
    renderer.render(scene, camera);
  }

  /**
   * Is the brand SVG actually there?
   *
   * A bare `res.ok` is NOT sufficient, and getting this wrong produced an empty
   * hero. Vite's dev server (and most SPA hosts) answer an unknown path with
   * index.html and a 200, so the check passed, SVGLoader was handed a page of
   * HTML, parsed zero paths out of it, and returned a group with no children —
   * a blank viewport with no error anywhere to explain it.
   *
   * So: require a 200 AND an SVG content type, and treat anything else as absent.
   */
  async function brandAssetExists(): Promise<boolean> {
    try {
      const res = await fetch(BRAND_SVG, { method: "HEAD" });
      if (!res.ok) return false;
      const type = res.headers.get("content-type") ?? "";
      return type.includes("svg");
    } catch {
      return false;
    }
  }

  const ready = (async () => {
    let object: THREE.Group | null = null;
    if (await brandAssetExists()) {
      try {
        const extruded = await extrudeSvg(BRAND_SVG);
        // Second guard: a file that exists but yields no geometry is still a
        // blank hero. Only accept it if something actually came out.
        if (extruded.children.length > 0) {
          object = extruded;
          usedSource = "brand";
        }
      } catch {
        object = null;
      }
    }
    if (!object) {
      object = fallbackObject();
      usedSource = "fallback";
    }
    if (disposed) return;
    pivot.add(object);
    pivot.rotation.set(-0.16, -0.5, 0);
    render();

    if (!isStatic) {
      // Idle drift, so the object reads as live before anyone touches it. Drag
      // input is added straight onto the same rotation, so grabbing it feels
      // like taking over rather than switching modes.
      const loop = (): void => {
        pivot.rotation.y += 0.0022;
        render();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
  })();

  return {
    ready,
    source: () => usedSource,
    /**
     * Re-measure and redraw. Needed because the canvas starts inside a
     * `v-show` that is false — display:none means clientWidth is 0, so the
     * first render sizes the drawing buffer to 1x1. The animation loop fixes
     * that on its next frame, but under reduced motion there IS no loop, so
     * without this the object stays 1x1 and invisible forever.
     */
    refresh() {
      render();
    },
    rotateBy(dx, dy) {
      pivot.rotation.y += dx * 0.0075;
      pivot.rotation.x = THREE.MathUtils.clamp(
        pivot.rotation.x + dy * 0.0055,
        -0.85,
        0.85
      );
      if (isStatic) render();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) (mat as THREE.Material).dispose();
      });
      renderer.dispose();
    }
  };
}
