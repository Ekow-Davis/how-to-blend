<template>
  <section class="nf pad">
    <div class="mono nf__code">404</div>
    <h1 class="nf__title">Nothing here</h1>
    <p class="nf__body">
      That route is not on the map. Three route levels is the cap on this site — a
      fourth would be a maze.
    </p>
    <RouterLink to="/roadmap" class="nf__cta">Open the roadmap →</RouterLink>
  </section>
</template>

<style scoped>
.nf {
  padding-top: 96px;
  padding-bottom: 120px;
  max-width: 60ch;
}
.nf__code {
  font-size: 12px;
  letter-spacing: 0.22em;
  color: var(--color-accent-700);
  margin-bottom: 18px;
}
.nf__title {
  font-size: clamp(40px, 8vw, 88px);
  letter-spacing: -0.04em;
  margin-bottom: 18px;
}
.nf__body {
  font-size: 18px;
  line-height: 1.5;
  margin-bottom: 28px;
}
.nf__cta {
  display: inline-flex;
  font-family: var(--font-heading);
  font-weight: 800;
  font-size: 14px;
  padding: 12px 18px;
  background: var(--color-accent);
  color: var(--color-bg);
}
.nf__cta:hover {
  background: var(--color-accent-600);
  color: var(--color-bg);
}
</style>
