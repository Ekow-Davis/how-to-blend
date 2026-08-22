<script setup lang="ts">
/**
 * What Blender is, and what this site was built with.
 *
 * The route existed with hardware guidance on it and nothing linking to it. It
 * now opens with an answer to "what is Blender?" — which a roadmap about
 * learning Blender should probably contain somewhere — and closes with a
 * colophon, because a site whose whole argument is "here is how the work gets
 * made" should be willing to say how it was itself made.
 */

const ABOUT_BLENDER = [
  {
    q: "What Blender actually is",
    a: `A free and open-source 3D creation suite covering the entire pipeline —
      modelling, sculpting, texturing, rigging, animation, simulation, rendering,
      compositing, video editing and motion tracking. Most studios assemble that
      pipeline from several expensive specialised applications. Blender does all of
      it in one program, on Windows, macOS and Linux, for nothing.`
  },
  {
    q: "Why free doesn't mean limited",
    a: `It is developed by the Blender Foundation, a Dutch non-profit, funded by
      donations and corporate sponsorship rather than licence fees. It is released
      under the GPL, which means it cannot be bought and shut down. It has been used
      on feature films, television, commercials and games, and the work you make with
      it is unambiguously yours — there is no commercial tier and no royalty.`
  },
  {
    q: "What it competes with",
    a: `Roughly: Maya and 3ds Max for modelling and animation, ZBrush for sculpting,
      Substance Painter for texturing, Nuke or After Effects for compositing.
      Blender is not the strongest tool in every one of those categories. It is
      strong enough in all of them that one person can take a project from an empty
      scene to a finished video without leaving it, which is the thing this roadmap
      is built around.`
  },
  {
    q: "The version treadmill",
    a: `Blender releases often, and the interface moves between major versions. That
      is the single most common reason a beginner concludes they are following a
      tutorial wrong — the panel genuinely is somewhere else. Pick a version, ideally
      an LTS release, and stay on it for the duration of this roadmap. Domain 01.1
      covers this properly.`
  }
];

const COLOPHON = [
  {
    label: "Framework",
    value: "Vue 3 + Vite",
    note: `Client-rendered single page app, TypeScript throughout. Roughly 62 KB
      gzipped on first load.`
  },
  {
    label: "Content",
    value: "YAML → typed modules",
    note: `Every domain, topic and lesson lives in a YAML file under /content. A build
      step validates it against a JSON schema and generates typed TypeScript, so a
      content edit never requires touching a component. The build fails on a
      duplicate id, a dangling prerequisite, a cycle in the prerequisite graph, or a
      lesson that is only half explained.`
  },
  {
    label: "3D",
    value: "three.js",
    note: `The hero object and three of the domain demos. It is reachable only through
      dynamic imports, so it loads in its own chunk on the pages that need it and
      never in the initial bundle.`
  },
  {
    label: "Other demos",
    value: "Canvas 2D",
    note: `Hand-written, no library. Anything that has to reach a finished state runs
      on a timer with wall-clock timing rather than requestAnimationFrame, which is
      throttled in a background tab — a simulation that never settles because you
      switched tabs is a bug people report as "it's broken".`
  },
  {
    label: "Type",
    value: "Bricolage Grotesque, Archivo, Caveat",
    note: `A variable grotesque with deliberately uneven widths for display, a quiet
      workhorse for body text, and a handwriting face used only for margin notes.
      IBM Plex Mono carries anything that reads as data.`
  },
  {
    label: "Backend",
    value: "Hono + Postgres + Resend",
    note: `A small service handling exactly two things the browser cannot: practice
      reminder emails and artwork submissions. Progress and streaks stay in your own
      browser — the server never sees them.`
  },
  {
    label: "Artwork",
    value: "Authored SVG, CC0 where sourced",
    note: `The background plates and the hero poster were drawn for this project.
      Anything third-party is recorded in content/assets.yaml with its licence
      before it is allowed to appear.`
  }
];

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
    <section class="head pad">
      <div class="mono head__eyebrow">Blender, hardware, and this site</div>
      <h1 class="head__title">About <span class="marked">the tool</span></h1>
      <p class="head__lede">
        A short answer to what Blender is and what it costs you to run — followed by
        an account of how this site itself was built, since a roadmap about making
        things should be willing to show its own working.
      </p>
    </section>

    <hr class="rule" />

    <!-- WHAT BLENDER IS -->
    <section class="qa pad">
      <div class="qa__head">
        <div class="mono qa__kicker">The software</div>
        <h2 class="qa__title">What you are learning</h2>
      </div>
      <div class="qa__grid">
        <article v-for="b in ABOUT_BLENDER" :key="b.q" class="qa__item">
          <h3 class="qa__q">{{ b.q }}</h3>
          <p class="qa__a">{{ b.a }}</p>
        </article>
      </div>
      <p class="annot qa__note">free, open source, and genuinely yours</p>
    </section>

    <hr class="rule" />

    <section class="head head--sub pad">
      <div class="mono head__eyebrow">Honest expectations</div>
      <h2 class="head__title head__title--sub">Hardware</h2>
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

    <hr class="rule" />

    <!-- COLOPHON -->
    <section class="colo pad">
      <div class="colo__head">
        <div class="mono colo__kicker">Colophon</div>
        <h2 class="colo__title">How this site was built</h2>
        <p class="colo__lede">
          No Blender was involved in making it, which feels worth admitting on a
          Blender site. It is a web app — but the same argument the roadmap makes
          about sequencing and proof applies to building software, so here is what
          it runs on.
        </p>
      </div>

      <dl class="colo__list">
        <div v-for="c in COLOPHON" :key="c.label" class="colo__row">
          <dt class="colo__term">
            <span class="mono colo__label">{{ c.label }}</span>
            <span class="colo__value">{{ c.value }}</span>
          </dt>
          <dd class="colo__note">{{ c.note }}</dd>
        </div>
      </dl>

      <p class="colo__foot">
        The one deliberate constraint: the roadmap has to work with the network off.
        Progress, streaks and every lesson are local — the server exists only for
        email, and if it is down nothing about learning Blender here stops working.
      </p>
    </section>
  </div>
