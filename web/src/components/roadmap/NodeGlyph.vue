<script setup lang="ts">
/**
 * Each domain's 38px glyph is its own tiny CSS animation, and each one is about
 * that domain: a spinning axis gizmo for Orientation, a flickering bulb for
 * Lighting, settling grain for Rendering, swinging bones for Rigging, and so on.
 * All decorative — every one is inert under prefers-reduced-motion.
 */
defineProps<{ demo?: string; inverted?: boolean }>();
</script>

<template>
  <div class="glyph" :class="{ 'glyph--inv': inverted }" aria-hidden="true">
    <!-- 01 Orientation — rotating axis gizmo -->
    <svg v-if="demo === 'orient'" viewBox="0 0 38 38" class="g-spin">
      <circle cx="19" cy="19" r="15" fill="none" stroke="currentColor" stroke-width="2" />
      <path d="M19 19V6M19 19l11 6M19 19L8 25" stroke="currentColor" stroke-width="2" />
      <circle cx="19" cy="6" r="3" fill="var(--color-accent)" />
    </svg>

    <!-- 02 Modeling — edge lines drawing in and out -->
    <svg v-else-if="demo === 'modeling'" viewBox="0 0 38 38">
      <rect x="5" y="5" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" />
      <path class="g-drawx" d="M5 19H33" stroke="currentColor" stroke-width="2" />
      <path class="g-drawy" d="M19 5V33" stroke="currentColor" stroke-width="2" />
    </svg>

    <!-- 03 Sculpting — a blob with a brush ring -->
    <svg v-else-if="demo === 'sculpt'" viewBox="0 0 38 38">
      <path
        d="M19 5c8 0 14 5 14 12s-5 16-14 16S5 24 5 17 11 5 19 5z"
        fill="var(--color-neutral-300)"
        stroke="currentColor"
        stroke-width="2"
      />
      <circle class="g-pulse" cx="25" cy="14" r="6" fill="none" stroke="var(--color-accent)" stroke-width="2" />
    </svg>

    <!-- 04 Materials — a roughness gradient chip -->
    <svg v-else-if="demo === 'materials'" viewBox="0 0 38 38">
      <defs>
        <linearGradient id="matg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="var(--color-neutral-100)" />
          <stop offset="100%" stop-color="var(--color-neutral-600)" />
        </linearGradient>
      </defs>
      <circle cx="19" cy="19" r="14" fill="url(#matg)" stroke="currentColor" stroke-width="2" />
    </svg>

    <!-- 05 Lighting — a flickering bulb -->
    <svg v-else-if="demo === 'lights'" viewBox="0 0 38 38">
      <path d="M19 30v4M12 34h14" stroke="currentColor" stroke-width="2" />
      <circle class="g-flicker" cx="19" cy="17" r="11" fill="var(--color-accent-400)" stroke="currentColor" stroke-width="2" />
    </svg>

    <!-- 06 Rendering — grain settling out of the frame -->
    <svg v-else-if="demo === 'render'" viewBox="0 0 38 38">
      <rect x="5" y="5" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" />
      <g class="g-grain" fill="currentColor">
        <rect x="9" y="10" width="2" height="2" /><rect x="17" y="8" width="2" height="2" />
        <rect x="25" y="13" width="2" height="2" /><rect x="12" y="20" width="2" height="2" />
        <rect x="22" y="24" width="2" height="2" /><rect x="28" y="19" width="2" height="2" />
        <rect x="15" y="27" width="2" height="2" />
      </g>
      <circle cx="19" cy="19" r="7" fill="var(--color-neutral-400)" />
    </svg>

    <!-- 07 Camera — a film gate -->
    <svg v-else-if="demo === 'camera'" viewBox="0 0 38 38">
      <rect x="4" y="10" width="22" height="18" fill="none" stroke="currentColor" stroke-width="2" />
      <path d="M26 17l8-5v14l-8-5z" fill="var(--color-accent)" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
    </svg>

    <!-- 08 Rigging — two swinging bone segments -->
    <svg v-else-if="demo === 'rig'" viewBox="0 0 38 38">
      <g class="g-swing1" style="transform-origin: 19px 7px">
        <path d="M19 7v13" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        <g class="g-swing2" style="transform-origin: 19px 20px">
          <path d="M19 20v12" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          <circle cx="19" cy="32" r="3" fill="var(--color-accent)" />
        </g>
      </g>
      <circle cx="19" cy="7" r="3" fill="currentColor" />
    </svg>

    <!-- 09 Animation — a bouncing, squashing ball -->
    <svg v-else-if="demo === 'fps'" viewBox="0 0 38 38">
      <path d="M4 32h30" stroke="currentColor" stroke-width="2" />
      <circle class="g-bounce" cx="8" cy="26" r="5" fill="var(--color-accent)" />
    </svg>

    <!-- 10 Effects — a 4-cell node grid -->
    <svg v-else-if="demo === 'shatter'" viewBox="0 0 38 38">
      <rect x="5" y="5" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" />
      <rect x="21" y="5" width="12" height="12" fill="var(--color-accent)" />
      <rect x="5" y="21" width="12" height="12" fill="var(--color-neutral-400)" />
      <rect x="21" y="21" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" />
    </svg>

    <!-- capstone / fallback -->
    <svg v-else viewBox="0 0 38 38">
      <rect x="6" y="6" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" />
      <path d="M6 6l26 26M32 6L6 32" stroke="currentColor" stroke-width="2" />
    </svg>
  </div>
</template>

<style scoped>
.glyph {
  width: 38px;
  height: 38px;
  flex: none;
  color: var(--color-text);
}
.glyph--inv {
  color: var(--color-neutral-100);
}
.glyph svg {
  width: 100%;
  height: 100%;
  display: block;
}

.g-spin {
  animation: gizmoSpin 9s linear infinite;
}
.g-drawx {
  animation: drawX 2.4s ease-out infinite alternate;
  transform-origin: center;
}
.g-drawy {
  animation: drawY 2.4s ease-out infinite alternate;
  transform-origin: center;
}
.g-pulse {
  animation: pulseDot 2.8s ease-in-out infinite;
  transform-origin: 25px 14px;
}
.g-flicker {
  animation: bulbFlicker 4.2s steps(1, end) infinite;
}
.g-grain {
  animation: grainSettle 3.4s ease-out infinite alternate;
}
.g-bounce {
  animation: ballBounce 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite alternate;
}
.g-swing1 {
  animation: swing 2.8s ease-in-out infinite;
}
.g-swing2 {
  animation: swing 2.8s ease-in-out 0.4s infinite;
}
</style>
