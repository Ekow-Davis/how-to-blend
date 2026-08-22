<script setup lang="ts">
import { MAP_DOMAINS } from "@/content/generated";

const essential = MAP_DOMAINS.filter((d) => d.tag === "essential").length;
const recommended = MAP_DOMAINS.filter((d) => d.tag === "recommended").length;

const CORRECTIONS = [
  {
    from: "Sculpting",
    to: "Rigging",
    title: "Rigging does not need sculpting",
    body: `What rigging actually needs is clean topology — concentric edge loops at
      every joint that will bend. That comes from Modeling 02.4, not from sculpt
      mode. Sculpting is a branch that sits behind its own retopology step, and a
      learner who only wants environments or hard-surface work can skip it entirely
      and lose nothing on the main path.`
  },
  {
    from: "Rendering",
    to: "Animation",
    title: "Rendering does not block animation",
    body: `Animation is judged in the viewport, at grey-clay quality, at playback
      speed. Every one of the twelve principles can be learned without producing a
      single finished frame. Rendering blocks delivering animation, not learning it
      — and gating one behind the other is why most beginners never animate anything.`
  }
];
</script>

<template>
  <div>
    <section class="head pad plate-grain">
      <div class="mono head__eyebrow">How this roadmap is built</div>
      <h1 class="head__title">Why this order</h1>
      <p class="head__lede">
        The order is an argument, not a convention. Each edge below claims that one
        thing genuinely cannot be done before another — which makes it falsifiable.
        If an edge is wrong, it should be cut, and two conventional ones already have
        been.
      </p>
    </section>

    <hr class="rule" />

    <!-- hard vs soft -->
    <section class="edges">
      <div class="edges__cell">
        <div class="edges__spec">
          <span class="spec spec--hard" aria-hidden="true"></span>
          <span class="mono edges__label">Hard edge</span>
        </div>
        <h3 class="edges__title">A blocker</h3>
        <p class="edges__body">
          Genuinely impossible before its prerequisite. Topology before rigging is the
          clearest case: without joint loops the mesh collapses when posed, and it
          cannot be corrected later without remodelling. The map marks a hard-blocked
          node as locked-but-viewable and says what is missing.
        </p>
      </div>
      <div class="edges__cell">
        <div class="edges__spec">
          <span class="spec spec--soft" aria-hidden="true"></span>
          <span class="mono edges__label">Soft edge</span>
        </div>
        <h3 class="edges__title">Advice</h3>
        <p class="edges__body">
          Works without it, better with it. Materials before lighting is a soft edge:
          you can light a scene of grey defaults perfectly well and learn everything
          the domain teaches. The map shows an advisory note. It never blocks.
        </p>
      </div>
    </section>

    <hr class="rule" />

    <!-- the two corrections -->
    <section class="corr pad">
      <h2 class="corr__head">Two corrections this roadmap makes</h2>
      <div class="corr__grid">
        <article v-for="c in CORRECTIONS" :key="c.title" class="corr__card">
          <div class="corr__cut" aria-hidden="true">
            <span class="mono corr__chip">{{ c.from }}</span>
            <span class="corr__arrow">
              <span class="corr__strike"></span>
              →
            </span>
            <span class="mono corr__chip">{{ c.to }}</span>
          </div>
          <p class="sr-only">{{ c.from }} is not a prerequisite for {{ c.to }}.</p>
          <h3 class="corr__title">{{ c.title }}</h3>
          <p class="corr__body">{{ c.body }}</p>
        </article>
      </div>
    </section>

    <hr class="rule" />

    <!-- three tags -->
    <section class="tags pad">
      <h2 class="tags__head">Every domain is one of three things</h2>
      <div class="tags__box">
        <div class="tags__cell">
          <div class="mono tags__label tags__label--essential">Essential</div>
          <p class="tags__body">
            The capstone is impossible without it. Skip it and you are blocked, not
            merely slower. <strong>{{ essential }} domains.</strong>
          </p>
        </div>
        <div class="tags__cell">
          <div class="mono tags__label">Recommended</div>
          <p class="tags__body">
            Improves quality or speed; skipping still gets you there, with a narrower
            range of work available. <strong>{{ recommended }} domains.</strong>
          </p>
        </div>
        <div class="tags__cell">
          <div class="mono tags__label tags__label--cond">Conditional</div>
          <p class="tags__body">
            Essential only if you took a particular branch, and the branch is stated
            on the node. <strong>Marked at topic level only.</strong>
          </p>
        </div>
      </div>
      <p class="tags__rule">
        The rule is applied mechanically, not by vibes: if a node is tagged essential,
        it must be demonstrably required by the capstone.
      </p>
    </section>

    <!-- consequence -->
    <section class="conseq pad">
      <div class="conseq__inner">
        <p class="conseq__line">
          Because those two edges come out, object animation is reachable in
          <strong>week three</strong> — not month four. Keyframing a bouncing ball
          needs a mesh and nothing else.
        </p>
        <RouterLink to="/roadmap" class="conseq__cta">See it on the map →</RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.head {
  padding-top: 64px;
  padding-bottom: 52px;
  background-color: var(--color-bg);
  background-blend-mode: multiply;
}
.head__eyebrow {
  font-size: 12px;
  letter-spacing: 0.22em;
  color: var(--color-accent-700);
  margin-bottom: 20px;
}
.head__title {
  font-size: clamp(40px, 8vw, 104px);
  letter-spacing: -0.04em;
  max-width: 14ch;
  margin-bottom: 24px;
}
.head__lede {
  max-width: 62ch;
  font-size: clamp(16px, 2vw, 21px);
  line-height: 1.5;
}

