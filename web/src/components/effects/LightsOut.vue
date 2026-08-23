<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from "vue";

/**
 * The signature effect for Domain 05. The page goes dark and a torch follows the
 * cursor; you can only read the page where you aim the light. The effect IS the
 * lesson — light reveals form.
 *
 * Escape hatches are deliberate and always visible: a physical light switch in the
 * prerequisites column, a fixed restore button, and the Escape key. Charming on
 * visit one, infuriating on visit five — so it also fires only once ever, gated by
 * localStorage, and is opt-in by the switch after that.
 */
const props = withDefaults(defineProps<{ torchRadius?: number }>(), { torchRadius: 170 });
const emit = defineEmits<{ restore: [] }>();

const torch = ref<HTMLElement | null>(null);

// Written straight to the node, never through render state, so the torch tracks at
// pointer rate rather than at Vue's update rate.
function onMove(e: PointerEvent): void {
  const el = torch.value;
  if (!el) return;
  const s = props.torchRadius / 150;
  el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) scale(${s})`;
}
function onKey(e: KeyboardEvent): void {
  if (e.key === "Escape") emit("restore");
}

onMounted(() => {
  window.addEventListener("pointermove", onMove);
  window.addEventListener("keydown", onKey);
  // start centred so a touch user is not left in the dark before the first drag
  const el = torch.value;
  if (el) {
    el.style.transform = `translate3d(${innerWidth / 2}px, ${innerHeight / 2}px, 0) scale(${
      props.torchRadius / 150
    })`;
  }
});
onBeforeUnmount(() => {
  window.removeEventListener("pointermove", onMove);
  window.removeEventListener("keydown", onKey);
});
</script>

<template>
  <div>
    <!-- pointer-events: none — the darkness never blocks the content underneath -->
    <div class="dark" aria-hidden="true">
      <div ref="torch" class="dark__torch"></div>
    </div>

    <button type="button" class="restore mono" @click="emit('restore')">
      Restore light — skip effect
    </button>
  </div>
</template>

<style scoped>
.dark {
  position: fixed;
  inset: 0;
  z-index: var(--z-effect-veil);
  pointer-events: none;
  overflow: hidden;
}
.dark__torch {
  position: absolute;
  left: 0;
  top: 0;
  width: 3200px;
  height: 3200px;
  margin: -1600px 0 0 -1600px;
  background: radial-gradient(
    circle,
    rgba(10, 8, 8, 0) 0,
    rgba(10, 8, 8, 0) 150px,
    rgba(10, 8, 8, 0.985) 300px,
    rgba(10, 8, 8, 0.985) 100%
  );
  will-change: transform;
}

/* above the darkness, and never focus-trapped */
.restore {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: var(--z-effect-top);
  font-size: 11px;
  letter-spacing: 0.14em;
  padding: 12px 16px;
  background: var(--color-accent);
  color: var(--color-bg);
  border: var(--rule) solid var(--color-accent);
}
.restore:hover {
  background: var(--color-accent-600);
}
</style>
