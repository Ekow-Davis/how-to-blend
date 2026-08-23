<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, nextTick } from "vue";
import type { Domain, Topic, Lesson, LessonDepth } from "@/content/types";
import { isExpanded } from "@/content/types";
import { loadDepth } from "@/content/depth";
import CheckBox from "@/components/ui/CheckBox.vue";
import TagChip from "@/components/ui/TagChip.vue";
import { useProgress, lessonKey } from "@/composables/useProgress";

const props = defineProps<{ domain: Domain; topic: Topic }>();
const emit = defineEmits<{ close: [] }>();

const { isDone, toggle } = useProgress();
const panel = ref<HTMLElement | null>(null);

/**
 * Which lessons are open. Collapsed by default: a topic with five fully written
 * lessons is several screens of prose, and opening the sheet to a wall of text
 * hides the shape of the topic. The one-line note stays visible collapsed, so
 * the sheet still scans as a list.
 */
const open = ref<Set<number>>(new Set());

/**
 * The explanations for this domain, fetched the first time a lesson is opened.
 * They are a separate chunk per domain (see scripts/generate-content.ts), so the
 * roadmap itself stays small and only a reader who actually expands something
 * pays for the prose.
 */
const depth = ref<Record<string, Record<number, LessonDepth>>>({});
const loadingDepth = ref(false);

async function ensureDepth(): Promise<void> {
  if (Object.keys(depth.value).length || loadingDepth.value) return;
  loadingDepth.value = true;
  try {
    depth.value = await loadDepth(props.domain.slug);
  } finally {
    loadingDepth.value = false;
  }
}

function depthFor(i: number): LessonDepth | null {
  return depth.value[props.topic.id]?.[i] ?? null;
}

async function toggleOpen(i: number): Promise<void> {
  const next = new Set(open.value);
  if (next.has(i)) {
    next.delete(i);
    open.value = next;
    return;
  }
  await ensureDepth();
  next.add(i);
  open.value = next;
}

async function openAll(): Promise<void> {
  await ensureDepth();
  open.value = new Set(
    props.topic.lessons.map((l, i) => (isExpanded(l) ? i : -1)).filter((i) => i >= 0)
  );
}
function collapseAll(): void {
  open.value = new Set();
}
const expanded = (l: Lesson): boolean => isExpanded(l);

const onKey = (e: KeyboardEvent): void => {
  if (e.key === "Escape") emit("close");
};

onMounted(async () => {
  window.addEventListener("keydown", onKey);
  document.body.style.overflow = "hidden";
  await nextTick();
  panel.value?.focus();
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  document.body.style.overflow = "";
});
</script>

