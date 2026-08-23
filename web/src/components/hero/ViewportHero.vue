<script setup lang="ts">
/**
 * The landing hero: a draggable viewport window you can orbit inside.
 *
 * It is styled as a desktop window with traffic lights because that is what it
 * is — a floating panel over the page rather than a figure in the layout. The
 * controls do what their colours promise: red closes it, amber collapses it to
 * its title bar, green toggles a larger size.
 *
 * Closing is real but never terminal — a small chip appears so it can be
 * brought back, because a hero the visitor can permanently destroy on their
 * first click is a bad hero.
 *
 * Render paths, decided at mount:
 *   · wide screen, WebGL, no Save-Data  → the live 3D object
 *   · anything else                     → the poster image
 * Reduced motion keeps the object but stops the idle drift; dragging still
 * works, because that is user-initiated.
 */
import { ref, onMounted, onBeforeUnmount, computed, nextTick, watch } from "vue";
import { prefersReducedMotion, prefersSaveData } from "@/composables/useReducedMotion";
import type { HeroHandle } from "@/demos/hero-scene";

const canvas = ref<HTMLCanvasElement | null>(null);
const mode = ref<"pending" | "live" | "poster">("pending");
const state = ref<"open" | "collapsed" | "closed">("open");
const expanded = ref(false);
const touched = ref(false);

/** Window offset from its laid-out position, in pixels. */
const pos = ref({ x: 0, y: 0 });
const dragging = ref(false);
const orbiting = ref(false);

let handle: HeroHandle | null = null;
let ro: ResizeObserver | null = null;
let dragFrom: { x: number; y: number; ox: number; oy: number } | null = null;
let orbitLast: { x: number; y: number } | null = null;

const MIN_WIDTH = 720;

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

onMounted(async () => {
  if (window.innerWidth < MIN_WIDTH || prefersSaveData() || !webglAvailable()) {
    mode.value = "poster";
    return;
  }
  try {
    const { heroScene } = await import("@/demos/hero-scene");
    if (!canvas.value) return;
    handle = await heroScene(canvas.value, { static: prefersReducedMotion() });
    await handle.ready;
    mode.value = "live";

    // The canvas was display:none while mode was "pending", so it measured 0
    // wide and the drawing buffer was sized 1x1. Now that it is visible, wait
    // for the DOM to settle and re-measure. Without this the object is either
    // invisible (reduced motion, no loop to self-correct) or briefly wrong.
    await nextTick();
    handle.refresh();

    // Keep it correct through window resizes, expand/collapse, and the window
    // being dragged into a narrower part of the layout.
    ro = new ResizeObserver(() => handle?.refresh());
    if (canvas.value) ro.observe(canvas.value);
  } catch {
    mode.value = "poster";
  }
});

// Collapsing hides the body, so on re-open the canvas needs re-measuring before
// it will draw at the right size.
watch([state, expanded], async () => {
  await nextTick();
  handle?.refresh();
});

onBeforeUnmount(() => {
  ro?.disconnect();
  ro = null;
  handle?.dispose();
  handle = null;
});

/* ── window controls ─────────────────────────────────────────────────────── */

function close(): void {
  state.value = "closed";
}
function reopen(): void {
  state.value = "open";
  pos.value = { x: 0, y: 0 };
}
function collapse(): void {
  state.value = state.value === "collapsed" ? "open" : "collapsed";
}
function toggleExpand(): void {
  if (state.value === "collapsed") state.value = "open";
  expanded.value = !expanded.value;
}

/* ── dragging the window by its title bar ────────────────────────────────── */