.edges {
  display: grid;
  grid-template-columns: 1fr 1fr;
}
.edges__cell {
  padding: 40px;
  border-right: var(--rule) solid var(--color-text);
}
.edges__cell:last-child {
  border-right: 0;
}
.edges__spec {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}
.spec {
  width: 56px;
  flex: none;
}
.spec--hard {
  border-top: var(--rule) solid var(--color-text);
}
.spec--soft {
  border-top: var(--rule) dashed var(--color-neutral-600);
}
.edges__label {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-700);
}
.edges__title {
  font-size: 24px;
  letter-spacing: -0.02em;
  margin-bottom: 12px;
}
.edges__body {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-900);
  max-width: 52ch;
}

.corr {
  padding-top: 52px;
  padding-bottom: 52px;
}
.corr__head {
  font-size: clamp(28px, 4vw, 40px);
  letter-spacing: -0.03em;
  margin-bottom: 32px;
}
.corr__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}
.corr__card {
  border: var(--rule) solid var(--color-text);
  padding: 28px;
}
.corr__cut {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 22px;
  flex-wrap: wrap;
}
.corr__chip {
  font-size: 11px;
  letter-spacing: 0.16em;
  border: var(--rule) solid var(--color-text);
  padding: 5px 10px;
}
.corr__arrow {
  position: relative;
  color: var(--color-accent);
  font-size: 20px;
  line-height: 1;
  padding: 0 6px;
}
/* the rejected dependency, struck through at -24° */
.corr__strike {
  position: absolute;
  left: -4px;
  right: -4px;
  top: 50%;
  height: var(--rule);
  background: var(--color-accent);
  transform: rotate(-24deg);
}
.corr__title {
  font-size: 22px;
  letter-spacing: -0.02em;
  margin-bottom: 12px;
}
.corr__body {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-900);
}

.tags {
  padding-bottom: 52px;
}
.tags__head {
  font-size: clamp(28px, 4vw, 40px);
  letter-spacing: -0.03em;
  margin-bottom: 28px;
}
.tags__box {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border: var(--rule) solid var(--color-text);
}
.tags__cell {
  padding: 26px;
  border-right: var(--rule) solid var(--color-text);
}
.tags__cell:last-child {
  border-right: 0;
}
.tags__label {
  font-size: 11px;
  letter-spacing: 0.2em;
  margin-bottom: 12px;
  color: var(--color-neutral-700);
}
.tags__label--essential {
  color: var(--color-accent-700);
}
.tags__label--cond {
  color: var(--color-neutral-800);
}
.tags__body {
  font-size: 14px;
  line-height: 1.5;
  color: var(--color-neutral-900);
}
.tags__rule {
  margin-top: 20px;
  font-size: 14px;
  color: var(--color-neutral-800);
  max-width: 68ch;
}

.conseq {
  padding-bottom: 64px;
}
.conseq__inner {
  border-left: var(--rule) solid var(--color-accent);
  padding-left: 20px;
}
.conseq__line {
  font-size: clamp(18px, 2.4vw, 24px);
  line-height: 1.4;
  max-width: 48ch;
  margin-bottom: 20px;
}
.conseq__cta {
  display: inline-flex;
  font-family: var(--font-heading);
  font-weight: 800;
  font-size: 14px;
  padding: 12px 18px;
  background: var(--color-accent);
  color: var(--color-bg);
}
.conseq__cta:hover {
  background: var(--color-accent-600);
  color: var(--color-bg);
}

@media (max-width: 940px) {
  .edges,
  .corr__grid,
  .tags__box {
    grid-template-columns: 1fr;
  }
  .edges__cell,
  .tags__cell {
    border-right: 0;
    border-bottom: var(--rule) solid var(--color-text);
    padding: 24px 20px;
  }
  .edges__cell:last-child,
  .tags__cell:last-child {
    border-bottom: 0;
  }
}
</style>