<template>
  <div class="scrim" @click.self="emit('close')">
    <aside
      ref="panel"
      class="sheet"
      role="dialog"
      aria-modal="true"
      :aria-label="`${topic.num} ${topic.title}`"
      tabindex="-1"
    >
      <header class="sheet__head">
        <div>
          <div class="mono sheet__meta">{{ topic.num }} · {{ topic.hours }}h</div>
          <h2 class="sheet__title">{{ topic.title }}</h2>
        </div>
        <button type="button" class="mono sheet__esc" @click="emit('close')">Esc</button>
      </header>

      <div class="sheet__body">
        <p class="sheet__summary">{{ topic.summary }}</p>

        <TagChip v-if="topic.tag" :kind="topic.tag" />
        <p v-if="topic.tag_condition" class="mono sheet__cond">{{ topic.tag_condition }}</p>

        <!-- WHY BOTHER -->
        <section class="why">
          <div class="mono why__kicker">Why bother</div>
          <p class="why__body">{{ topic.why }}</p>
        </section>

        <!-- hardware warning, surfaced inline from content, not hardcoded -->
        <section v-if="topic.hardware_note" class="hw">
          <div class="mono hw__kicker">Low-spec hardware</div>
          <p class="hw__body">{{ topic.hardware_note }}</p>
        </section>

        <!-- LESSONS -->
        <section class="block">
          <div class="block__bar">
            <h3 class="mono block__head">Lessons</h3>
            <div class="block__tools mono">
              <button type="button" @click="openAll">Expand all</button>
              <span aria-hidden="true">·</span>
              <button type="button" @click="collapseAll">Collapse</button>
            </div>
          </div>

          <ul class="lessons">
            <li v-for="(l, i) in topic.lessons" :key="l.label" class="lesson">
              <div class="lesson__row">
                <CheckBox
                  :checked="isDone(lessonKey(topic.id, i))"
                  :label="`Mark lesson complete: ${l.label}`"
                  @toggle="toggle(lessonKey(topic.id, i))"
                />
                <div class="lesson__main">
                  <div class="lesson__label">{{ l.label }}</div>
                  <div class="lesson__note">{{ l.note }}</div>
                </div>
                <button
                  v-if="expanded(l)"
                  type="button"
                  class="mono lesson__toggle"
                  :aria-expanded="open.has(i)"
                  :aria-controls="`lesson-${topic.id}-${i}`"
                  @click="toggleOpen(i)"
                >
                  {{ open.has(i) ? "Less" : "Explain" }}
                </button>
                <span v-else class="mono lesson__stub" title="Not yet written">
                  brief
                </span>
              </div>

              <!-- The full explanation. Six parts, always in the same order, so
                   the reader learns where to look rather than re-reading each
                   lesson from the top. -->
              <div
                v-if="expanded(l) && open.has(i) && depthFor(i)"
                :id="`lesson-${topic.id}-${i}`"
                class="teach"
              >
                <p class="teach__what">{{ depthFor(i)!.what }}</p>

                <div class="teach__part">
                  <div class="mono teach__kicker">Tools</div>
                  <ul class="tools">
                    <li v-for="t in depthFor(i)!.tools" :key="t.name" class="tool">
                      <span class="tool__name">{{ t.name }}</span>
                      <kbd v-if="t.shortcut" class="tool__key">{{ t.shortcut }}</kbd>
                      <span v-if="t.where" class="tool__where">{{ t.where }}</span>
                    </li>
                  </ul>
                </div>

                <div class="teach__part">
                  <div class="mono teach__kicker">Do this</div>
                  <p class="teach__body">{{ depthFor(i)!.practice }}</p>
                </div>

                <div class="teach__part teach__part--proof">
                  <div class="mono teach__kicker">You've got it when</div>
                  <p class="teach__body">{{ depthFor(i)!.understood }}</p>
                </div>

                <div class="teach__part teach__part--wall">
                  <div class="mono teach__kicker">The usual wall</div>
                  <p class="teach__body">{{ depthFor(i)!.pitfall }}</p>
                </div>
              </div>

              <p v-else-if="expanded(l) && open.has(i)" class="mono teach__loading">
                loading…
              </p>
            </li>
          </ul>
        </section>

        <!-- RESOURCES — directly under lessons, deliberately -->
        <section v-if="domain.resources?.length" class="block">
          <h3 class="mono block__head">
            <span aria-hidden="true">⇱</span> Resources
          </h3>
          <ul class="res">
            <li v-for="r in domain.resources" :key="r.title" class="res__row">
              <TagChip :kind="r.kind" outline />
              <div class="res__main">
                <a v-if="r.url" :href="r.url" target="_blank" rel="noopener noreferrer nofollow">
                  {{ r.title }} <span aria-hidden="true">↗</span>
                </a>
                <span v-else>{{ r.title }}</span>
                <div v-if="r.verify" class="mono res__state">URL pending · verify: true</div>
                <div v-if="r.note" class="res__note">{{ r.note }}</div>
              </div>
              <TagChip :kind="r.cost" />
            </li>
          </ul>
        </section>

        <!-- CHECKPOINT -->
        <section class="cp">
          <div class="mono cp__kicker">Checkpoint</div>
          <p class="cp__body">{{ topic.checkpoint }}</p>
        </section>

        <!-- The proof ladder and the diagnostic are domain-level, so they live on
             the domain page rather than repeating identically in every sheet. -->
        <p class="mono sheet__onward">
          Proof ladder for {{ domain.title }} → close this sheet
        </p>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.scrim {
  position: fixed;
  inset: 0;
  background: rgba(32, 30, 29, 0.34);
  z-index: var(--z-modal);
  display: flex;
  justify-content: flex-end;
}
.sheet {
  width: min(620px, 100%);
  height: 100%;
  overflow-y: auto;
  background: var(--color-bg);
  border-left: var(--rule) solid var(--color-text);
  animation: sheetIn 340ms cubic-bezier(0.2, 1.2, 0.4, 1);
}
.sheet__head {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding: 24px 28px;
  background: var(--color-bg);
  border-bottom: var(--rule) solid var(--color-text);
}
.sheet__meta {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-700);
  margin-bottom: 8px;
}
.sheet__title {
  font-size: clamp(26px, 4vw, 34px);
  letter-spacing: -0.03em;
}
.sheet__esc {
  flex: none;
  font-size: 10px;
  letter-spacing: 0.16em;
  border: var(--rule) solid var(--color-text);
  padding: 6px 10px;
}
.sheet__esc:hover {
  background: var(--color-text);
  color: var(--color-bg);
}
.sheet__body {
  padding: 24px 28px 64px;
  display: flex;
  flex-direction: column;
  gap: 26px;
  align-items: flex-start;
}
.sheet__summary {
  font-size: 16px;
  line-height: 1.5;
}
.sheet__cond {
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--color-neutral-700);
  text-transform: none;
}

