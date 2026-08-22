<script setup lang="ts">
import { ref, shallowRef, onMounted, onBeforeUnmount, watch, computed } from "vue";
import type { DemoKind } from "@/content/types";
import { prefersReducedMotion, prefersSaveData } from "@/composables/useReducedMotion";
import {
  sculptPad,
  renderPad,
  fpsBall,
  shatterPad,
  solveIk,
  RIG,
  SAMPLE_STOPS,
  type Disposable
} from "@/demos/canvas-demos";

const props = defineProps<{ kind: DemoKind; label?: string }>();

const reduced = prefersReducedMotion();
const saveData = prefersSaveData();
/** SPEC §5: skip 3D under reduced-motion-plus-Save-Data; show the static frame. */
const skip3d = ref(saveData);

const canvas = ref<HTMLCanvasElement | null>(null);
const ctl = shallowRef<Disposable | null>(null);
let pendingStrike = false;

/* ── per-demo state ─────────────────────────────────────────────────────── */
const orientView = ref<"front" | "right" | "top" | "user">("user");
const cursorTip = ref(false);
const tipSeen = ref(false);

const modLevel = ref(0);
const modCage = ref(true);

const brush = ref(46);
const sculptMode = ref<"pull" | "indent">("pull");
const retopo = ref(false);
const sculptVerts = ref(200);

const matBumps = ref(0);
const matWear = ref(35);

const sampleIdx = ref(0);
const denoise = ref(false);
const engine = ref<"cycles" | "eevee">("cycles");
const estTime = ref(3.6);
const samples = computed(() => SAMPLE_STOPS[sampleIdx.value]);

const camOrbit = ref(0);
const camFocal = ref(50);
const camState = computed(() =>
  camOrbit.value < 8
    ? "Off-axis — unreadable"
    : camOrbit.value > 92
      ? "On axis — the shot"
      : "Moving…"
);

const rigTarget = ref({ x: 300, y: 120 });
const rigRec = ref(false);
const rigPlay = ref(false);
const rigTrack = ref<{ x: number; y: number }[]>([]);
const rigDragging = ref(false);
const rigSvg = ref<SVGSVGElement | null>(null);
let playRaf = 0;
let playIdx = 0;
const ik = computed(() => solveIk(rigTarget.value));
const rigStatus = computed(() => {
  if (rigPlay.value) return `Playing back ${rigTrack.value.length} frames`;
  if (rigRec.value) return `Recording — ${rigTrack.value.length} frames captured`;
  if (rigTrack.value.length) return `${rigTrack.value.length} frames ready. Press play.`;
  return "Drag the accent square. The elbow solves itself.";
});

const fps = ref(24);
const eased = ref(true);
const fpsRunning = ref(!reduced);

const struck = ref(false);
const shatterSettled = ref(false);
const split = ref(50);

/* ── mounting ───────────────────────────────────────────────────────────── */

async function mountDemo(): Promise<void> {
  const el = canvas.value;
  if (!el) return;

  switch (props.kind) {
    case "sculpt": {
      const c = sculptPad(el, { onStats: (s) => (sculptVerts.value = s.verts) });
      c.setBrush(brush.value);
      c.setMode(sculptMode.value);
      ctl.value = c;
      break;
    }
    case "render": {
      const c = renderPad(el, { onTime: (t) => (estTime.value = t) });
      c.setSamples(samples.value);
      c.setDenoise(denoise.value);
      c.setEngine(engine.value);
      ctl.value = c;
      break;
    }
    case "fps": {
      const c = fpsBall(el, { paused: !fpsRunning.value });
      c.setFps(fps.value);
      c.setEased(eased.value);
      ctl.value = c;
      break;
    }
    case "shatter": {
      const c = shatterPad(el, { onSettled: () => (shatterSettled.value = true) });
      ctl.value = c;
      // a strike requested before the module finished loading must not be lost
      if (pendingStrike) {
        pendingStrike = false;
        c.strike();
      }
      break;
    }
    case "orient":
    case "modeling":
    case "materials": {
      if (skip3d.value) return;
      // three.js only ever arrives through this dynamic import
      const m = await import("@/demos/three-scenes");
      if (!canvas.value) return;
      if (props.kind === "orient") {
        ctl.value = m.orientationScene(el, {
          static: reduced,
          onCursor: () => {
            if (!tipSeen.value) {
              cursorTip.value = true;
              tipSeen.value = true;
            }
          }
        });
      } else if (props.kind === "modeling") {
        const c = m.modelingScene(el, { static: reduced });
        c.setLevel(modLevel.value);
        c.setCage(modCage.value);
        ctl.value = c;
      } else {
        const c = m.materialsScene(el, { static: reduced });
        c.setBumps(matBumps.value / 100);
        c.setWear(matWear.value / 100);
        ctl.value = c;
      }
      break;
    }
    default:
      break;
  }
}

