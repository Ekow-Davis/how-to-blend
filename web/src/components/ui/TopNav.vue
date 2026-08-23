<script setup lang="ts">
import { useProgress } from "@/composables/useProgress";
import { useStreak } from "@/composables/useStreak";

const { doneCount, totalCount, pct } = useProgress();
const { currentStreak, practisedToday } = useStreak();
</script>

<template>
  <header class="nav">
    <RouterLink to="/" class="nav__brand">THE DAILY BLEND</RouterLink>

    <nav class="nav__links mono" aria-label="Primary">
      <RouterLink to="/why-this-order">Why this order</RouterLink>
      <RouterLink to="/roadmap">Roadmap</RouterLink>
      <RouterLink to="/hardware">About Blender</RouterLink>
      <RouterLink to="/profile">Profile</RouterLink>
    </nav>

    <div class="nav__gap"></div>

    <!-- The streak sits in the nav because it is the reason to come back, and a
         number you only see after navigating somewhere is a number you forget.
         Dimmed until today is logged, rather than hidden — the gap is the nudge. -->
    <RouterLink
      to="/profile"
      class="nav__streak mono"
      :class="{ 'nav__streak--cold': !practisedToday }"
      :title="practisedToday ? 'Today is logged' : 'Today is not logged yet'"
    >
      <span class="nav__flame" aria-hidden="true">▲</span>
      {{ currentStreak }}
      <span class="nav__streak-unit">day{{ currentStreak === 1 ? "" : "s" }}</span>
    </RouterLink>

    <div class="nav__readout mono" aria-live="polite">
      {{ doneCount }}/{{ totalCount }} Proven · {{ pct }}%
    </div>

    <div
      class="nav__bar"
      role="progressbar"
      :aria-valuenow="pct"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="`Roadmap progress: ${pct} percent`"
    >
      <div class="nav__fill" :style="{ width: `${pct}%` }"></div>
    </div>
  </header>
</template>

<style scoped>
.nav {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 0 24px;
  min-height: 64px;
  border-bottom: var(--rule) solid var(--color-text);
  background-image: var(--bg-tooth);
  background-size: 220px 220px;
  position: sticky;
  top: 0;
  background: var(--color-bg);
  z-index: var(--z-nav);
  flex-wrap: wrap;
}
.nav__streak {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  letter-spacing: 0.12em;
  padding: 5px 10px;
  color: var(--paper-light);
  background: var(--color-accent);
  border: var(--rule) solid var(--ink);
  border-radius: var(--radius-card);
}
.nav__streak--cold {
  background: var(--paper-deep);
  color: var(--color-neutral-700);
  border-color: var(--color-neutral-400);
}
.nav__streak:hover {
  color: var(--paper-light);
  background: var(--color-accent-600);
  border-color: var(--ink);
}
.nav__flame {
  font-size: 9px;
}
.nav__streak-unit {
  text-transform: none;
  letter-spacing: 0.04em;
}

.nav__brand {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.16em;
  color: var(--color-text);
}
.nav__brand:hover {
  color: var(--color-accent);
}
.nav__links {
  display: flex;
  gap: 20px;
  font-size: 12px;
}
.nav__links a {
  color: var(--color-text);
}
.nav__links a:hover,
.nav__links a.router-link-active {
  color: var(--color-accent);
}
.nav__gap {
  flex: 1;
}
.nav__readout {
  font-size: 12px;
  color: var(--color-neutral-700);
  letter-spacing: 0.06em;
}
.nav__bar {
  width: 160px;
  height: 10px;
  border: var(--rule) solid var(--color-text);
  padding: 2px;
}
.nav__fill {
  height: 100%;
  background: var(--color-accent);
  transition: width 200ms ease-out;
}

@media (max-width: 940px) {
  .nav {
    gap: 14px;
    padding: 8px 20px;
  }
  .nav__bar {
    display: none;
  }
}
</style>
