<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import { BY_SLUG } from "@/content/generated";
import type { Topic } from "@/content/types";
import TagChip from "@/components/ui/TagChip.vue";
import GallerySlotView from "@/components/ui/GallerySlot.vue";
import ConceptDemo from "@/components/demos/ConceptDemo.vue";
import { accentScope } from "@/content/domain-color";
import TopicSheet from "@/components/roadmap/TopicSheet.vue";
import LightsOut from "@/components/effects/LightsOut.vue";
import LightSwitch from "@/components/effects/LightSwitch.vue";
import CheckBox from "@/components/ui/CheckBox.vue";
import { useProgress, taskKey } from "@/composables/useProgress";
import { prefersReducedMotion } from "@/composables/useReducedMotion";

const route = useRoute();
const router = useRouter();
const { topicStarted, domainProgress, isDone, toggle } = useProgress();

const domain = computed(() => BY_SLUG[route.params.slug as string]);
const progress = computed(() => (domain.value ? domainProgress(domain.value.id) : null));

/** The open sheet is a query param, so a topic is linkable. */
const openTopic = computed<Topic | null>(() => {
  const id = route.query.topic as string | undefined;
  if (!id || !domain.value) return null;
  return domain.value.topics.find((t) => t.id === id) ?? null;
});
function openSheet(t: Topic): void {
  router.push({ query: { ...route.query, topic: t.id } });
}
function closeSheet(): void {
  const q = { ...route.query };
  delete q.topic;
  router.push({ query: q });
}

/* ── lights out ─────────────────────────────────────────────────────────── */
const lightsOut = ref(false);
const SEEN_KEY = "tdb.lightsOut.seen";
let fireTimer: ReturnType<typeof setTimeout> | 0 = 0;

function maybeFire(): void {
  clearTimeout(fireTimer);
  lightsOut.value = false;
  if (!domain.value?.signature_effect) return;
  // Fully bypassed under reduced motion — a full skip, not a reduced version.
  if (prefersReducedMotion()) return;
  let seen = false;
  try {
    seen = localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    seen = false;
  }
  if (seen) return;
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* effect simply repeats next visit if storage is unavailable */
  }
  fireTimer = setTimeout(() => (lightsOut.value = true), 700);
}

onMounted(maybeFire);
onBeforeUnmount(() => clearTimeout(fireTimer));
watch(() => route.params.slug, maybeFire);
</script>

