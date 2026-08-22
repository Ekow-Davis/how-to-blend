<script setup lang="ts">
import WordMark from "@/components/WordMark.vue";
import ViewportHero from "@/components/hero/ViewportHero.vue";
import GallerySlotView from "@/components/ui/GallerySlot.vue";
import { HOURS_LABEL, TOTAL_TASKS, MAP_DOMAINS } from "@/content/generated";

const STATS = [
  { label: "Domains", value: "10", plus: "+1" },
  { label: "Study hours", value: HOURS_LABEL, plus: "" },
  { label: "Graded tasks", value: String(TOTAL_TASKS), plus: "" },
  { label: "Videos hosted", value: "0", plus: "" }
];

const THESIS = [
  {
    kicker: "Sequencing",
    title: "What to learn, in what order",
    body: `Blender tutorials are abundant and unordered. The scarce thing is knowing
      which one to watch next, and why. Every edge in this roadmap is an argument
      you can check — and two of the conventional ones have been deliberately cut.`
  },
  {
    kicker: "Proof",
    title: "Tasks that verify you learned it",
    body: `Every domain carries a three-rung ladder: easy, medium, hard. Which rung
      you stall on is diagnostic — it names the gap rather than just marking you
      incomplete, and each domain says which one out loud.`
  },
  {
    kicker: "Momentum",
    title: "Daily practice, tracked",
    body: `The thesis is in the name. Progress is checked off against ${HOURS_LABEL}
      hours of real work, not watched minutes — and the pacing has slack built in,
      because a tracker that shames people stops being opened.`
  }
];

// The landing gallery is the site's own record: the owner's renders replace these
// as he works through the roadmap. Slots come from the first four domains that
// have one, so it stays in step with the content rather than being hardcoded.
const showcase = MAP_DOMAINS.flatMap((d) => (d.gallery ?? []).slice(0, 1)).slice(0, 4);
</script>

<template>
  <div>
    <!-- hero -->
    <section class="hero pad">
      <div class="hero__inner">
        <div class="hero__text">
          <div class="mono hero__eyebrow">
            A Blender roadmap · 10 domains · {{ HOURS_LABEL }} hours
          </div>
          <WordMark />
          <p class="hero__lede">
            A route through Blender from your first orbit to a finished shot. It
            hosts no tutorials and teaches nothing directly — it handles
            <span class="marked">sequencing</span>,
            <span class="marked">proof</span> and
            <span class="marked">momentum</span>, and points you at the best free
            teaching that already exists.
          </p>
          <div class="hero__actions">
            <RouterLink to="/roadmap" class="btn btn--primary">Open the roadmap</RouterLink>
            <RouterLink to="/why-this-order" class="btn btn--secondary">
              Why this order
            </RouterLink>
          </div>
        </div>

        <!-- The signature: the thing the whole site is about, on the page, in your
             hands, before you have read a word of it. -->
        <ViewportHero class="hero__object" />
      </div>
    </section>

    <hr class="rule" />

    <!-- stat row -->
    <section class="stats">
      <div v-for="s in STATS" :key="s.label" class="stats__cell">
        <div class="mono stats__label">{{ s.label }}</div>
        <div class="stats__value">
          {{ s.value }}<span v-if="s.plus" class="stats__plus">{{ s.plus }}</span>
        </div>
      </div>
    </section>

    <hr class="rule" />

    <!-- thesis columns -->
    <section class="thesis pad">
      <div v-for="t in THESIS" :key="t.kicker" class="thesis__col">
        <div class="mono thesis__kicker">{{ t.kicker }}</div>
        <h3 class="thesis__title">{{ t.title }}</h3>
        <p class="thesis__body">{{ t.body }}</p>
      </div>
    </section>

    <hr class="rule" />

    <!-- the work: slots the owner's own renders fill as the roadmap is worked -->
    <section class="work pad">
      <div class="work__head">
        <div>
          <div class="mono work__kicker">The record</div>
          <h2 class="work__title">Work from the roadmap</h2>
        </div>
        <p class="work__note">
          These slots fill with real renders as the roadmap is worked through — the
          site becomes a visible record of the learning it describes. Every image is
          listed in <code>content/assets.yaml</code> with its licence before it can
          appear here.
        </p>
      </div>
      <div class="work__grid">
        <GallerySlotView v-for="g in showcase" :key="g.slot" :slot="g" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  padding-top: 64px;
  padding-bottom: 76px;
}
.hero__inner {
  max-width: 1240px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr);
  gap: 64px;
  align-items: center;
}
.hero__text {
  min-width: 0;
  /* The wordmark defaults to a vw-based size, which overflows this column and
     collides with the viewport window beside it. Size it from the column. */
  --wm-size: clamp(38px, 5.8vw, 96px);
}
.hero__object {
  min-width: 0;
}
.hero__eyebrow {
  font-size: 12px;
  letter-spacing: 0.22em;
  color: var(--color-accent-700);
  margin-bottom: 26px;
}
.hero__lede {
  max-width: 640px;
  font-size: clamp(16px, 2vw, 21px);
  line-height: 1.5;
  animation: riseIn 600ms ease-out 1.1s both;
}
.hero__actions {
  display: flex;
  gap: 12px;
  margin-top: 28px;
  flex-wrap: wrap;
  animation: riseIn 600ms ease-out 1.3s both;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 15px;
  padding: 13px 22px;
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  box-shadow: var(--lift-1);
  transition: transform 150ms cubic-bezier(0.2, 0.9, 0.3, 1.2), background 150ms ease-out,
    box-shadow 150ms ease-out;
}
.btn:hover {
  transform: translate(-1px, -2px);
  box-shadow: var(--lift-2);
}
.btn:active {
  transform: translate(1px, 1px);
  box-shadow: none;
}
.btn--primary {
  background: var(--color-accent);
  color: var(--paper-light);
}
.btn--primary:hover {
  background: var(--color-accent-600);
  color: var(--paper-light);
}
.btn--secondary {
  background: var(--paper-light);
  color: var(--color-text);
}
.btn--secondary:hover {
  background: var(--paper);
  color: var(--color-text);
}
@media (prefers-reduced-motion: reduce) {
  .btn,
  .btn:hover,
  .btn:active {
    transform: none;
    transition: background 150ms ease-out;
  }
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}
.stats__cell {
  padding: 24px 40px;
  border-right: var(--rule) solid var(--color-divider);
}
.stats__cell:last-child {
  border-right: 0;
}
.stats__label {
  font-size: 11px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-700);
}
.stats__value {
  font-family: var(--font-heading);
  font-weight: 700;
  font-size: clamp(30px, 4vw, 42px);
  letter-spacing: -0.03em;
  margin-top: 6px;
}
.stats__plus {
  color: var(--color-accent);
}