.why {
  border-left: var(--rule) solid var(--color-accent);
  padding-left: 16px;
}
.why__kicker {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--color-accent-700);
  margin-bottom: 8px;
}
.why__body {
  font-size: 15px;
  line-height: 1.5;
}

.hw {
  border: var(--rule) solid var(--color-accent-300);
  background: var(--color-accent-100);
  padding: 14px 16px;
  width: 100%;
}
.hw__kicker {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--color-accent-800);
  margin-bottom: 6px;
}
.hw__body {
  font-size: 14px;
  line-height: 1.45;
  color: var(--color-neutral-900);
}

.block {
  width: 100%;
}
.block__head {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 12px;
}
.block__sub {
  font-size: 13px;
  color: var(--color-neutral-700);
  margin-bottom: 14px;
}

.lessons,
.res {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: var(--rule) solid var(--color-text);
}
.lesson,
.res__row {
  padding: 14px 0;
  border-bottom: var(--rule) solid var(--color-neutral-300);
}
.res__row {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}
.lesson {
  display: block;
}
.lesson__row {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}
.lesson__main {
  flex: 1;
  min-width: 0;
}
.lesson__label {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 16px;
  line-height: 1.25;
}
.lesson__note {
  font-size: 13px;
  color: var(--color-neutral-800);
  margin-top: 3px;
  line-height: 1.45;
}
.lesson__toggle {
  flex: none;
  font-size: 10px;
  letter-spacing: 0.14em;
  padding: 5px 10px;
  border: var(--rule) solid var(--color-text);
  border-radius: var(--radius-md);
  background: var(--paper-light);
}
.lesson__toggle:hover {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: var(--paper-light);
}
/* Honest about its own gaps: a lesson without the full explanation says so,
   rather than quietly looking the same as one that has it. */
.lesson__stub {
  flex: none;
  font-size: 9px;
  letter-spacing: 0.14em;
  padding: 5px 8px;
  color: var(--color-neutral-600);
  border: 1px dashed var(--color-neutral-400);
  border-radius: var(--radius-md);
}

.teach__loading {
  margin: 12px 0 4px 34px;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-600);
}
.teach {
  margin: 14px 0 4px 34px;
  padding: 18px 20px;
  background: var(--paper-light);
  border: var(--rule) solid var(--color-neutral-300);
  border-left: var(--rule-hand) solid var(--color-accent);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.teach__what {
  font-size: 15px;
  line-height: 1.6;
}
.teach__kicker {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-700);
  margin-bottom: 7px;
}
.teach__body {
  font-size: 14px;
  line-height: 1.55;
  color: var(--color-neutral-900);
}
.teach__part--proof {
  padding: 12px 14px;
  background: color-mix(in srgb, var(--blue) 8%, transparent);
  border-left: var(--rule) solid var(--blue);
}
.teach__part--proof .teach__kicker {
  color: var(--blue-deep);
}
.teach__part--wall {
  padding: 12px 14px;
  background: var(--color-accent-100);
  border-left: var(--rule) solid var(--color-accent-400);
}
.teach__part--wall .teach__kicker {
  color: var(--color-accent-800);
}

.tools {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.tool {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  font-size: 13.5px;
}
.tool__name {
  font-weight: 600;
}
.tool__key {
  font-family: var(--font-mono);
  font-size: 11.5px;
  padding: 2px 7px;
  background: var(--ink);
  color: var(--paper-light);
  border-radius: var(--radius-sm);
  white-space: nowrap;
}
.tool__where {
  font-size: 12.5px;
  color: var(--color-neutral-700);
}

.block__bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}
.block__tools {
  display: flex;
  gap: 8px;
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--color-neutral-600);
}
.block__tools button:hover {
  color: var(--color-accent);
}
.res__row {
  align-items: center;
}
.res__main {
  flex: 1;
  min-width: 0;
  font-size: 14px;
}
.res__state {
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--color-neutral-600);
  margin-top: 3px;
}
.res__note {
  font-size: 12px;
  color: var(--color-neutral-700);
  margin-top: 3px;
}

.cp {
  background: var(--color-neutral-200);
  padding: 18px 20px;
  width: 100%;
}
.cp__kicker {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 8px;
}
.cp__body {
  font-size: 15px;
  line-height: 1.45;
}

.sheet__onward {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--color-neutral-600);
}
</style>
