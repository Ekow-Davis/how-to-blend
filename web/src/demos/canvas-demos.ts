/**
 * Canvas 2D concept demos. Ported from the handoff's tdb-three.js, which is the one
 * file worth porting closely: framework-agnostic factories taking a canvas plus
 * options and returning imperative setters and a dispose().
 *
 * No three.js in this module — it is imported by domains that need no 3D at all, so
 * pulling the 3D chunk in here would blow the first-load budget for them.
 *
 * Canvas code reads the Modernist tokens at draw time via getComputedStyle, so the
 * demos stay in the palette if the tokens change.
 */

export interface Disposable {
  dispose(): void;
}

interface Tokens {
  ink: string;
  accent: string;
  mid: string;
  light: string;
  dark: string;
  /** Subject colours — see the note in tokens() below. */
  warm: string;
  warmDeep: string;
  cool: string;
}

function tokens(el: Element): Tokens {
  const cs = getComputedStyle(el);
  const read = (n: string, fallback: string): string =>
    cs.getPropertyValue(n).trim() || fallback;
  return {
    ink: read("--color-text", "#201e1d"),
    // Subject colours. The demos previously drew every subject in neutral greys,
    // which made them read as diagrams rather than as renders — these give each
    // pad an actual palette while still coming from the token sheet.
    warm: read("--color-accent-400", "#f0a445"),
    warmDeep: read("--color-accent-600", "#c2620a"),
    cool: read("--color-accent-2", "#2a5da8"),
    accent: read("--color-accent", "#ec3013"),
    mid: read("--color-neutral-400", "#bab6b6"),
    light: read("--color-neutral-200", "#eae7e7"),
    dark: read("--color-neutral-800", "#444141")
  };
}

/**
 * One rounded pixel target used for BOTH the size comparison and the assignment.
 * Comparing against Math.round(w*dpr) while assigning the truncated w*dpr makes the
 * condition true forever, so every call reassigns canvas.width and silently clears
 * the bitmap. (Bug 1 in the handoff — do not reintroduce it.)
 */
function fitCanvas(canvas: HTMLCanvasElement): {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
} {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 400;
  const h = canvas.clientHeight || 300;
  const W = Math.round(w * dpr);
  const H = Math.round(h * dpr);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(W / w, 0, 0, H / h, 0, 0);
  return { ctx, w, h };
}

const MONO = "500 11px 'IBM Plex Mono', monospace";

/* ── 03 Sculpting — the cursor becomes the brush ─────────────────────────── */

export interface SculptPad extends Disposable {
  setBrush(v: number): void;
  setMode(m: "pull" | "indent"): void;
  setRetopo(v: boolean): void;
  reset(): void;
}