.thesis {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 40px;
  padding-top: 56px;
  padding-bottom: 56px;
}
.thesis__col {
  padding: 26px 24px 28px;
  background: var(--paper-light);
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  box-shadow: var(--lift-1);
}
.thesis__col:nth-child(1) {
  transform: rotate(var(--tilt-a));
}
.thesis__col:nth-child(2) {
  transform: rotate(var(--tilt-c));
}
.thesis__col:nth-child(3) {
  transform: rotate(var(--tilt-b));
}
.thesis__kicker {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--color-accent-700);
  margin-bottom: 14px;
}
.thesis__title {
  font-size: clamp(20px, 2.4vw, 26px);
  letter-spacing: -0.02em;
  margin-bottom: 12px;
}
.thesis__body {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-900);
  max-width: 44ch;
}

.work {
  padding-top: 56px;
}
.work__head {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 40px;
  align-items: end;
  margin-bottom: 32px;
}
.work__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 10px;
}
.work__title {
  font-size: clamp(28px, 4vw, 40px);
  letter-spacing: -0.03em;
}
.work__note {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-800);
  max-width: 60ch;
}
.work__note code {
  font-family: var(--font-mono);
  font-size: 13px;
}
.work__grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
}

@media (max-width: 1080px) {
  .hero__inner {
    grid-template-columns: 1fr;
    gap: 52px;
  }
  /* Single column — the wordmark has the full width again. */
  .hero__text {
    --wm-size: clamp(46px, 10.5vw, 150px);
  }
}
@media (max-width: 940px) {
  .thesis,
  .work__head {
    grid-template-columns: 1fr;
  }
  .thesis__col {
    transform: none;
  }
  .stats__cell {
    padding: 20px;
  }
  .work__grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 620px) {
  .stats {
    grid-template-columns: 1fr 1fr;
  }
  .stats__cell:nth-child(2n) {
    border-right: 0;
  }
  .stats__cell:nth-child(-n + 2) {
    border-bottom: var(--rule) solid var(--color-text);
  }
  .work__grid {
    grid-template-columns: 1fr;
  }
}
</style>
