<script setup lang="ts">
import { computed } from "vue";
import { MAP_DOMAINS, CAPSTONE, HOURS_LABEL } from "@/content/generated";
import NodeGlyph from "@/components/roadmap/NodeGlyph.vue";
import { accentScope } from "@/content/domain-color";
import TagChip from "@/components/ui/TagChip.vue";
import { useProgress } from "@/composables/useProgress";

const { domainProgress } = useProgress();

/**
 * The spine alternates right, left, right, left… Two rows carry a mono annotation
 * on the empty side instead of a node — the soft edges worth saying out loud.
 */
const ANNOTATION: Record<string, string> = {
  "05": "Materials → Lighting is a soft edge. Grey defaults are enough to learn every one of these lessons.",
  "07": "Free-floating. Needs only a scene to shoot, so it can be learned early and revisited constantly."
};

const rows = computed(() =>
  MAP_DOMAINS.map((d, i) => ({
    domain: d,
    side: i % 2 === 0 ? ("right" as const) : ("left" as const),
    // a dashed connector and a hollow dot mark a branch or free-floating node
    dashed: d.branch === true || d.id === "07",
    annotation: ANNOTATION[d.id],
    delay: `${0.3 + i * 0.12}s`,
    progress: domainProgress(d.id)
  }))
);
</script>

<template>
  <div>
    <section class="head pad">
      <div class="head__row">
        <div>
          <h1 class="head__title">The map</h1>
          <p class="head__lede">
            Ten domains and a capstone, {{ HOURS_LABEL }} hours. Each node opens its
            own sub-map rather than exploding this view. Read it top to bottom — that
            is the order, and
            <RouterLink to="/why-this-order">the order is an argument</RouterLink>.
          </p>
        </div>
        <ul class="legend" aria-label="Tag legend">
          <li><TagChip kind="essential" /></li>
          <li><TagChip kind="recommended" /></li>
          <li><TagChip kind="conditional" /></li>
        </ul>
      </div>
    </section>

    <hr class="rule" />

    <div class="spine">
      <div
        v-for="r in rows"
        :key="r.domain.id"
        class="row"
        :class="{ 'row--left': r.side === 'left' }"
      >
        <!-- left cell -->
        <div class="cell cell--l">
          <RouterLink
            v-if="r.side === 'left'"
            :to="`/roadmap/${r.domain.slug}`"
            class="node accent-scope"
            :class="{ 'node--inv': r.domain.signature_effect, 'node--dashed': r.dashed }"
            :style="{ animationDelay: r.delay, ...accentScope(r.domain.slug) }"
          >
            <NodeGlyph :demo="r.domain.demo" :inverted="!!r.domain.signature_effect" />
            <div class="node__text">
              <div class="mono node__meta">
                {{ r.domain.id }} · {{ r.domain.hours }}h<span v-if="r.domain.demo">
                  · {{ r.domain.demo === "lights" ? "Signature" : "Demo" }}</span
                ><span v-if="r.progress.pct > 0"> · {{ r.progress.pct }}%</span>
              </div>
              <div class="node__title">{{ r.domain.title }}</div>
            </div>
            <TagChip :kind="r.domain.tag" />
            <span class="node__arrow" aria-hidden="true">→</span>
          </RouterLink>
          <p v-else-if="r.annotation" class="mono annot">{{ r.annotation }}</p>
        </div>

        <!-- spine column -->
        <div class="cell cell--spine" aria-hidden="true">
          <span class="spine__line"></span>
          <span
            class="spine__dot"
            :class="{ 'spine__dot--hollow': r.dashed }"
            :style="{ animationDelay: r.delay, ...accentScope(r.domain.slug) }"
          ></span>
          <span
            class="spine__arm"
            :class="[`spine__arm--${r.side}`, { 'spine__arm--dashed': r.dashed }]"
            :style="{ animationDelay: r.delay, ...accentScope(r.domain.slug) }"
          ></span>
        </div>

        <!-- right cell -->
        <div class="cell cell--r">
          <RouterLink
            v-if="r.side === 'right'"
            :to="`/roadmap/${r.domain.slug}`"
            class="node node--right accent-scope"
            :class="{ 'node--inv': r.domain.signature_effect, 'node--dashed': r.dashed }"
            :style="{ animationDelay: r.delay, ...accentScope(r.domain.slug) }"
          >
            <NodeGlyph :demo="r.domain.demo" :inverted="!!r.domain.signature_effect" />
            <div class="node__text">
              <div class="mono node__meta">
                {{ r.domain.id }} · {{ r.domain.hours }}h<span v-if="r.domain.demo">
                  · {{ r.domain.demo === "lights" ? "Signature" : "Demo" }}</span
                ><span v-if="r.progress.pct > 0"> · {{ r.progress.pct }}%</span>
              </div>
              <div class="node__title">{{ r.domain.title }}</div>
            </div>
            <TagChip :kind="r.domain.tag" />
            <span class="node__arrow" aria-hidden="true">→</span>
          </RouterLink>
          <p v-else-if="r.annotation" class="mono annot">{{ r.annotation }}</p>
        </div>
      </div>

      <!-- capstone banner: the one place red runs as a full field -->
      <RouterLink v-if="CAPSTONE" :to="`/roadmap/${CAPSTONE.slug}`" class="capstone">
        <div class="capstone__left">
          <div class="mono capstone__kicker">
            Capstone · {{ CAPSTONE.hours }}h · All essential domains
          </div>
          <div class="capstone__statement">Every domain,<br />used together.</div>
        </div>
        <div class="capstone__phases">
          <div v-for="t in CAPSTONE.topics" :key="t.id" class="capstone__phase">
            <span class="mono capstone__ph-h">{{ t.hours }}h</span>
            <span class="capstone__ph-t">{{ t.title }}</span>
          </div>
          <span class="capstone__arrow" aria-hidden="true">→</span>
        </div>
      </RouterLink>
    </div>
  </div>