export function sculptPad(
  canvas: HTMLCanvasElement,
  opts: { onStats?: (s: { verts: number; retopo: boolean }) => void } = {}
): SculptPad {
  const N = 200;
  let radii = new Array<number>(N).fill(1);
  let brush = 46;
  let mode: "pull" | "indent" = "pull";
  let retopo = false;
  let cursor: { x: number; y: number } | null = null;
  let dragging = false;
  const onStats = opts.onStats ?? (() => {});

  interface Geo {
    cx: number;
    cy: number;
    base: number;
  }
  const geo = (w: number, h: number): Geo => ({
    cx: w / 2,
    cy: h / 2,
    base: Math.min(w, h) * 0.3
  });
  const pt = (i: number, g: Geo): { x: number; y: number } => {
    const a = (i / N) * Math.PI * 2;
    const r = g.base * radii[i];
    return { x: g.cx + Math.cos(a) * r, y: g.cy + Math.sin(a) * r };
  };

  function draw(): void {
    const { ctx, w, h } = fitCanvas(canvas);
    const t = tokens(canvas);
    const g = geo(w, h);
    ctx.clearRect(0, 0, w, h);

    const pts: { x: number; y: number }[] = [];
    const step = retopo ? Math.round(N / 16) : 1;
    for (let i = 0; i < N; i += step) pts.push(pt(i, g));

    ctx.beginPath();
    if (retopo) {
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    } else {
      ctx.moveTo(
        (pts[0].x + pts[pts.length - 1].x) / 2,
        (pts[0].y + pts[pts.length - 1].y) / 2
      );
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    }
    ctx.closePath();
    // Retopologised reads as a cool, structured mesh; the raw sculpt as warm clay.
    ctx.fillStyle = retopo ? "#9fc0ea" : "#c98a63";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = t.ink;
    ctx.stroke();

    if (retopo) {
      // visible cross-quad edge flow plus accent vertex squares
      ctx.strokeStyle = t.dark;
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const o = pts[(i + Math.floor(pts.length / 2)) % pts.length];
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(o.x, o.y);
        ctx.stroke();
      }
      ctx.fillStyle = t.accent;
      pts.forEach((p) => ctx.fillRect(p.x - 3, p.y - 3, 6, 6));
    }

    if (cursor && !retopo) {
      ctx.strokeStyle = t.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, brush, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cursor.x, cursor.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = t.accent;
      ctx.fill();
    }
  }

  function sculpt(): void {
    if (retopo || !cursor) return;
    const { w, h } = fitCanvas(canvas);
    const g = geo(w, h);
    for (let i = 0; i < N; i++) {
      const p = pt(i, g);
      const d = Math.hypot(p.x - cursor.x, p.y - cursor.y);
      if (d < brush) {
        const fall = Math.pow(1 - d / brush, 2);
        radii[i] += (mode === "pull" ? 1 : -1) * fall * 0.035;
        radii[i] = Math.max(0.45, Math.min(1.9, radii[i]));
      }
    }
    draw();
  }

  const local = (e: PointerEvent): { x: number; y: number } => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: PointerEvent): void => {
    dragging = true;
    cursor = local(e);
    canvas.setPointerCapture?.(e.pointerId);
    sculpt();
  };
  const move = (e: PointerEvent): void => {
    cursor = local(e);
    if (dragging) sculpt();
    else draw();
  };
  const up = (): void => {
    dragging = false;
  };
  const out = (): void => {
    cursor = null;
    dragging = false;
    draw();
  };

  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointerleave", out);
  const ro = new ResizeObserver(() => draw());
  ro.observe(canvas);
  draw();
  onStats({ verts: N, retopo: false });

  return {
    setBrush(v) {
      brush = v;
      draw();
    },
    setMode(m) {
      mode = m;
    },
    setRetopo(v) {
      retopo = v;
      draw();
      onStats({ verts: v ? 16 : N, retopo: v });
    },
    reset() {
      radii = new Array<number>(N).fill(1);
      retopo = false;
      draw();
      onStats({ verts: N, retopo: false });
    },
    dispose() {
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointerleave", out);
    }
  };
}

/* ── 06 Rendering — samples vs time, denoise, engine ─────────────────────── */

export interface RenderPad extends Disposable {
  setSamples(v: number): void;
  setDenoise(v: boolean): void;
  setEngine(v: "cycles" | "eevee"): void;
}

export const SAMPLE_STOPS = [8, 16, 32, 64, 128, 256, 512, 1024] as const;

export function renderPad(
  canvas: HTMLCanvasElement,
  opts: { onTime?: (t: number) => void } = {}
): RenderPad {
  const onTime = opts.onTime ?? (() => {});
  let samples = 8;
  let denoise = false;
  let engine: "cycles" | "eevee" = "cycles";
  let shown = 0;
  let timer: ReturnType<typeof setTimeout> | 0 = 0;

  const target = (): number =>
    engine === "eevee"
      ? 0.6 + (samples / 1024) * 1.4
      : 1.6 + Math.pow(samples, 0.92) * 0.14;

  function draw(): void {
    const { ctx, w, h } = fitCanvas(canvas);
    const t = tokens(canvas);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = t.light;
    ctx.fillRect(0, 0, w, h);
    // Warm floor rather than grey — the render pad is about how light behaves.
    ctx.fillStyle = "#d8c3a6";
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    const cx = w / 2;
    const cy = h * 0.55;
    const r = Math.min(w, h) * 0.2;

    // Cycles traces a soft shadow; Eevee stamps a cheap hard one.
    if (engine === "cycles") {
      const sg = ctx.createRadialGradient(cx + 12, h * 0.76, 4, cx + 12, h * 0.76, r * 1.5);
      sg.addColorStop(0, "rgba(32,30,29,.55)");
      sg.addColorStop(1, "rgba(32,30,29,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(cx + 12, h * 0.76, r * 1.4, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(32,30,29,.42)";
      ctx.beginPath();
      ctx.ellipse(cx + 12, h * 0.76, r * 0.95, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const bg = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.5, r * 0.1, cx, cy, r);
    bg.addColorStop(0, "#fff4e2");
    // Cycles rolls off through a warm midtone into a cool shadow; Eevee's
    // approximation holds its midtone much later, which is the visible tell.
    bg.addColorStop(engine === "cycles" ? 0.75 : 0.9, engine === "cycles" ? "#e0a25c" : "#cbb9a4");
    bg.addColorStop(1, "#3d4a63");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // noise amplitude 2.1/√samples — visibly halves per 4× samples, as in 06.2
    const noise = engine === "eevee" ? 0.04 : Math.min(0.85, 2.1 / Math.sqrt(samples));
    if (noise > 0.01) {
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = img.data;
      const amp = noise * 150;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * amp;
        d[i] += n;
        d[i + 1] += n;
        d[i + 2] += n;
      }
      ctx.putImageData(img, 0, 0);
      if (denoise) {
        // blur proportional to remaining noise — deliberately waxy at low samples
        const waxy = Math.min(9, noise * 12);
        ctx.filter = `blur(${waxy.toFixed(1)}px)`;
        ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);
        ctx.filter = "none";
      }
    }

    ctx.fillStyle = t.ink;
    ctx.font = MONO;
    ctx.fillText(
      `${engine.toUpperCase()} · ${samples} SAMPLES${denoise ? " · DENOISED" : ""}${
        denoise && noise > 0.35 ? " · WAXY" : ""
      }`,
      10,
      18
    );
  }

  // setTimeout, not rAF: the readout must keep converging in a hidden tab.
  function tick(): void {
    const goal = target();
    if (Math.abs(shown - goal) > 0.05) {
      shown += (goal - shown) * 0.12;
      onTime(shown);
      timer = setTimeout(tick, 32);
    } else {
      shown = goal;
      onTime(shown);
    }
  }

  const ro = new ResizeObserver(() => draw());
  ro.observe(canvas);
  draw();
  tick();

  return {
    setSamples(v) {
      samples = v;
      draw();
      clearTimeout(timer);
      tick();
    },
    setDenoise(v) {
      denoise = v;
      draw();
    },
    setEngine(v) {
      engine = v;
      draw();
      clearTimeout(timer);
      tick();
    },
    dispose() {
      clearTimeout(timer);
      ro.disconnect();
    }
  };
}