onMounted(mountDemo);
onBeforeUnmount(() => {
  cancelAnimationFrame(playRaf);
  ctl.value?.dispose();
  ctl.value = null;
});

/* Controls drive the demo through imperative setters, so a control change never
   re-mounts the canvas. */
type Ctl = Record<string, (...a: never[]) => void>;
const call = (name: string, ...args: unknown[]): void => {
  const c = ctl.value as unknown as Ctl | null;
  const fn = c?.[name] as ((...a: unknown[]) => void) | undefined;
  fn?.call(c, ...args);
};

watch(orientView, (v) => call("setView", v));
watch(modLevel, (v) => call("setLevel", v));
watch(modCage, (v) => call("setCage", v));
watch(brush, (v) => call("setBrush", v));
watch(sculptMode, (v) => call("setMode", v));
watch(retopo, (v) => call("setRetopo", v));
watch(matBumps, (v) => call("setBumps", v / 100));
watch(matWear, (v) => call("setWear", v / 100));
watch(samples, (v) => call("setSamples", v));
watch(denoise, (v) => call("setDenoise", v));
watch(engine, (v) => call("setEngine", v));
watch(fps, (v) => call("setFps", v));
watch(eased, (v) => call("setEased", v));
watch(fpsRunning, (v) => call("setRunning", v));
watch(split, (v) => call("setSplit", v / 100));

function swing(): void {
  struck.value = true;
  shatterSettled.value = false;
  if (ctl.value) call("strike");
  else pendingStrike = true;
}
function resetShatter(): void {
  struck.value = false;
  shatterSettled.value = false;
  split.value = 50;
  call("reset");
}
function sculptReset(): void {
  retopo.value = false;
  call("reset");
}

/* ── rigging: pointer handling in SVG user units ─────────────────────────── */

function rigPoint(e: PointerEvent): { x: number; y: number } {
  const svg = rigSvg.value;
  if (!svg) return rigTarget.value;
  const r = svg.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * 400,
    y: ((e.clientY - r.top) / r.height) * 300
  };
}
function rigDown(e: PointerEvent): void {
  if (rigPlay.value) return;
  rigDragging.value = true;
  (e.target as Element).setPointerCapture?.(e.pointerId);
  rigTarget.value = rigPoint(e);
}
function rigMove(e: PointerEvent): void {
  if (!rigDragging.value) return;
  rigTarget.value = rigPoint(e);
  // capped at 300 frames so a long drag cannot grow the track without bound
  if (rigRec.value && rigTrack.value.length < 300) rigTrack.value.push(rigTarget.value);
}
function rigUp(): void {
  rigDragging.value = false;
}
function togglePlay(): void {
  if (rigPlay.value) {
    rigPlay.value = false;
    cancelAnimationFrame(playRaf);
    return;
  }
  if (!rigTrack.value.length) return;
  rigPlay.value = true;
  playIdx = 0;
  const tick = (): void => {
    if (!rigPlay.value) return;
    rigTarget.value = rigTrack.value[playIdx % rigTrack.value.length];
    playIdx++;
    playRaf = requestAnimationFrame(tick);
  };
  tick();
}
function toggleRec(): void {
  if (rigRec.value) {
    rigRec.value = false;
    return;
  }
  rigTrack.value = [];
  rigRec.value = true;
  rigPlay.value = false;
  cancelAnimationFrame(playRaf);
}
function clearTrack(): void {
  rigTrack.value = [];
  rigRec.value = false;
  rigPlay.value = false;
  cancelAnimationFrame(playRaf);
}

/* Every demo carries a one-line caption stating its takeaway, so the lesson
   survives without the interaction (SPEC §15). */
