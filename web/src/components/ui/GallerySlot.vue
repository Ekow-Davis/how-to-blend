<script setup lang="ts">
import type { GallerySlot } from "@/content/types";

defineProps<{ slot: GallerySlot }>();
</script>

<template>
  <figure class="slot">
    <!-- Filled slot: an image, always through .grayscale — the design system does
         not tint or colorize imagery. -->
    <div v-if="slot.image" class="slot__frame">
      <img class="grayscale" :src="slot.image" :alt="slot.caption" loading="lazy" />
    </div>

    <!-- Empty slot: still reads as a place a render goes, rather than a gap.
         Fills the moment an `image:` is added to the YAML entry. -->
    <div v-else class="slot__frame slot__frame--empty plate-wire">
      <div class="slot__badge mono">Awaiting render</div>
      <div class="slot__id mono">{{ slot.slot }}</div>
    </div>

    <figcaption class="slot__cap">{{ slot.caption }}</figcaption>
  </figure>
</template>

<style scoped>
.slot {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.slot__frame {
  border: var(--rule) solid var(--color-text);
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--color-neutral-100);
}
.slot__frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.slot__frame--empty {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 14px;
  border-style: dashed;
  border-color: var(--color-neutral-500);
}
.slot__badge {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-700);
  background: var(--color-bg);
  border: var(--rule) solid var(--color-neutral-300);
  padding: 3px 8px;
  align-self: flex-start;
}
.slot__id {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--color-neutral-600);
  text-transform: none;
}
.slot__cap {
  font-size: 13px;
  line-height: 1.45;
  color: var(--color-neutral-800);
  text-wrap: pretty;
}
</style>