/* ── 09 Animation — frame rate and easing ────────────────────────────────── */

export interface FpsBall extends Disposable {
  setFps(v: number): void;
  setEased(v: boolean): void;
  setRunning(v: boolean): void;
  step(): void;
}

export function fpsBall(
  canvas: HTMLCanvasElement,
  opts: { paused?: boolean } = {}
): FpsBall {
  let fps = 24;
  let eased = true;
  let raf = 0;
  let last = 0;
  let phase = 0;
  let running = !opts.paused;

  function draw(): void {
    const { ctx, w, h } = fitCanvas(canvas);
    const t = tokens(canvas);
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h - 18);
    ctx.lineTo(w, h - 18);
    ctx.stroke();

    const p = phase % 1;
    const x = 26 + p * (w - 52);
    const b = Math.abs(Math.sin(p * Math.PI * 3));
    // the only difference between the two readings: how the height is interpolated
    const lift = eased ? Math.pow(b, 0.6) : b;
    const y = h - 30 - lift * (h - 90);
    const squash = 1 + (1 - lift) * 0.35;

    ctx.fillStyle = t.accent;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 * squash, 14 / squash, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.ink;
    ctx.font = MONO;
    ctx.fillText(
      `${fps} FPS · ${eased ? "EASED" : "LINEAR"}${running ? "" : " · PAUSED"}`,
      8,
      14
    );
  }

  function loop(t: number): void {
    raf = requestAnimationFrame(loop);
    if (!running) return;
    if (!last) last = t;
    const stepMs = 1000 / fps;
    if (t - last >= stepMs) {
      const frames = Math.floor((t - last) / stepMs);
      last += frames * stepMs;
      phase += frames * (stepMs / 2600);
      draw();
    }
  }

  const ro = new ResizeObserver(() => draw());
  ro.observe(canvas);
  draw();
  raf = requestAnimationFrame(loop);

  return {
    setFps(v) {
      fps = v;
      last = 0;
      draw();
    },
    setEased(v) {
      eased = v;
      draw();
    },
    setRunning(v) {
      running = v;
      last = 0;
      draw();
    },
    step() {
      phase += 1 / fps / 2.6;
      draw();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
    }
  };
}

/* ── 10 Effects — pre-baked shatter, then raw vs composited ──────────────── */

export interface ShatterPad extends Disposable {
  strike(): void;
  setSplit(v: number): void;
  reset(): void;
}

interface Shard {
  x: number;
  y: number;
  w: number;
  h: number;
  poly: [number, number][];
  vx: number;
  vy: number;
  vr: number;
  ox: number;
  oy: number;
  rot: number;
}

