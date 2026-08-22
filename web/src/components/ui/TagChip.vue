<script setup lang="ts">
withDefaults(
  defineProps<{
    /** essential | recommended | conditional | hard | soft | none | free | paid */
    kind: string;
    outline?: boolean;
  }>(),
  { outline: false }
);
</script>

<template>
  <span class="chip mono" :class="[`chip--${kind.toLowerCase()}`, { 'chip--outline': outline }]">
    {{ kind }}
  </span>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  font-size: 10px;
  letter-spacing: 0.14em;
  padding: 3px 8px;
  white-space: nowrap;
  border: var(--rule) solid transparent;
}

/* Accent at paragraph size fails contrast on this ground, so tag text always
   comes from a deep ramp step. Design-system readme, "Interaction states". */
.chip--essential {
  background: var(--color-accent-100);
  color: var(--color-accent-800);
  border-color: var(--color-accent-200);
}
.chip--recommended {
  background: var(--color-neutral-200);
  color: var(--color-neutral-900);
  border-color: var(--color-neutral-300);
}
.chip--conditional {
  background: var(--color-bg);
  color: var(--color-neutral-800);
  border-color: var(--color-neutral-500);
  border-style: dashed;
}
.chip--hard {
  background: var(--color-text);
  color: var(--color-neutral-100);
}
.chip--soft {
  background: transparent;
  color: var(--color-neutral-700);
  border: var(--rule) dashed var(--color-neutral-600);
}
.chip--none {
  background: transparent;
  color: var(--color-neutral-700);
  border: var(--rule) solid var(--color-neutral-300);
}
.chip--free {
  background: var(--color-neutral-100);
  color: var(--color-neutral-800);
  border-color: var(--color-neutral-300);
}
.chip--paid {
  background: transparent;
  color: var(--color-accent-800);
  border-color: var(--color-accent-300);
}
.chip--outline {
  background: transparent;
  color: var(--color-text);
  border-color: var(--color-text);
}
</style>
