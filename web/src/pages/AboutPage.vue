<script setup lang="ts">
import { HOURS_LABEL, TOTAL_LESSONS, TOTAL_TASKS, MAP_DOMAINS } from "@/content/generated";
</script>

<template>
  <div>
    <section class="head pad plate-grain">
      <div class="mono head__eyebrow">What this is</div>
      <h1 class="head__title">About</h1>
      <p class="head__lede">
        The Daily Blend is a learning roadmap for Blender, modelled structurally on
        roadmap.sh: a main map of large domains, where each domain opens into its own
        sub-map rather than exploding the main view. The thesis is in the name —
        daily practice, tracked.
      </p>
    </section>

    <hr class="rule" />

    <section class="cols pad">
      <div class="col">
        <h2 class="col__head">What it does</h2>
        <p>
          <strong>Sequencing</strong> — what to learn, in what order, and why. Every
          edge is an argument you can check.
        </p>
        <p>
          <strong>Proof</strong> — tasks that verify you actually learned it, graded
          easy / medium / hard, with a diagnostic naming the gap each stall implies.
        </p>
        <p>
          <strong>Momentum</strong> — {{ MAP_DOMAINS.length }} domains,
          {{ TOTAL_LESSONS }} lessons and {{ TOTAL_TASKS }} graded tasks across
          {{ HOURS_LABEL }} hours, checked off as you go.
        </p>
      </div>

      <div class="col">
        <h2 class="col__head">What it is not</h2>
        <p>
          <strong>Not a video host.</strong> It links out to the best free tutorials
          that exist and hosts none of them.
        </p>
        <p>
          <strong>Not a social network.</strong> No public profiles, no leaderboards,
          no follower graph.
        </p>
        <p>
          <strong>Not Blender in a browser.</strong> Blender is a native compiled
          application with no web build. Nothing here simulates it — the interactive
          demos teach one specific idea each, using canvas and WebGL.
        </p>
      </div>
    </section>

    <hr class="rule" />

    <section class="pol pad">
      <h2 class="pol__head">Asset licensing</h2>
      <p class="pol__lede">
        No third-party image, model or HDRI goes on this site without a recorded
        licence or written permission. Every referenced image has an entry in
        <code>content/assets.yaml</code>, and the build fails without one.
      </p>

      <table class="tbl">
        <caption class="sr-only">Approved asset sources and their attribution requirements</caption>
        <thead>
          <tr>
            <th scope="col">Source</th>
            <th scope="col">Licence</th>
            <th scope="col">Attribution</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Poly Haven</td>
            <td>CC0</td>
            <td>Not required — given anyway</td>
          </tr>
          <tr>
            <td>ambientCG</td>
            <td>CC0</td>
            <td>Not required</td>
          </tr>
          <tr>
            <td>Blender Foundation open movies</td>
            <td>CC-BY</td>
            <td><strong>Required</strong></td>
          </tr>
          <tr>
            <td>Blender demo files &amp; splash scenes</td>
            <td>Per file — check each</td>
            <td>Usually required</td>
          </tr>
          <tr>
            <td>The owner's own renders</td>
            <td>Owned</td>
            <td>n/a</td>
          </tr>
        </tbody>
      </table>

      <div class="pol__rule">
        <h3 class="pol__sub">Credit is not permission</h3>
        <p>
          A link and a tag are good etiquette and legally irrelevant on their own.
          Featuring someone's work means asking explicitly in writing, naming the
          scope, saving the reply, re-hosting the file rather than hotlinking, and
          honouring any takedown immediately and without argument — prior permission
          or not. And original work only: if a render is fan art of a copyrighted
          character, the artist cannot grant rights they do not hold.
        </p>
      </div>

      <div class="pol__now">
        <div class="mono pol__kicker">Current state</div>
        <p>
          The background plates on this site are procedural SVG authored for the
          project, so they carry no third-party licence at all. Every image slot is
          empty and labelled, waiting on the owner's own renders — the site is meant
          to become a visible record of the learning it describes.
        </p>
      </div>
    </section>

    <hr class="rule" />

    <section class="a11y pad">
      <h2 class="pol__head">Accessibility</h2>
      <ul class="a11y__list">
        <li><code>prefers-reduced-motion</code> skips every effect entirely — the static state, not a reduced one.</li>
        <li>Every interactive control is keyboard-reachable with a visible focus ring. The torch effect never traps focus.</li>
        <li>Every concept demo carries a text caption stating its takeaway, so the lesson survives without the interaction.</li>
        <li>All 3D has a static fallback, and Save-Data skips it.</li>
        <li>Roadmap content is real text in real headings, with alt text on every image.</li>
      </ul>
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

.cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px;
  padding-top: 44px;
  padding-bottom: 44px;
}
.col__head {
  font-size: 26px;
  letter-spacing: -0.02em;
  margin-bottom: 16px;
}
.col p {
  font-size: 15px;
  line-height: 1.5;
  margin-bottom: 12px;
  max-width: 52ch;
  color: var(--color-neutral-900);
}

.pol {
  padding-top: 44px;
  padding-bottom: 44px;
}
.pol__head {
  font-size: clamp(28px, 4vw, 40px);
  letter-spacing: -0.03em;
  margin-bottom: 16px;
}
.pol__lede {
  font-size: 16px;
  line-height: 1.5;
  max-width: 66ch;
  margin-bottom: 28px;
}
.pol__lede code,
.a11y__list code {
  font-family: var(--font-mono);
  font-size: 13px;
}
.tbl {
  width: 100%;
  max-width: 780px;
  border-collapse: collapse;
  font-size: 14px;
  margin-bottom: 32px;
}
.tbl th {
  text-align: left;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-neutral-700);
  padding: 10px 12px 10px 0;
  border-bottom: var(--rule) solid var(--color-text);
}
.tbl td {
  padding: 12px 12px 12px 0;
  border-bottom: var(--rule) solid var(--color-neutral-300);
}
.pol__rule {
  border-left: var(--rule) solid var(--color-accent);
  padding-left: 20px;
  max-width: 66ch;
  margin-bottom: 28px;
}
.pol__sub {
  font-size: 20px;
  letter-spacing: -0.02em;
  margin-bottom: 10px;
}
.pol__rule p,
.pol__now p {
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-neutral-900);
}
.pol__now {
  border: var(--rule) solid var(--color-text);
  padding: 20px;
  max-width: 66ch;
}
.pol__kicker {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 10px;
}

.a11y {
  padding-top: 44px;
  padding-bottom: 64px;
}
.a11y__list {
  margin: 16px 0 0;
  padding-left: 18px;
  max-width: 70ch;
}
.a11y__list li {
  font-size: 15px;
  line-height: 1.5;
  margin-bottom: 8px;
  color: var(--color-neutral-900);
}

@media (max-width: 940px) {
  .cols {
    grid-template-columns: 1fr;
    gap: 32px;
  }
}
</style>