/**
 * Per-shard colour for the compositing demo.
 *
 * The point of the raw/composited wipe is to show what a grade actually does, and
 * that is invisible on flat grey blocks. So each shard gets a hue from a small
 * palette and the two sides of the wipe treat it differently:
 *
 *   raw  — the hue at low saturation and flat lightness, no shading. This is what
 *          an ungraded render out of the engine looks like: correct, and dead.
 *   comp — the same hue saturated, with a warm-to-cool vertical ramp per shard,
 *          a lit top edge and a rim. Same geometry, same colours underneath.
 *
 * Hues are spaced around the wheel from a fixed offset so the set reads as a
 * deliberate palette rather than as random confetti, and the sequence is stable
 * between renders because it is derived from the index.
 */
const SHARD_HUES = [24, 38, 8, 196, 210, 52, 168, 340];

function shardHue(i: number): number {
  return SHARD_HUES[i % SHARD_HUES.length];
}

/** Ungraded: the hue is there, but flat and desaturated. */
function rawFill(i: number): string {
  return `hsl(${shardHue(i)} 22% 63%)`;
}

/** Graded: saturated, with a light-to-shadow ramp across the shard. */
function compFill(
  ctx: CanvasRenderingContext2D,
  i: number,
  w: number,
  h: number
): CanvasGradient {
  const hue = shardHue(i);
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  // warm, bright key on the upper-left of each piece
  g.addColorStop(0, `hsl(${hue + 8} 82% 68%)`);
  g.addColorStop(0.55, `hsl(${hue} 72% 52%)`);
  // cool shadow side — the classic warm-key/cool-shadow grade from 10.3
  g.addColorStop(1, `hsl(${hue - 26} 46% 30%)`);
  return g;
}