const CAPTION: Record<DemoKind, string> = {
  orient:
    "Orbit is a gesture, not a menu. The 3D cursor is where new objects appear — nothing more mysterious than that.",
  modeling:
    "Every subdivision level costs geometry. A control loop fixes a shape; more subdivisions only smooth it.",
  sculpt:
    "A dense sculpt cannot be rigged or unwrapped. Retopology keeps the shape and replaces the structure.",
  materials:
    "Height is displacement, not colour — and one flat roughness value is why materials read as plastic.",
  lights: "Light reveals form. That is the whole lesson, and the effect is the lesson.",
  render:
    "Noise halves for roughly four times the samples, and denoising below that line trades grain for wax.",
  camera:
    "The subject never moves. Focal length and camera position decide whether a shot is readable.",
  rig: "In IK you place the hand and the elbow solves itself. In FK you would have rotated every joint yourself.",
  fps: "Same keyframes, different interpolation: linear spacing reads robotic at every frame rate.",
  shatter:
    "Same simulation data on both sides of the handle. The right side just went through compositing."
};
</script>

<template>
  <section class="strip" :aria-label="`Concept demo: ${label || kind}`">
    <div class="strip__head mono">
      <span class="strip__dot" aria-hidden="true"></span>
      Concept demo<span v-if="label"> · {{ label }}</span>
    </div>

    <div class="strip__grid">
      <!-- ── stage ── -->
      <div class="stage">
        <!-- CSS-only demo: the camera moves, not the subject -->
        <div v-if="kind === 'camera'" class="cam" :style="{ perspective: `${camFocal === 24 ? 420 : camFocal === 50 ? 900 : 2200}px` }">
          <div
            class="cam__card"
            :style="{
              transform: `rotateY(${-70 + (camOrbit / 100) * 70}deg) rotateX(${26 - (camOrbit / 100) * 26}deg)`
            }"
          >
            <div class="mono cam__meta">02.4 · 15h</div>
            <div class="cam__title">Topology</div>
            <p class="cam__body">
              The domain's real skill — and rigging's hard prerequisite.
            </p>
          </div>
        </div>

        <!-- SVG demo: a two-bone IK chain -->
        <svg
          v-else-if="kind === 'rig'"
          ref="rigSvg"
          class="rig"
          viewBox="0 0 400 300"
          role="application"
          aria-label="Two-bone inverse kinematics chain. Drag the control to pose the arm."
          @pointermove="rigMove"
          @pointerup="rigUp"
          @pointerleave="rigUp"
        >
          <rect x="160" y="256" width="80" height="12" fill="var(--color-neutral-400)" />
          <line
            :x1="RIG.ROOT.x"
            :y1="RIG.ROOT.y"
            :x2="ik.elbow.x"
            :y2="ik.elbow.y"
            stroke="var(--color-text)"
            stroke-width="10"
            stroke-linecap="round"
          />
          <line
            :x1="ik.elbow.x"
            :y1="ik.elbow.y"
            :x2="ik.hand.x"
            :y2="ik.hand.y"
            stroke="var(--color-text)"
            stroke-width="10"
            stroke-linecap="round"
          />
          <circle :cx="RIG.ROOT.x" :cy="RIG.ROOT.y" r="7" fill="var(--color-neutral-700)" />
          <circle :cx="ik.elbow.x" :cy="ik.elbow.y" r="6" fill="var(--color-neutral-600)" />
          <rect
            :x="ik.hand.x - 9"
            :y="ik.hand.y - 9"
            width="18"
            height="18"
            fill="var(--color-accent)"
            style="cursor: grab"
            tabindex="0"
            role="button"
            aria-label="IK control handle"
            @pointerdown="rigDown"
          />
        </svg>

        <!-- everything else is a canvas -->
        <canvas
          v-else-if="!skip3d"
          ref="canvas"
          class="canvas"
          :class="{ 'canvas--grab': kind === 'sculpt' || kind === 'orient' }"
        ></canvas>

        <!-- static fallback for Save-Data / WebGL failure -->
        <div v-else class="fallback plate-wire">
          <p class="mono fallback__txt">
            3D skipped — data saver is on. The takeaway below still holds.
          </p>
        </div>

        <!-- one-time 3D cursor tooltip -->
        <div v-if="cursorTip" class="tip">
          <p class="tip__txt">
            That is Blender's 3D cursor. New objects appear <em>here</em> — not at the
            world origin.
          </p>
          <button type="button" class="tip__btn mono" @click="cursorTip = false">Got it</button>
        </div>
      </div>

      <!-- ── controls ── -->
      <div class="ctrls">
        <!-- 01 Orientation -->
        <template v-if="kind === 'orient'">
          <div class="mono ctrls__label">Snap view</div>
          <div class="seg">
            <button
              v-for="v in (['front', 'right', 'top', 'user'] as const)"
              :key="v"
              type="button"
              class="seg__opt mono"
              :class="{ 'seg__opt--on': orientView === v }"
              :aria-pressed="orientView === v"
              @click="orientView = v"
            >
              {{ v }}
            </button>
          </div>
          <p class="mono ctrls__note">Numpad 1 / 3 / 7 do this in Blender</p>
          <p class="ctrls__copy">
            Drag to orbit. Click the surface once, without dragging, to place the 3D
            cursor — the single most-flagged beginner confusion, turned into something
            felt rather than explained.
          </p>
        </template>

        <!-- 02 Modeling -->
        <template v-else-if="kind === 'modeling'">
          <label class="mono ctrls__label" for="lvl">Subdivision level · {{ modLevel }}</label>
          <input id="lvl" v-model.number="modLevel" type="range" min="0" max="3" step="1" class="range" />
          <button
            type="button"
            class="toggle mono"
            :class="{ 'toggle--on': modCage }"
            :aria-pressed="modCage"
            @click="modCage = !modCage"
          >
            Cage {{ modCage ? "on" : "off" }}
          </button>
          <p class="ctrls__copy">
            The cage stays cubic while the surface it controls does not. Every level
            costs geometry — and a control loop, not another level, is what actually
            fixes a shape.
          </p>
        </template>

        <!-- 03 Sculpting -->
        <template v-else-if="kind === 'sculpt'">
          <label class="mono ctrls__label" for="brush">Brush size · {{ brush }}px</label>
          <input id="brush" v-model.number="brush" type="range" min="14" max="120" class="range" :disabled="retopo" />
          <div class="seg">
            <button
              v-for="m in (['pull', 'indent'] as const)"
              :key="m"
              type="button"
              class="seg__opt mono"
              :class="{ 'seg__opt--on': sculptMode === m }"
              :aria-pressed="sculptMode === m"
              :disabled="retopo"
              @click="sculptMode = m"
            >
              {{ m === "pull" ? "Pull out" : "Indent in" }}
            </button>
          </div>
          <div class="row">
            <button
              type="button"
              class="toggle mono"
              :class="{ 'toggle--on': retopo }"
              :aria-pressed="retopo"
              @click="retopo = !retopo"
            >
              Retopologise
            </button>
            <button type="button" class="toggle mono" @click="sculptReset">Reset</button>
          </div>
          <p class="mono ctrls__stat">
            {{ sculptVerts }} verts ·
            {{ retopo ? "clean quad cage, edge flow intact" : "dense sculpt mesh" }}
          </p>
          <p class="ctrls__copy">
            The cursor is the brush. Drag on the blob to push or pull it, then
            retopologise — the shape survives, the structure is replaced.
          </p>
        </template>

        <!-- 04 Materials -->
        <template v-else-if="kind === 'materials'">
          <label class="mono ctrls__label" for="bump">Bump / displacement · {{ matBumps }}%</label>
          <input id="bump" v-model.number="matBumps" type="range" min="0" max="100" class="range" />
          <label class="mono ctrls__label" for="wear">Weathering / roughness · {{ matWear }}%</label>
          <input id="wear" v-model.number="matWear" type="range" min="0" max="100" class="range" />
          <p class="ctrls__copy">
            The first slider moves geometry along its normals — height is displacement,
            not colour. The second takes a fresh surface to a weathered one, which is
            why a single flat roughness value never reads as real.
          </p>
        </template>

        <!-- 06 Rendering -->
        <template v-else-if="kind === 'render'">
          <label class="mono ctrls__label" for="smp">Samples · {{ samples }}</label>
          <input id="smp" v-model.number="sampleIdx" type="range" min="0" :max="SAMPLE_STOPS.length - 1" step="1" class="range" />
          <div class="readout mono">
            Est. render time
            <strong>{{ estTime.toFixed(1) }}{{ engine === "eevee" ? "s" : "min" }}</strong>
          </div>
          <div class="row">
            <button
              type="button"
              class="toggle mono"
              :class="{ 'toggle--on': denoise }"
              :aria-pressed="denoise"
              @click="denoise = !denoise"
            >
              Denoise
            </button>
          </div>
          <div class="seg">
            <button
              v-for="e in (['cycles', 'eevee'] as const)"
              :key="e"
              type="button"
              class="seg__opt mono"
              :class="{ 'seg__opt--on': engine === e }"
              :aria-pressed="engine === e"
              @click="engine = e"
            >
              {{ e }}
            </button>
          </div>
          <p class="ctrls__copy">
            Cycles resolves across the slider's range and is labelled physically
            accurate; Eevee is instant and approximate regardless of it. The cost is on
            screen, not just the payoff.
          </p>
        </template>

        <!-- 07 Camera -->
        <template v-else-if="kind === 'camera'">
          <label class="mono ctrls__label" for="orb">Camera move</label>
          <input id="orb" v-model.number="camOrbit" type="range" min="0" max="100" class="range" />
          <p class="mono ctrls__stat">{{ camState }}</p>
          <div class="mono ctrls__label">Focal length</div>
          <div class="seg">
            <button
              v-for="f in [24, 50, 85]"
              :key="f"
              type="button"
              class="seg__opt mono"
              :class="{ 'seg__opt--on': camFocal === f }"
              :aria-pressed="camFocal === f"
              @click="camFocal = f"
            >
              {{ f }}mm
            </button>
          </div>
          <p class="ctrls__copy">
            The card never moves — the camera does. 24mm exaggerates and distorts the
            edges; 85mm flattens them. That difference is the whole of 07.1.
          </p>
        </template>

        <!-- 08 Rigging -->
        <template v-else-if="kind === 'rig'">
          <div class="row">
            <button
              type="button"
              class="toggle mono"
              :class="{ 'toggle--on': rigRec }"
              :aria-pressed="rigRec"
              @click="toggleRec"
            >
              {{ rigRec ? "Stop" : "Record" }}
            </button>
            <button
              type="button"
              class="toggle mono"
              :class="{ 'toggle--on': rigPlay }"
              :disabled="!rigTrack.length"
              :aria-pressed="rigPlay"
              @click="togglePlay"
            >
              {{ rigPlay ? "Pause" : "Play" }}
            </button>
            <button type="button" class="toggle mono" :disabled="!rigTrack.length" @click="clearTrack">
              Clear
            </button>
          </div>
          <p class="mono ctrls__stat">{{ rigStatus }}</p>
          <p class="ctrls__copy">
            This is inverse kinematics: you set where the hand goes and the elbow is
            calculated for you. Forward kinematics would mean rotating the shoulder,
            then the elbow, and accepting wherever the hand ended up.
          </p>
        </template>

        <!-- 09 Animation -->
        <template v-else-if="kind === 'fps'">
          <div class="mono ctrls__label">Frame rate</div>
          <div class="seg">
            <button
              v-for="f in [12, 24, 60]"
              :key="f"
              type="button"
              class="seg__opt mono"
              :class="{ 'seg__opt--on': fps === f }"
              :aria-pressed="fps === f"
              @click="fps = f"
            >
              {{ f }} fps
            </button>
          </div>
          <div class="seg">
            <button
              v-for="e in [true, false]"
              :key="String(e)"
              type="button"
              class="seg__opt mono"
              :class="{ 'seg__opt--on': eased === e }"
              :aria-pressed="eased === e"
              @click="eased = e"
            >
              {{ e ? "Eased" : "Linear" }}
            </button>
          </div>
          <div class="row">
            <button
              type="button"
              class="toggle mono"
              :class="{ 'toggle--on': fpsRunning }"
              :aria-pressed="fpsRunning"
              @click="fpsRunning = !fpsRunning"
            >
              {{ fpsRunning ? "Pause" : "Play" }}
            </button>
            <button type="button" class="toggle mono" @click="call('step')">Step frame</button>
          </div>
          <p class="ctrls__copy">
            The ball advances on a fixed timestep, so the stepping is genuinely visible
            at 12. Toggling eased against linear changes only how the height is
            interpolated — nothing about the keyframes.
          </p>
        </template>

        <!-- 10 Effects -->
        <template v-else-if="kind === 'shatter'">
          <button type="button" class="primary mono" @click="swing">
            <span aria-hidden="true">⚒</span> Swing the hammer
          </button>
          <template v-if="shatterSettled">
            <label class="mono ctrls__label" for="wipe">Raw versus composited</label>
            <input
              id="wipe"
              v-model.number="split"
              type="range"
              min="0"
              max="100"
              class="range"
              aria-label="Raw versus composited"
            />
          </template>
          <p v-else-if="struck" class="mono ctrls__stat">Simulating…</p>
          <button v-if="struck" type="button" class="toggle mono" @click="resetShatter">Reset</button>
          <p class="ctrls__copy">
            The shatter is pre-baked from a fixed seed, so every swing lands
            identically — which is exactly what makes a simulation art-directable.
            Nothing about the geometry differs across the handle.
          </p>
        </template>

        <p class="caption">{{ CAPTION[kind] }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.strip {
  background: var(--color-neutral-100);
  border-bottom: var(--rule) solid var(--color-text);
}
.strip__head {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-700);
  padding: 18px 40px;
  border-bottom: var(--rule) solid var(--color-neutral-300);
}
.strip__dot {
  width: 10px;
  height: 10px;
  background: var(--color-accent);
  flex: none;
}
.strip__grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 32px;
  padding: 28px 40px 32px;
}

