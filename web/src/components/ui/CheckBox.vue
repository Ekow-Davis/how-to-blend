<script setup lang="ts">
withDefaults(
  defineProps<{
    checked: boolean;
    label: string;
    size?: number;
  }>(),
  { size: 22 }
);
const emit = defineEmits<{ toggle: [] }>();
</script>

<template>
  <button
    type="button"
    class="box"
    :class="{ 'box--on': checked }"
    :style="{ width: `${size}px`, height: `${size}px` }"
    role="checkbox"
    :aria-checked="checked"
    :aria-label="label"
    @click="emit('toggle')"
  >
    <span v-if="checked" class="tick" aria-hidden="true">✓</span>
  </button>
</template>

<style scoped>
.box {
  flex: none;
  display: grid;
  place-items: center;
  border: var(--rule) solid var(--color-text);
  background: var(--color-bg);
  transition: background 140ms ease-out;
}
.box:hover {
  background: var(--color-accent-100);
}
.box--on {
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.box--on:hover {
  background: var(--color-accent-600);
  border-color: var(--color-accent-600);
}
.tick {
  color: #fff;
  font-size: 13px;
  line-height: 1;
  font-weight: 700;
  animation: stamp 300ms cubic-bezier(0.3, 1.5, 0.5, 1);
}
</style>