export function shatterPad(
  canvas: HTMLCanvasElement,
  opts: { onSettled?: () => void } = {}
): ShatterPad {
  const onSettled = opts.onSettled ?? (() => {});
  let shards: Shard[] = [];
  let timer: ReturnType<typeof setInterval> | 0 = 0;
  let settled = false;
  let split = 0.5;
  let struck = false;
  let seed = 8;
  // fixed seed: every swing lands identically, which is the copy's point about
  // bakeable, art-directable sims
  const rnd = (): number => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

  function build(): void {
    const { w, h } = fitCanvas(canvas);
    const cols = 6;
    const rows = 4;
    const px = w * 0.5;
    const py = h * 0.52;
    seed = 8;
    shards = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = w * 0.16 + (c / cols) * w * 0.68;
        const y = h * 0.16 + (r / rows) * h * 0.6;
        const sw = (w * 0.68) / cols;
        const sh = (h * 0.6) / rows;
        const jx = (rnd() - 0.5) * sw * 0.5;
        const jy = (rnd() - 0.5) * sh * 0.5;
        const cxs = x + sw / 2 + jx;
        const cys = y + sh / 2 + jy;
        const dx = cxs - px;
        const dy = cys - py;
        const dist = Math.hypot(dx, dy) || 1;
        shards.push({
          x,
          y,
          w: sw,
          h: sh,
          poly: [
            [0, 0],
            [sw + jx * 0.4, jy * 0.5],
            [sw + jx * 0.2, sh + jy * 0.3],
            [jx * 0.3, sh]
          ],
          vx: (dx / dist) * (150 + rnd() * 220),
          vy: (dy / dist) * (110 + rnd() * 180) - 90,
          vr: (rnd() - 0.5) * 7,
          ox: 0,
          oy: 0,
          rot: 0
        });
      }
    }
  }

  function drawFrame(mode: "raw" | "comp", clip?: [number, number]): void {
    const { ctx, w, h } = fitCanvas(canvas);
    const t = tokens(canvas);
    ctx.save();
    if (clip) {
      ctx.beginPath();
      ctx.rect(clip[0], 0, clip[1] - clip[0], h);
      ctx.clip();
    }
    ctx.fillStyle = mode === "comp" ? t.dark : t.light;
    ctx.fillRect(0, 0, w, h);

    shards.forEach((s, i) => {
      ctx.save();
      ctx.translate(s.x + s.ox + s.w / 2, s.y + s.oy + s.h / 2);
      ctx.rotate(s.rot);
      ctx.beginPath();
      s.poly.forEach((p, k) =>
        k
          ? ctx.lineTo(p[0] - s.w / 2, p[1] - s.h / 2)
          : ctx.moveTo(p[0] - s.w / 2, p[1] - s.h / 2)
      );
      ctx.closePath();

      if (mode === "comp") {
        ctx.fillStyle = compFill(ctx, i, s.w, s.h);
        ctx.fill();
        // A bright rim on the lit edge — the separation a grade buys you.
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `hsl(${shardHue(i) + 14} 92% 76%)`;
        ctx.stroke();
      } else {
        ctx.fillStyle = rawFill(i);
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(40,38,36,0.45)";
        ctx.stroke();
      }
      ctx.restore();
    });

    if (mode === "comp") {
      const gr = ctx.createRadialGradient(
        w / 2,
        h / 2,
        Math.min(w, h) * 0.2,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.75
      );
      gr.addColorStop(0, "rgba(0,0,0,0)");
      gr.addColorStop(1, "rgba(0,0,0,0.65)");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 0.09;
      for (let i = 0; i < 900; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = mode === "comp" ? "#fff" : t.ink;
    ctx.font = MONO;
    if (mode === "comp") {
      const label = "COMPOSITED — GRADE, GLARE, VIGNETTE, GRAIN";
      // right-aligned so the two labels never collide at the split
      ctx.fillText(label, Math.max(10, w - 10 - ctx.measureText(label).width), 18);
    } else {
      ctx.fillText("RAW PASS — STRAIGHT OUT OF THE SIM", 10, 18);
    }
    ctx.restore();
  }

  function paint(): void {
    const { ctx, w, h } = fitCanvas(canvas);
    if (!settled) {
      drawFrame("raw");
      return;
    }
    const x = split * w;
    drawFrame("raw", [0, x]);
    drawFrame("comp", [x, w]);
    const t = tokens(canvas);
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  build();
  drawFrame("raw");
  const ro = new ResizeObserver(() => {
    if (!struck) build();
    paint();
  });
  ro.observe(canvas);

  return {
    strike() {
      clearInterval(timer);
      struck = true;
      settled = false;
      split = 0.5;
      build();
      const { h } = fitCanvas(canvas);
      const start = performance.now();
      let lastT = start;
      // interval + wall-clock dt, not rAF: a simulation that must FINISH cannot be
      // driven by rAF, which is starved in a hidden tab — the sim would never
      // settle and the wipe handle would never appear. (Bug 2 in the handoff.)
      timer = setInterval(() => {
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
        const elapsed = now - start;
        lastT = now;
        let moving = false;
        for (const s of shards) {
          s.vy += 900 * dt;
          s.ox += s.vx * dt;
          s.oy += s.vy * dt;
          s.rot += s.vr * dt;
          const floor = h * 0.86 - (s.y + s.h);
          if (s.oy > floor) {
            s.oy = floor;
            s.vy *= -0.28;
            s.vx *= 0.6;
            s.vr *= 0.5;
          }
          if (Math.abs(s.vy) > 12 || Math.abs(s.vx) > 12) moving = true;
        }
        drawFrame("raw");
        if ((!moving && elapsed > 400) || elapsed > 2600) {
          clearInterval(timer);
          timer = 0;
          settled = true;
          paint();
          onSettled();
        }
      }, 1000 / 60);
    },
    setSplit(v) {
      split = Math.max(0, Math.min(1, v));
      if (settled) paint();
    },
    reset() {
      clearInterval(timer);
      timer = 0;
      struck = false;
      settled = false;
      build();
      drawFrame("raw");
    },
    dispose() {
      clearInterval(timer);
      ro.disconnect();
    }
  };
}

/* ── 08 Rigging — a two-bone IK chain, solved by law of cosines ──────────── */

export const RIG = { L1: 110, L2: 96, ROOT: { x: 200, y: 256 } } as const;

export interface IkSolution {
  elbow: { x: number; y: number };
  hand: { x: number; y: number };
}

/**
 * Position the hand and the elbow solves itself — that is the whole distinction
 * between IK and FK, felt rather than read. Target distance is clamped to reach so
 * the chain never tears apart when dragged beyond its span.
 */
export function solveIk(target: { x: number; y: number }): IkSolution {
  const { L1, L2, ROOT } = RIG;
  const dx = target.x - ROOT.x;
  const dy = target.y - ROOT.y;
  let dist = Math.hypot(dx, dy);
  const max = L1 + L2 - 0.01;
  const min = Math.abs(L1 - L2) + 0.01;
  dist = Math.max(min, Math.min(max, dist));
  const ang = Math.atan2(dy, dx);

  const hand = { x: ROOT.x + Math.cos(ang) * dist, y: ROOT.y + Math.sin(ang) * dist };
  // law of cosines for the shoulder's interior angle
  const a = Math.acos(
    Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)))
  );
  const elbowAng = ang - a;
  const elbow = { x: ROOT.x + Math.cos(elbowAng) * L1, y: ROOT.y + Math.sin(elbowAng) * L1 };
  return { elbow, hand };
}