.stage {
  position: relative;
  border: var(--rule) solid var(--color-text);
  background: var(--color-bg);
  height: 320px;
  overflow: hidden;
}
.canvas {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
}
.canvas--grab {
  cursor: grab;
}
.canvas--grab:active {
  cursor: grabbing;
}
.rig {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
}
.fallback {
  height: 100%;
  display: grid;
  place-items: center;
  padding: 24px;
}
.fallback__txt {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--color-neutral-700);
  max-width: 34ch;
  text-align: center;
}

.cam {
  height: 100%;
  display: grid;
  place-items: center;
  padding: 24px;
}
.cam__card {
  width: min(300px, 100%);
  border: var(--rule) solid var(--color-text);
  background: var(--color-bg);
  padding: 20px;
  transition: transform 120ms linear;
}
.cam__meta {
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-accent-700);
  margin-bottom: 8px;
}
.cam__title {
  font-family: var(--font-heading);
  font-weight: 700;
  font-size: 22px;
  letter-spacing: -0.02em;
  margin-bottom: 8px;
}
.cam__body {
  font-size: 13px;
  color: var(--color-neutral-800);
}

.tip {
  position: absolute;
  left: 16px;
  bottom: 16px;
  right: 16px;
  background: var(--color-text);
  color: var(--color-neutral-100);
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 16px;
  animation: fadeIn 200ms ease-out;
}
.tip__txt {
  font-size: 13px;
  line-height: 1.4;
  flex: 1;
}
.tip__btn {
  font-size: 10px;
  letter-spacing: 0.16em;
  border: var(--rule) solid var(--color-neutral-100);
  padding: 6px 10px;
  color: var(--color-neutral-100);
  flex: none;
}
.tip__btn:hover {
  background: var(--color-neutral-100);
  color: var(--color-text);
}