</template>

<style scoped>
.head {
  padding-top: 52px;
  padding-bottom: 32px;
}
.head__row {
  display: flex;
  gap: 40px;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
}
.head__title {
  font-size: clamp(38px, 7vw, 64px);
  letter-spacing: -0.04em;
  margin-bottom: 14px;
}
.head__lede {
  max-width: 58ch;
  font-size: clamp(15px, 1.8vw, 18px);
  line-height: 1.5;
}
.legend {
  display: flex;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.spine {
  max-width: 1180px;
  margin: 0 auto;
  padding: 40px 20px 64px;
}
.row {
  display: grid;
  grid-template-columns: 1fr 72px 1fr;
  min-height: 126px;
}
.cell {
  display: flex;
  align-items: center;
  padding: 10px 0;
}
.cell--l {
  justify-content: flex-end;
}
.cell--r {
  justify-content: flex-start;
}
.cell--spine {
  position: relative;
  justify-content: center;
}

.spine__line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: var(--rule);
  margin-left: -1px;
  background: var(--color-text);
}
.spine__dot {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 12px;
  height: 12px;
  margin: -6px 0 0 -6px;
  background: var(--color-accent);
  animation: pulseDot 2.8s ease-in-out infinite;
}
.spine__dot--hollow {
  background: var(--color-bg);
  border: var(--rule) solid var(--color-accent);
}
.spine__arm {
  position: absolute;
  top: 50%;
  height: var(--rule);
  width: 30px;
  margin-top: -1px;
  background: var(--color-text);
  animation: drawX 400ms ease-out both;
}
.spine__arm--right {
  left: 50%;
  transform-origin: left center;
}
.spine__arm--left {
  right: 50%;
  transform-origin: right center;
}
.spine__arm--dashed {
  background: none;
  border-top: var(--rule) dashed var(--color-neutral-600);
}

