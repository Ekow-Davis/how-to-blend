<script setup lang="ts">
import TopNav from "@/components/ui/TopNav.vue";
</script>

<template>
  <div class="shell">
    <TopNav />
    <main id="content">
      <RouterView />
    </main>

    <footer class="foot pad">
      <hr class="rule" />
      <div class="foot__grid">
        <div>
          <div class="mono foot__kicker">The Daily Blend</div>
          <p class="foot__note">
            A sequencing, proof and momentum tool for learning Blender. It hosts no
            video and links out to the best free tutorials that exist.
          </p>
        </div>
        <nav class="foot__links mono" aria-label="Footer">
          <RouterLink to="/roadmap">Roadmap</RouterLink>
          <RouterLink to="/why-this-order">Why this order</RouterLink>
          <RouterLink to="/hardware">About Blender &amp; hardware</RouterLink>
          <RouterLink to="/about">About &amp; licences</RouterLink>
        </nav>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
main {
  flex: 1;
}
.foot {
  margin-top: 80px;
  padding-bottom: 48px;
}
.foot__grid {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 32px;
  padding-top: 28px;
}
.foot__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 10px;
}
.foot__note {
  max-width: 52ch;
  font-size: 14px;
  color: var(--color-neutral-800);
}
.foot__links {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11px;
  letter-spacing: 0.12em;
}
.foot__links a {
  color: var(--color-neutral-800);
}
.foot__links a:hover {
  color: var(--color-accent);
}

@media (max-width: 940px) {
  .foot__grid {
    grid-template-columns: 1fr;
  }
}
</style>
