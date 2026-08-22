<script setup lang="ts">
/**
 * The practice calendar. Squares, oldest left, with today last and outlined.
 *
 * Two deliberate choices about what this does NOT do: it does not show a full
 * year of empty squares to someone on day three, and it does not colour by
 * intensity. A grid mostly full of blanks reads as failure, and intensity
 * shading rewards long sessions over regular ones — which is the opposite of
 * what a daily-practice habit needs.
 */
import { computed } from "vue";
import { useStreak } from "@/composables/useStreak";

const props = withDefaults(defineProps<{ days?: number }>(), { days: 70 });

const { recentDays, today } = useStreak();

const cells = computed(() => recentDays(props.days));

const WEEKDAY = ["S", "M", "T", "W", "T", "F", "S"];
function weekdayOf(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return WEEKDAY[new Date(y, m - 1, d, 12).getDay()];
}
function label(c: { key: string; practised: boolean; minutes: number }): string {
  const state = c.practised ? "practised" : "no practice logged";
  const mins = c.minutes ? `, ${c.minutes} minutes` : "";
  return `${c.key}: ${state}${mins}`;
}
</script>

<template>
  <div class="cal">
    <ol class="cal__grid" :aria-label="`Practice over the last ${props.days} days`">
      <li
        v-for="c in cells"
        :key="c.key"
        class="cal__cell"
        :class="{
          'cal__cell--on': c.practised,
          'cal__cell--today': c.key === today
        }"
        :title="label(c)"
        :aria-label="label(c)"
      >
        <span class="cal__wd" aria-hidden="true">{{ weekdayOf(c.key) }}</span>
      </li>
    </ol>
    <p class="mono cal__key">
      <span class="cal__swatch cal__swatch--on"></span> practised
      <span class="cal__swatch"></span> not logged
    </p>
  </div>
</template>

<style scoped>
.cal__grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(19px, 1fr));
  gap: 5px;
}
.cal__cell {
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  background: var(--paper-deep);
  border: 1.5px solid var(--color-neutral-400);
  border-radius: var(--radius-sm);
  font-size: 8px;
  color: transparent;
}
.cal__cell--on {
  background: var(--color-accent);
  border-color: var(--color-accent-700);
  box-shadow: inset -2px -3px 0 color-mix(in srgb, var(--ink) 12%, transparent);
}
.cal__cell--today {
  border-color: var(--ink);
  border-width: 2.5px;
}
.cal__wd {
  display: none;
}

.cal__key {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--color-neutral-600);
}
.cal__swatch {
  display: inline-block;
  width: 11px;
  height: 11px;
  background: var(--paper-deep);
  border: 1.5px solid var(--color-neutral-400);
  border-radius: var(--radius-sm);
  margin-left: 10px;
}
.cal__swatch--on {
  background: var(--color-accent);
  border-color: var(--color-accent-700);
  margin-left: 0;
}
</style>