.node {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 330px;
  padding: 18px 20px;
  border: var(--rule) solid var(--color-text);
  background: var(--color-bg);
  color: var(--color-text);
  animation: riseIn 600ms ease-out both;
  transition: transform 160ms cubic-bezier(0.34, 1.56, 0.64, 1),
    border-color 160ms ease-out, box-shadow 160ms ease-out;
}
.node--dashed {
  border-style: dashed;
}
/* the offset shadow always falls away from the spine */
.node:hover,
.node:focus-visible {
  transform: translate(-4px, -4px);
  border-color: var(--color-accent);
  box-shadow: 6px 6px 0 var(--color-text);
  color: var(--color-text);
}
.node--right:hover,
.node--right:focus-visible {
  transform: translate(4px, -4px);
  box-shadow: -6px 6px 0 var(--color-text);
}
/* Lighting is inverted — it is the lights-out node, and the map says so */
.node--inv {
  background: var(--color-text);
  border-color: var(--color-text);
  color: var(--color-neutral-100);
}
.node--inv:hover,
.node--inv:focus-visible {
  color: var(--color-neutral-100);
  border-color: var(--color-accent);
  box-shadow: 6px 6px 0 var(--color-accent);
}
.node--inv.node--right:hover,
.node--inv.node--right:focus-visible {
  box-shadow: -6px 6px 0 var(--color-accent);
}

.node__text {
  flex: 1;
  min-width: 0;
}
.node__meta {
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-700);
  margin-bottom: 4px;
}
.node--inv .node__meta {
  color: var(--color-neutral-400);
}
.node__title {
  font-family: var(--font-heading);
  font-weight: 700;
  font-size: 20px;
  letter-spacing: -0.02em;
  line-height: 1.15;
}
.node__arrow {
  color: var(--color-accent);
  font-size: 18px;
}

.annot {
  font-size: 10px;
  letter-spacing: 0.14em;
  line-height: 1.7;
  color: var(--color-neutral-700);
  max-width: 34ch;
  text-transform: uppercase;
  font-family: var(--font-mono);
}
.cell--l .annot {
  text-align: right;
}

.capstone {
  display: flex;
  gap: 40px;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 32px;
  padding: 36px 32px;
  background: var(--color-accent);
  color: #fff;
  transition: background 160ms ease-out;
}
.capstone:hover {
  background: var(--color-accent-600);
  color: #fff;
}
.capstone__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  opacity: 0.85;
  margin-bottom: 16px;
}
.capstone__statement {
  font-family: var(--font-heading);
  font-weight: 800;
  font-size: clamp(28px, 4vw, 44px);
  line-height: 0.98;
  letter-spacing: -0.035em;
}
.capstone__phases {
  display: flex;
  align-items: center;
  gap: 22px;
  flex-wrap: wrap;
}
.capstone__phase {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-left: var(--rule) solid rgba(255, 255, 255, 0.5);
  padding-left: 12px;
}
.capstone__ph-h {
  font-size: 11px;
  letter-spacing: 0.14em;
  opacity: 0.8;
}
.capstone__ph-t {
  font-size: 14px;
  font-weight: 600;
}
.capstone__arrow {
  font-size: 22px;
}

/* Under 940 the alternating spine collapses to a single left spine, and both side
   cells stack into column 2 so reading order stays top-to-bottom. */
@media (max-width: 940px) {
  .row {
    grid-template-columns: 40px 1fr;
    min-height: 0;
  }
  .cell--spine {
    grid-column: 1;
    grid-row: 1 / span 2;
  }
  .cell--l {
    grid-column: 2;
    grid-row: 1;
    justify-content: flex-start;
    padding: 8px 0;
  }
  .cell--r {
    grid-column: 2;
    grid-row: 2;
    justify-content: flex-start;
    padding: 8px 0;
  }
  .spine__arm {
    display: none;
  }
  .node {
    min-width: 0;
    width: 100%;
  }
  .node:hover,
  .node:focus-visible,
  .node--right:hover,
  .node--right:focus-visible {
    transform: translate(4px, -4px);
    box-shadow: -6px 6px 0 var(--color-text);
  }
  .cell--l .annot {
    text-align: left;
  }
  .capstone {
    padding: 24px 20px;
  }
}
</style>
