<script setup lang="ts">
const GUIDANCE = [
  {
    title: "Default to Eevee",
    body: `Treat Cycles as a final-frame tool rather than a working one. Eevee is the
      only engine that stays responsive while you work, and for most stylised or
      non-reflective scenes the difference from a physically correct render is
      invisible anyway.`
  },
  {
    title: "Cycles on CPU can beat GPU",
    body: `When a scene exceeds your card's VRAM, GPU rendering does not slow down
      gracefully — it fails outright or crashes Blender. CPU rendering falls back to
      ordinary system RAM, which is usually far more plentiful, so a scene that will
      not touch the GPU will often still render on the CPU. Slowly, but it finishes.`
  },
  {
    title: "Keep texture resolutions proportionate",
    body: `A 4K map on a hero object the camera sits inches from is earned detail. The
      same map on a background prop thirty units away is VRAM spent on pixels nobody
      will ever resolve. Downscale aggressively for anything not in clear focus.`
  },
  {
    title: "Use the Simplify panel",
    body: `Cap viewport subdivision separately from render subdivision. Turning the
      viewport value down does not touch final quality at all — it just stops the
      machine computing detail that is invisible while you orbit.`
  },
  {
    title: "Render animations as image sequences",
    body: `Not straight to video. A crash on frame 340 then costs frame 340, rather
      than the two hours of rendering that came before it. Domain 10.4 is where those
      frames get assembled back into a file.`
  },
  {
    title: "Expect smoke and fire to hurt",
    body: `Volumetric simulation is by a wide margin the most resource-intensive thing
      in this roadmap. Under 4 GB VRAM it is likely to be genuinely painful — simulate
      at low resolution to establish the behaviour, and raise it only if the hardware
      allows.`
  }
];
</script>

<template>
  <div>
    <section class="head pad plate-grain">
      <div class="mono head__eyebrow">Honest expectations</div>
      <h1 class="head__title">Hardware</h1>
      <p class="head__lede">
        Blender's stated minimum is broadly a 4-core CPU, 8 GB of RAM, and a GPU with
        2 GB of VRAM and OpenGL 4.3 — with 8 GB of VRAM recommended for comfortable
        Cycles work. Most people learning on a laptop are under that recommendation,
        and that is workable. What follows is what actually changes.
      </p>
    </section>

    <hr class="rule" />

    <section class="grid pad">
      <article v-for="(g, i) in GUIDANCE" :key="g.title" class="card">
        <div class="mono card__num">{{ String(i + 1).padStart(2, "0") }}</div>
        <h2 class="card__title">{{ g.title }}</h2>
        <p class="card__body">{{ g.body }}</p>
      </article>
    </section>

    <section class="note pad">
      <div class="note__inner">
        <p>
          The one thing worth internalising: on a low-VRAM machine, knowing the
          GPU/CPU distinction is the difference between concluding
          <em>"Blender doesn't work for me"</em> and correctly diagnosing
          <em>"this specific scene needs CPU today"</em>. The first conclusion ends the
          hobby. The second is a Tuesday.
        </p>
        <RouterLink to="/roadmap/rendering" class="cta">Rendering &amp; optimisation →</RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.head {
  padding-top: 64px;
  padding-bottom: 48px;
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
  font-size: clamp(40px, 8vw, 88px);
  letter-spacing: -0.04em;
  margin-bottom: 22px;
}
.head__lede {
  max-width: 64ch;
  font-size: clamp(16px, 2vw, 20px);
  line-height: 1.5;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0;
  padding-top: 0;
}
.card {
  padding: 28px 32px 28px 0;
  border-bottom: var(--rule) solid var(--color-text);
}
.card:nth-child(odd) {
  border-right: var(--rule) solid var(--color-text);
  padding-right: 32px;
}
.card:nth-child(even) {
  padding-left: 32px;
}
.card__num {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-accent-700);
  margin-bottom: 10px;
}
.card__title {
  font-size: 22px;
  letter-spacing: -0.02em;
  margin-bottom: 10px;
}
.card__body {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-900);
  max-width: 52ch;
}

.note {
  padding-top: 44px;
  padding-bottom: 64px;
}
.note__inner {
  border-left: var(--rule) solid var(--color-accent);
  padding-left: 20px;
  max-width: 62ch;
}
.note__inner p {
  font-size: clamp(16px, 2vw, 20px);
  line-height: 1.5;
  margin-bottom: 20px;
}
.cta {
  display: inline-flex;
  font-family: var(--font-heading);
  font-weight: 800;
  font-size: 14px;
  padding: 12px 18px;
  background: var(--color-accent);
  color: var(--color-bg);
}
.cta:hover {
  background: var(--color-accent-600);
  color: var(--color-bg);
}

@media (max-width: 940px) {
  .grid {
    grid-template-columns: 1fr;
  }
  .card,
  .card:nth-child(odd),
  .card:nth-child(even) {
    border-right: 0;
    padding: 24px 0;
  }
}
</style>
