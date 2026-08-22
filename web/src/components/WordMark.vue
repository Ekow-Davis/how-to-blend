<script setup lang="ts">
/**
 * The landing wordmark. Two lines: "THE DAILY" drops in letter by letter, then the
 * B walks right-to-left across the tops of L-E-N-D and falls into the slot held
 * open for it. Each stepped-on letter squishes as the foot lands on it — the
 * delays run in reverse order because the B travels leftwards.
 *
 * The B's slot is a real inline-block spacer so the line never reflows; the B is
 * absolutely positioned inside it.
 */
const TOP = "THE DAILY".split("");
const REST = ["L", "E", "N", "D"];
// reverse-order delays: the B lands on D first, then N, E, L
const SQUISH_DELAY: Record<string, string> = {
  L: "3.05s",
  E: "2.85s",
  N: "2.65s",
  D: "2.45s"
};
</script>

<template>
  <div class="mark" aria-label="The Daily Blend">
    <div class="mark__line" aria-hidden="true">
      <span
        v-for="(ch, i) in TOP"
        :key="`t${i}`"
        class="mark__ch"
        :class="{ 'mark__ch--space': ch === ' ' }"
        :style="{ animationDelay: `${0.05 + i * 0.07}s` }"
      >{{ ch === " " ? " " : ch }}</span>
    </div>

    <div class="mark__line mark__line--accent" aria-hidden="true">
      <span class="mark__slot">
        <span class="mark__walker">B</span>
      </span>
      <span
        v-for="ch in REST"
        :key="ch"
        class="mark__ch mark__ch--squish"
        :style="{ animationDelay: SQUISH_DELAY[ch] }"
      >{{ ch }}</span>
    </div>
  </div>
</template>

<style scoped>
.mark {
  font-family: var(--font-heading);
  font-weight: 800;
  /* Sized from a variable so a container can override it. The hero is a two-column
     layout, where a raw vw value overflows the column and collides with whatever is
     beside it — LandingPage sets --wm-size for exactly that reason. */
  font-size: var(--wm-size, clamp(46px, 10.5vw, 164px));
  line-height: 0.86;
  letter-spacing: -0.045em;
  margin: 0 0 30px;
}
.mark__line {
  display: flex;
}
.mark__line--accent {
  color: var(--color-accent);
}
.mark__ch {
  display: inline-block;
  animation: dropIn 620ms cubic-bezier(0.3, 1.4, 0.5, 1) both;
}
.mark__ch--space {
  animation: none;
}
.mark__ch--squish {
  animation: squish 340ms ease-out both;
}

/* the empty slot holds the gap so nothing reflows when the B arrives */
.mark__slot {
  position: relative;
  display: inline-block;
  width: 0.72em;
}
.mark__walker {
  position: absolute;
  left: 0;
  top: 0;
  display: inline-block;
  animation: walkIn 2.5s cubic-bezier(0.35, 0.05, 0.6, 1) 0.85s both;
}

/* Reduced motion: everything is already in place, nothing moves. The B must not
   be left mid-walk, so its transform is cleared rather than paused. */
@media (prefers-reduced-motion: reduce) {
  .mark__walker {
    transform: none;
    opacity: 1;
  }
  .mark__ch {
    opacity: 1;
  }
}
</style>