function dragStart(e: PointerEvent): void {
  dragging.value = true;
  dragFrom = { x: e.clientX, y: e.clientY, ox: pos.value.x, oy: pos.value.y };
  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
}
function dragMove(e: PointerEvent): void {
  if (!dragging.value || !dragFrom) return;
  // Clamped so the window cannot be dragged fully off-screen and lost.
  const limit = 420;
  pos.value = {
    x: Math.max(-limit, Math.min(limit, dragFrom.ox + e.clientX - dragFrom.x)),
    y: Math.max(-260, Math.min(320, dragFrom.oy + e.clientY - dragFrom.y))
  };
}
function dragEnd(e: PointerEvent): void {
  dragging.value = false;
  dragFrom = null;
  (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
}

/** Arrow keys nudge the window when the title bar has focus. */
function dragKey(e: KeyboardEvent): void {
  const step = e.shiftKey ? 24 : 8;
  const map: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step]
  };
  const d = map[e.key];
  if (!d) return;
  e.preventDefault();
  pos.value = { x: pos.value.x + d[0], y: pos.value.y + d[1] };
}

/* ── orbiting inside the window ──────────────────────────────────────────── */

function orbitStart(e: PointerEvent): void {
  if (mode.value !== "live") return;
  orbiting.value = true;
  touched.value = true;
  orbitLast = { x: e.clientX, y: e.clientY };
  (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
}
function orbitMove(e: PointerEvent): void {
  if (!orbiting.value || !orbitLast) return;
  handle?.rotateBy(e.clientX - orbitLast.x, e.clientY - orbitLast.y);
  orbitLast = { x: e.clientX, y: e.clientY };
}
function orbitEnd(e: PointerEvent): void {
  orbiting.value = false;
  orbitLast = null;
  (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
}
function orbitKey(e: KeyboardEvent): void {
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
const frameStyle = computed(() => ({
  transform: `translate(${pos.value.x}px, ${pos.value.y}px)`
}));
</script>

<template>
  <figure class="stage">
    <!-- Reopen chip. Closing is real, losing it permanently is not. -->
    <button v-if="state === 'closed'" type="button" class="reopen mono" @click="reopen">
      <span class="reopen__dot" aria-hidden="true"></span>
      Reopen viewport
    </button>

    <div
      v-else
      class="win"
      :class="{
        'win--collapsed': state === 'collapsed',
        'win--expanded': expanded,
        'win--dragging': dragging
      }"
      :style="frameStyle"
    >
      <!-- title bar: drag handle and window controls -->
      <div
        class="bar"
        role="toolbar"
        aria-label="Viewport window — drag to move, arrow keys to nudge"
        tabindex="0"
        @pointerdown="dragStart"
        @pointermove="dragMove"
        @pointerup="dragEnd"
        @pointercancel="dragEnd"
        @keydown="dragKey"
      >
        <div class="lights">
          <button
            type="button"
            class="light light--close"
            title="Close"
            aria-label="Close the viewport window"
            @pointerdown.stop
            @click.stop="close"
          ></button>
          <button
            type="button"
            class="light light--min"
            :title="state === 'collapsed' ? 'Expand' : 'Collapse'"
            :aria-label="state === 'collapsed' ? 'Expand the viewport window' : 'Collapse the viewport window'"
            @pointerdown.stop
            @click.stop="collapse"
          ></button>
          <button
            type="button"
            class="light light--max"
            :title="expanded ? 'Restore size' : 'Enlarge'"
            :aria-label="expanded ? 'Restore the viewport window size' : 'Enlarge the viewport window'"
            @pointerdown.stop
            @click.stop="toggleExpand"
          ></button>
        </div>

        <span class="mono bar__title">viewport — USER PERSP</span>
        <span class="mono bar__right">(1) Scene</span>
      </div>

      <!-- body -->
      <div v-show="state !== 'collapsed'" class="body">
        <canvas
          v-show="mode === 'live'"
          ref="canvas"
          class="canvas"
          role="img"
          aria-label="A 3D object you can rotate. Use the arrow keys to orbit it."
          tabindex="0"
          @pointerdown="orbitStart"
          @pointermove="orbitMove"
          @pointerup="orbitEnd"
          @pointercancel="orbitEnd"
          @keydown="orbitKey"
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
          <line x1="31" y1="31" x2="31" y2="9" stroke="#5d90dc" stroke-width="2" />
          <circle cx="31" cy="9" r="6" fill="#5d90dc" />
          <line x1="31" y1="31" x2="52" y2="41" stroke="#e0524a" stroke-width="2" />
          <circle cx="52" cy="41" r="6" fill="#e0524a" />
          <line x1="31" y1="31" x2="10" y2="41" stroke="#7fc24f" stroke-width="2" />
          <circle cx="10" cy="41" r="6" fill="#7fc24f" />
        </svg>
      </div>
    </div>

    <figcaption
      v-if="state === 'open' && mode === 'live'"
      class="annot annot--accent stage__hint"
    >
      {{ hint }}
      <svg class="arrow" viewBox="0 0 70 42" aria-hidden="true">
        <path d="M66 5C48 3 20 8 9 27" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        <path d="M5 37C6 31 8 27 9 26C12 28 16 30 20 31" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </figcaption>
  </figure>
</template>

<style scoped>
.stage {
  margin: 0;
  position: relative;
}

.win {
  position: relative;
  z-index: var(--z-hero);
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  overflow: hidden;
  background: #221f1d;
  box-shadow: var(--lift-2);
  transition: width 220ms ease-out, box-shadow 180ms ease-out;
  will-change: transform;
}
.win--dragging {
  box-shadow: 6px 12px 26px color-mix(in srgb, var(--ink) 26%, transparent);
  transition: box-shadow 120ms ease-out;
}
.win--expanded {
  /* Grows leftward over the copy — which is fine, because the visitor asked
     for it by pressing the green control. */
  width: 128%;
  margin-left: -28%;
}
.win--collapsed .body {
  display: none;
}

.bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: linear-gradient(#3b3733, #2c2926);
  border-bottom: 1px solid #14120f;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.bar:active {
  cursor: grabbing;
}
.bar:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}
.bar__title {
  flex: 1;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: color-mix(in srgb, #f4f1ea 58%, transparent);
  text-align: center;
}
.bar__right {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: color-mix(in srgb, #f4f1ea 38%, transparent);
  text-transform: none;
}

.lights {
  display: flex;
  gap: 7px;
  flex: none;
}
.light {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.28);
  padding: 0;
  cursor: pointer;
  transition: filter 120ms ease-out;
}
.light:hover {
  filter: brightness(1.25);
}
.light:focus-visible {
  outline: 2px solid #f4f1ea;
  outline-offset: 2px;
}
.light--close {
  background: #ff5f57;
}
.light--min {
  background: #febc2e;
}
.light--max {
  background: #28c840;
}

.body {
  position: relative;
  aspect-ratio: 8 / 5;
  background: radial-gradient(120% 110% at 50% 12%, #48423c 0%, #2b2724 62%, #1f1c1a 100%);
}
.canvas,
.poster {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}
.canvas:active {
  cursor: grabbing;
}
.poster {
  object-fit: cover;
  cursor: default;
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

.reopen {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 11px;
  letter-spacing: 0.14em;
  padding: 12px 18px;
  background: var(--paper-light);
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  box-shadow: var(--lift-1);
}
.reopen:hover {
  background: var(--color-accent-100);
}
.reopen__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #28c840;
  border: 1px solid rgba(0, 0, 0, 0.25);
}

.stage__hint {
  position: absolute;
  right: -14px;
  bottom: -46px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  white-space: nowrap;
  pointer-events: none;
}
.arrow {
  width: 62px;
  height: 38px;
  transform: rotate(172deg) translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .win {
    transition: none;
  }
}
@media (max-width: 1080px) {
  .win--expanded {
    width: 100%;
    margin-left: 0;
  }
}
@media (max-width: 940px) {
  .stage__hint {
    display: none;
  }
}
</style>
