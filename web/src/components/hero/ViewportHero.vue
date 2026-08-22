<script setup lang="ts">
/**
 * The landing hero. A viewport frame you can drag to orbit — which is the site's
 * thesis in one gesture, because orbiting is genuinely lesson one (01.2).
 *
 * Three render paths, decided at mount:
 *   · wide screen, motion allowed, WebGL available → the live 3D object
 *   · narrow screen, reduced motion, Save-Data, or no WebGL → the poster image
 *   · 3D requested but the chunk fails to load → falls back to the poster
 *
 * The poster is a real fallback rather than a placeholder: a phone gets a
 * finished image instead of a 120 KB download and a laggy canvas.
 */
import { ref, onMounted, onBeforeUnmount, computed } from "vue";
import { prefersReducedMotion, prefersSaveData } from "@/composables/useReducedMotion";
import type { HeroHandle } from "@/demos/hero-scene";

const canvas = ref<HTMLCanvasElement | null>(null);
const mode = ref<"pending" | "live" | "poster">("pending");
const dragging = ref(false);
const touched = ref(false);

let handle: HeroHandle | null = null;
let ro: ResizeObserver | null = null;
let last: { x: number; y: number } | null = null;

/** Below this the canvas is too small for the object to read, and the download
 *  is a poor trade on a phone connection. */
const MIN_WIDTH = 720;

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

function shouldGoLive(): boolean {
  if (typeof window === "undefined") return false;
  if (window.innerWidth < MIN_WIDTH) return false;
  if (prefersSaveData()) return false;
  if (!webglAvailable()) return false;
  return true;
}

onMounted(async () => {
  if (!shouldGoLive()) {
    mode.value = "poster";
    return;
  }
  try {
    const { heroScene } = await import("@/demos/hero-scene");
    if (!canvas.value) return;
    // Reduced motion still gets the object — it just does not drift on its own.
    // Dragging remains available, because that is a user-initiated movement.
    handle = await heroScene(canvas.value, { static: prefersReducedMotion() });
    await handle.ready;
    mode.value = "live";

    ro = new ResizeObserver(() => handle?.rotateBy(0, 0));
    if (canvas.value.parentElement) ro.observe(canvas.value.parentElement);
  } catch {
    mode.value = "poster";
  }
});

onBeforeUnmount(() => {
  ro?.disconnect();
  handle?.dispose();
  handle = null;
});

function down(e: PointerEvent): void {
  if (mode.value !== "live") return;
  dragging.value = true;
  touched.value = true;
  last = { x: e.clientX, y: e.clientY };
  (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
}
function move(e: PointerEvent): void {
  if (!dragging.value || !last) return;
  handle?.rotateBy(e.clientX - last.x, e.clientY - last.y);
  last = { x: e.clientX, y: e.clientY };
}
function up(e: PointerEvent): void {
  dragging.value = false;
  last = null;
  (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
}

/** Keyboard parity — the object is interactive, so it has to be reachable. */
function key(e: KeyboardEvent): void {
  const step = 26;
  const map: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step]
  };
  const d = map[e.key];
  if (!d) return;
  e.preventDefault();
  touched.value = true;
  handle?.rotateBy(d[0], d[1]);
}

const hint = computed(() =>
  touched.value ? "that's lesson 01.2" : "drag it — that's lesson 01.2"
);
</script>

<template>
  <figure class="stage">
    <div class="frame" :class="{ 'frame--grab': mode === 'live' }">
      <!-- Viewport furniture: the axis gizmo and the header strip are what make
           this read as a 3D viewport rather than a product shot. -->
      <div class="mono frame__bar">
        <span>USER PERSP</span>
        <span class="frame__bar-right">(1) Scene | View Layer</span>
      </div>

      <canvas
        v-show="mode === 'live'"
        ref="canvas"
        class="canvas"
        role="img"
        aria-label="A 3D object you can rotate. Use the arrow keys to orbit it."
        tabindex="0"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="up"
        @keydown="key"
      ></canvas>

      <img
        v-if="mode === 'poster'"
        class="poster"
        src="/assets/hero/viewport-poster.svg"
        alt="A clay-shaded 3D object lit in a Blender viewport."
        width="960"
        height="600"
        decoding="async"
      />

      <div v-if="mode === 'pending'" class="loading mono">loading viewport…</div>

      <svg class="gizmo" viewBox="0 0 62 62" aria-hidden="true">
        <line x1="31" y1="31" x2="31" y2="9" stroke="var(--blue)" stroke-width="2" />
        <circle cx="31" cy="9" r="6" fill="var(--blue)" />
        <line x1="31" y1="31" x2="52" y2="41" stroke="var(--alarm)" stroke-width="2" />
        <circle cx="52" cy="41" r="6" fill="var(--alarm)" />
        <line x1="31" y1="31" x2="10" y2="41" stroke="#4a9b3f" stroke-width="2" />
        <circle cx="10" cy="41" r="6" fill="#4a9b3f" />
      </svg>
    </div>

    <figcaption v-if="mode === 'live'" class="annot annot--accent stage__hint">
      {{ hint }}
      <svg class="arrow" viewBox="0 0 70 42" aria-hidden="true">
        <path
          d="M66 5C48 3 20 8 9 27"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
        <path
          d="M5 37C6 31 8 27 9 26C12 28 16 30 20 31"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </figcaption>
  </figure>
</template>

<style scoped>
.stage {
  margin: 0;
  position: relative;
}

/* The frame is pinned reference, not a UI panel: a hand-drawn border, a slight
   tilt, and the dark viewport ground behind it. */
.frame {
  position: relative;
  aspect-ratio: 8 / 5;
  width: 100%;
  overflow: hidden;
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  background: radial-gradient(120% 110% at 50% 12%, #48423c 0%, #2b2724 62%, #1f1c1a 100%);
  box-shadow: var(--lift-2);
  transform: rotate(var(--tilt-c));
}
.frame--grab .canvas {
  cursor: grab;
}
.frame--grab .canvas:active {
  cursor: grabbing;
}

.frame__bar {
  position: absolute;
  inset: 0 0 auto 0;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 12px;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: color-mix(in srgb, #f4f1ea 62%, transparent);
  background: color-mix(in srgb, #15130f 55%, transparent);
  pointer-events: none;
}
.frame__bar-right {
  text-transform: none;
}

.canvas,
.poster {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}
.poster {
  object-fit: cover;
}

.loading {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: color-mix(in srgb, #f4f1ea 48%, transparent);
}

.gizmo {
  position: absolute;
  right: 14px;
  bottom: 14px;
  width: 54px;
  height: 54px;
  opacity: 0.85;
  pointer-events: none;
}

.stage__hint {
  position: absolute;
  right: -18px;
  bottom: -44px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  white-space: nowrap;
}
.arrow {
  width: 62px;
  height: 38px;
  transform: rotate(172deg) translateY(6px);
}

@media (max-width: 940px) {
  .stage__hint {
    display: none;
  }
  .frame {
    transform: none;
  }
}
</style>