<template>
  <!-- One variable recolours the entire page: header, glyphs, demo, checkboxes,
       the topic sheet. See src/content/domain-color.ts. -->
  <div v-if="domain" class="accent-scope" :style="accentScope(domain.slug)">
    <!-- header -->
    <section class="head plate-sweep">
      <div class="head__main">
        <RouterLink to="/roadmap" class="mono head__back">← Back to the map</RouterLink>
        <div class="mono head__meta">
          Domain {{ domain.id }} · {{ domain.hours }}h · {{ domain.tag }}
          <span v-if="progress && progress.pct > 0"> · {{ progress.pct }}% proven</span>
        </div>
        <h1 class="head__title">{{ domain.title }}</h1>
        <p class="head__why">{{ domain.why }}</p>
        <ul v-if="domain.unlocks?.length" class="unlocks">
          <li v-for="u in domain.unlocks" :key="u">{{ u }}</li>
        </ul>
      </div>

      <aside class="head__side">
        <div class="mono side__label">Prerequisites</div>
        <ul class="prereqs">
          <li v-if="!domain.prereqs?.length" class="prereq">
            <span>None — start here</span>
            <TagChip kind="none" />
          </li>
          <li v-for="p in domain.prereqs" :key="p.label" class="prereq">
            <span>{{ p.label }}</span>
            <TagChip :kind="p.type" />
          </li>
        </ul>
        <p v-if="domain.tag_condition" class="mono side__cond">{{ domain.tag_condition }}</p>

        <!-- the light switch lives here, on Lighting only -->
        <LightSwitch
          v-if="domain.signature_effect === 'lights-out'"
          :on="!lightsOut"
          @toggle="lightsOut = !lightsOut"
        />
      </aside>
    </section>

    <hr class="rule" />

    <!-- concept demo -->
    <ConceptDemo
      v-if="domain.demo && domain.demo !== 'lights'"
      :key="domain.id"
      :kind="domain.demo"
      :label="domain.demo_label"
    />

    <!-- topics -->
    <section class="topics pad">
      <div class="mono topics__label">Topics · click one for its sheet</div>
      <ul class="topics__list">
        <li v-for="t in domain.topics" :key="t.id" class="trow">
          <div class="trow__spine" aria-hidden="true">
            <span class="trow__line"></span>
            <span class="trow__dot" :class="{ 'trow__dot--on': topicStarted(t.id) }"></span>
          </div>
          <button type="button" class="trow__card" @click="openSheet(t)">
            <div class="mono trow__num">{{ t.num }}</div>
            <div class="trow__main">
              <div class="trow__title">
                {{ t.title }}
                <TagChip v-if="t.tag" :kind="t.tag" />
              </div>
              <p class="trow__sum">{{ t.summary }}</p>
            </div>
            <div class="mono trow__meta">{{ t.hours }}h · {{ t.lessons.length }} lessons</div>
          </button>
        </li>
      </ul>
    </section>

    <!-- proof ladder + diagnostic: domain-level, stated once -->
    <section class="proof pad">
      <hr class="rule" />
      <div class="proof__head">
        <div>
          <div class="mono proof__kicker">Proof ladder</div>
          <h2 class="proof__title">Prove you learned it</h2>
        </div>
        <p class="proof__note">
          Three rungs, easy to hard. Which one you stall on is the diagnostic — it
          names the gap rather than just marking you incomplete.
        </p>
      </div>

      <div class="ladder">
        <article v-for="(t, i) in domain.tasks" :key="t.level" class="task">
          <CheckBox
            :size="26"
            :checked="isDone(taskKey(domain.id, i))"
            :label="`Mark ${t.level} task complete for ${domain.title}`"
            @toggle="toggle(taskKey(domain.id, i))"
          />
          <div>
            <div class="mono task__level">{{ t.level }}</div>
            <div class="task__label">{{ t.label }}</div>
            <div class="task__proves">Proves: {{ t.proves }}</div>
          </div>
        </article>
      </div>

      <div class="diag">
        <div class="mono diag__kicker">Diagnostic — where am I weak</div>
        <p class="diag__body">{{ domain.diagnostic }}</p>
      </div>
    </section>

    <!-- gallery slots -->
    <section v-if="domain.gallery?.length" class="gal pad">
      <hr class="rule" />
      <div class="gal__head">
        <div class="mono gal__kicker">Work from this domain</div>
        <p class="gal__note">
          These fill with your own renders as you clear the ladder above. Each one is
          recorded in <code>content/assets.yaml</code> with its licence before it can
          appear.
        </p>
      </div>
      <div class="gal__grid">
        <GallerySlotView v-for="g in domain.gallery" :key="g.slot" :slot="g" />
      </div>
    </section>

    <TopicSheet
      v-if="openTopic"
      :domain="domain"
      :topic="openTopic"
      @close="closeSheet"
    />

    <LightsOut v-if="lightsOut" @restore="lightsOut = false" />
  </div>

  <div v-else class="missing pad">
    <h1>No such domain</h1>
    <p><RouterLink to="/roadmap">Back to the map →</RouterLink></p>
  </div>
</template>

<style scoped>
.head {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 40px;
  padding: 44px 40px;
  background-color: var(--color-bg);
  background-blend-mode: multiply;
}
.head__back {
  display: inline-block;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-700);
  margin-bottom: 22px;
}
.head__back:hover {
  color: var(--color-accent);
}
.head__meta {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--color-accent-700);
  margin-bottom: 14px;
}
.head__title {
  font-size: clamp(38px, 7vw, 64px);
  letter-spacing: -0.04em;
  margin-bottom: 20px;
}
.head__why {
  max-width: 58ch;
  font-size: clamp(15px, 1.8vw, 19px);
  line-height: 1.5;
}
.unlocks {
  margin: 20px 0 0;
  padding-left: 18px;
  font-size: 14px;
  color: var(--color-neutral-800);
  max-width: 54ch;
}
.unlocks li {
  margin-bottom: 4px;
}

