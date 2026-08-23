<script setup lang="ts">
/**
 * The physical escape hatch for the lights-out effect. It sits at z-index 70 —
 * above the darkness — so it is always findable, which is the entire point.
 */
defineProps<{ on: boolean }>();
const emit = defineEmits<{ toggle: [] }>();
</script>

<template>
  <div class="wrap">
    <button
      type="button"
      class="switch"
      :aria-pressed="!on"
      :aria-label="on ? 'Turn the lights out' : 'Turn the lights on'"
      @click="emit('toggle')"
    >
      <span class="switch__plate" :class="{ 'switch__plate--live': on }"></span>
      <span class="switch__plate" :class="{ 'switch__plate--live': !on }"></span>
    </button>
    <p class="mono cap">The lesson is the effect: light reveals form</p>
  </div>
</template>

<style scoped>
.wrap {
  position: relative;
  z-index: var(--z-effect-control);
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 24px;
}
.switch {
  width: 34px;
  height: 56px;
  flex: none;
  border: var(--rule) solid var(--color-text);
  background: var(--color-neutral-200);
  display: flex;
  flex-direction: column;
  padding: 3px;
  gap: 3px;
}
.switch__plate {
  flex: 1;
  background: var(--color-accent-800);
  transition: background 140ms ease-out;
}
.switch__plate--live {
  background: var(--color-accent);
}
.cap {
  font-size: 9px;
  letter-spacing: 0.14em;
  line-height: 1.6;
  color: var(--color-neutral-700);
  max-width: 22ch;
}
</style>