.ctrls {
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: flex-start;
}
.ctrls__label {
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-700);
}
.ctrls__note {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--color-neutral-600);
}
.ctrls__stat {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-accent-700);
}
.ctrls__copy {
  font-size: 14px;
  line-height: 1.5;
  color: var(--color-neutral-900);
  max-width: 46ch;
}
.range {
  width: 100%;
  max-width: 280px;
}

.seg {
  display: inline-flex;
  border: var(--rule) solid var(--color-text);
  flex-wrap: wrap;
}
.seg__opt {
  font-size: 10px;
  letter-spacing: 0.14em;
  padding: 8px 12px;
  background: transparent;
  color: var(--color-text);
}
.seg__opt + .seg__opt {
  border-left: var(--rule) solid var(--color-text);
}
.seg__opt:hover:not(:disabled) {
  background: var(--color-accent-100);
}
.seg__opt--on {
  background: var(--color-accent);
  color: var(--color-bg);
}
.seg__opt--on:hover {
  background: var(--color-accent-600);
}
.seg__opt:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.toggle {
  font-size: 10px;
  letter-spacing: 0.14em;
  padding: 8px 12px;
  border: var(--rule) solid var(--color-text);
  background: transparent;
}
.toggle:hover:not(:disabled) {
  background: var(--color-accent-100);
}
.toggle--on {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: var(--color-bg);
}
.toggle:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.primary {
  font-size: 11px;
  letter-spacing: 0.14em;
  padding: 12px 18px;
  background: var(--color-accent);
  color: var(--color-bg);
  border: var(--rule) solid var(--color-accent);
}
.primary:hover {
  background: var(--color-accent-600);
}
.readout {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--color-neutral-700);
}
.readout strong {
  color: var(--color-text);
  margin-left: 6px;
}

.caption {
  margin-top: auto;
  padding-top: 8px;
  border-top: var(--rule) solid var(--color-neutral-300);
  font-size: 13px;
  line-height: 1.45;
  color: var(--color-neutral-800);
  max-width: 48ch;
}

@media (max-width: 940px) {
  .strip__head {
    padding: 16px 20px;
  }
  .strip__grid {
    grid-template-columns: 1fr;
    padding: 20px;
  }
}
</style>