.head__side {
  border-left: var(--rule) solid var(--color-text);
  padding-left: 28px;
}
.side__label {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 12px;
}
.prereqs {
  list-style: none;
  margin: 0;
  padding: 0;
}
.prereq {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-top: var(--rule) solid var(--color-text);
  font-size: 14px;
}
.side__cond {
  margin-top: 12px;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--color-neutral-700);
  text-transform: none;
}

.topics {
  max-width: 1000px;
  padding-top: 44px;
  padding-bottom: 20px;
}
.topics__label {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 20px;
}
.topics__list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.trow {
  display: grid;
  grid-template-columns: 44px 1fr;
  min-height: 84px;
}
.trow__spine {
  position: relative;
}
.trow__line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 12px;
  width: var(--rule);
  background: var(--color-text);
}
.trow__dot {
  position: absolute;
  top: 50%;
  left: 7px;
  width: 12px;
  height: 12px;
  margin-top: -6px;
  background: var(--color-bg);
  border: var(--rule) solid var(--color-text);
}
.trow__dot--on {
  background: var(--color-accent);
  border-color: var(--color-accent);
}
.trow__card {
  display: flex;
  align-items: center;
  gap: 18px;
  width: 100%;
  text-align: left;
  border: var(--rule) solid var(--color-text);
  padding: 16px 18px;
  margin-bottom: 12px;
  background: var(--color-bg);
  transition: transform 160ms ease-out, background 160ms ease-out;
}
.trow__card:hover,
.trow__card:focus-visible {
  transform: translateX(8px);
  background: var(--color-accent-100);
}
.trow__num {
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--color-accent-700);
  flex: none;
}
.trow__main {
  flex: 1;
  min-width: 0;
}
.trow__title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-family: var(--font-heading);
  font-weight: 700;
  font-size: clamp(18px, 2vw, 22px);
  letter-spacing: -0.02em;
}
.trow__sum {
  font-size: 14px;
  color: var(--color-neutral-800);
  margin-top: 4px;
}
.trow__meta {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--color-neutral-700);
  flex: none;
  text-align: right;
}

.proof {
  padding-top: 24px;
  padding-bottom: 24px;
  max-width: 1100px;
}
.proof__head {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 40px;
  align-items: end;
  padding-top: 32px;
  margin-bottom: 24px;
}
.proof__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 10px;
}
.proof__title {
  font-size: clamp(28px, 4vw, 40px);
  letter-spacing: -0.03em;
}
.proof__note {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-800);
  max-width: 56ch;
}
.ladder {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 28px;
}
.task {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  border: var(--rule) solid var(--color-text);
  padding: 20px;
}
.task__level {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--color-accent-700);
  margin-bottom: 8px;
}
.task__label {
  font-weight: 600;
  font-size: 15px;
  line-height: 1.35;
}
.task__proves {
  font-size: 13px;
  color: var(--color-neutral-800);
  margin-top: 8px;
}
.diag {
  border: var(--rule) dashed var(--color-neutral-600);
  padding: 20px;
  max-width: 80ch;
}
.diag__kicker {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-700);
  margin-bottom: 8px;
}
.diag__body {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-900);
}

.gal {
  padding-top: 24px;
  padding-bottom: 24px;
}
.gal__head {
  padding-top: 28px;
  margin-bottom: 24px;
}
.gal__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 10px;
}
.gal__note {
  font-size: 14px;
  color: var(--color-neutral-800);
  max-width: 64ch;
}
.gal__note code {
  font-family: var(--font-mono);
  font-size: 12px;
}
.gal__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  max-width: 900px;
}

.missing {
  padding-top: 80px;
  padding-bottom: 80px;
}

@media (max-width: 940px) {
  .head,
  .proof__head,
  .ladder {
    grid-template-columns: 1fr;
  }
  .head {
    padding: 28px 20px;
  }
  .head__side {
    border-left: 0;
    border-top: var(--rule) solid var(--color-text);
    padding-left: 0;
    padding-top: 24px;
  }
  .trow {
    grid-template-columns: 32px 1fr;
  }
  .trow__line {
    left: 8px;
  }
  .trow__dot {
    left: 3px;
  }
  .trow__meta {
    display: none;
  }
  .gal__grid {
    grid-template-columns: 1fr;
  }
}
</style>