</template>

<style scoped>
.head {
  padding-top: 64px;
  padding-bottom: 48px;
}
.head--sub {
  padding-top: 48px;
}
.head__title--sub {
  font-size: clamp(26px, 4vw, 40px);
}

/* what Blender is */
.qa {
  padding-top: 46px;
  padding-bottom: 46px;
  position: relative;
}
.qa__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-accent-700);
  margin-bottom: 10px;
}
.qa__title {
  font-size: clamp(24px, 3.4vw, 34px);
  letter-spacing: -0.02em;
  margin-bottom: 28px;
}
.qa__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 26px;
}
.qa__item {
  padding: 22px 22px 24px;
  background: var(--paper-light);
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  box-shadow: var(--lift-1);
}
.qa__item:nth-child(1) { transform: rotate(var(--tilt-a)); }
.qa__item:nth-child(2) { transform: rotate(var(--tilt-c)); }
.qa__item:nth-child(3) { transform: rotate(var(--tilt-b)); }
.qa__item:nth-child(4) { transform: rotate(var(--tilt-d)); }
.qa__q {
  font-size: 18px;
  margin-bottom: 10px;
}
.qa__a {
  font-size: 14.5px;
  line-height: 1.6;
  color: var(--color-neutral-900);
}
.qa__note {
  margin-top: 22px;
  font-size: 21px;
}

/* colophon */
.colo {
  padding-top: 50px;
  padding-bottom: 60px;
}
.colo__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--blue-deep);
  margin-bottom: 10px;
}
.colo__title {
  font-size: clamp(26px, 4vw, 38px);
  letter-spacing: -0.03em;
  margin-bottom: 14px;
}
.colo__lede {
  font-size: 15px;
  line-height: 1.6;
  color: var(--color-neutral-800);
  max-width: 62ch;
  margin-bottom: 32px;
}
.colo__list {
  margin: 0;
  border-top: var(--rule) solid var(--color-text);
}
.colo__row {
  display: grid;
  grid-template-columns: minmax(0, 280px) minmax(0, 1fr);
  gap: 28px;
  padding: 18px 0;
  border-bottom: var(--rule) solid var(--color-neutral-300);
}
.colo__term {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.colo__label {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-600);
}
.colo__value {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 17px;
  letter-spacing: -0.01em;
}
.colo__note {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--color-neutral-800);
}
.colo__foot {
  margin-top: 28px;
  padding: 18px 20px;
  background: var(--color-accent-100);
  border-left: var(--rule-hand) solid var(--color-accent);
  font-size: 14.5px;
  line-height: 1.6;
  max-width: 72ch;
}

@media (max-width: 860px) {
  .qa__grid {
    grid-template-columns: 1fr;
  }
  .qa__item {
    transform: none;
  }
  .colo__row {
    grid-template-columns: 1fr;
    gap: 8px;
  }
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
