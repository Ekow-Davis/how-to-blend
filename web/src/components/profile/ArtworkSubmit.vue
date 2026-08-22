<script setup lang="ts">
/**
 * Artwork donation. Someone offers a render to fill one of the gallery slots.
 *
 * Two things this form does that a simpler one would not:
 *
 * 1. It takes a URL, not an upload. Accepting uploads means storage, virus
 *    scanning, image processing and a moderation queue for binary content —
 *    a large amount of surface for a feature whose whole job is "let someone
 *    offer a picture". A link to where they already host it is enough.
 *
 * 2. Licence is a required choice, not a checkbox in the small print. Every
 *    image on the site needs an `assets.yaml` entry naming its licence before
 *    it can render, so collecting it at submission is the only point where
 *    asking is cheap.
 */
import { ref, computed } from "vue";
import { useProfile } from "@/composables/useProfile";
import { submitArtwork, type ArtworkInput } from "@/lib/api";
import { MAP_DOMAINS } from "@/content/generated";

const { profile } = useProfile();

const form = ref<Omit<ArtworkInput, "email">>({
  artistName: "",
  title: "",
  imageUrl: "",
  description: "",
  domainSlug: "",
  licence: "cc-by",
  confirmsOwnWork: false
});

const busy = ref(false);
const result = ref<{ ok: boolean; message: string } | null>(null);

const LICENCES = [
  {
    value: "cc-by" as const,
    label: "CC BY",
    note: "Anyone may reuse it with credit to you."
  },
  {
    value: "cc0" as const,
    label: "CC0",
    note: "You place it in the public domain. Credit still shown here."
  },
  {
    value: "permission-site-only" as const,
    label: "This site only",
    note: "Used here with your permission, nowhere else."
  }
];

const emailOk = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim()));
const urlOk = computed(() => /^https:\/\/\S+\.\S+/.test(form.value.imageUrl.trim()));
const ready = computed(
  () =>
    emailOk.value &&
    urlOk.value &&
    form.value.artistName.trim().length > 0 &&
    form.value.title.trim().length > 0 &&
    form.value.confirmsOwnWork
);

async function send(): Promise<void> {
  if (!ready.value || busy.value) return;
  busy.value = true;
  result.value = null;
  const res = await submitArtwork({
    ...form.value,
    artistName: form.value.artistName.trim(),
    title: form.value.title.trim(),
    imageUrl: form.value.imageUrl.trim(),
    description: form.value.description?.trim() || undefined,
    domainSlug: form.value.domainSlug || undefined,
    email: profile.email.trim()
  });
  result.value = res;
  if (res.ok) {
    form.value.title = "";
    form.value.imageUrl = "";
    form.value.description = "";
    form.value.confirmsOwnWork = false;
  }
  busy.value = false;
}
</script>

<template>
  <section class="art sheet-card">
    <div class="mono art__kicker">Donate a render</div>
    <h3 class="art__title">Put your work on the roadmap</h3>
    <p class="art__lede">
      The gallery slots throughout the site are empty on purpose — they fill with
      work made by people following the roadmap. If you've made something you're
      pleased with, offer it here. Nothing is published without a reply from you
      first.
    </p>

    <div class="row">
      <div class="field">
        <label class="mono field__label" for="art-name">Your name, as it should appear</label>
        <input id="art-name" v-model="form.artistName" type="text" class="input" />
      </div>
      <div class="field">
        <label class="mono field__label" for="art-email">Your email</label>
        <input id="art-email" v-model="profile.email" type="email" class="input" />
      </div>
    </div>

    <div class="field">
      <label class="mono field__label" for="art-title">Title of the piece</label>
      <input id="art-title" v-model="form.title" type="text" class="input" />
    </div>

    <div class="field">
      <label class="mono field__label" for="art-url">Link to the image</label>
      <input
        id="art-url"
        v-model="form.imageUrl"
        type="url"
        placeholder="https://…"
        class="input"
      />
      <p class="hint">
        Anywhere you already host it — ArtStation, a Drive link, your own site. Must
        start with https.
      </p>
    </div>

    <div class="row">
      <div class="field">
        <label class="mono field__label" for="art-domain">Which domain did it come out of?</label>
        <select id="art-domain" v-model="form.domainSlug" class="input">
          <option value="">Not sure / none</option>
          <option v-for="d in MAP_DOMAINS" :key="d.slug" :value="d.slug">
            {{ d.id }} — {{ d.title }}
          </option>
        </select>
      </div>
      <div class="field">
        <label class="mono field__label" for="art-desc">Anything to say about it</label>
        <input id="art-desc" v-model="form.description" type="text" class="input" />
      </div>
    </div>

    <fieldset class="field">
      <legend class="mono field__label">How may it be used?</legend>
      <div class="lic">
        <label
          v-for="l in LICENCES"
          :key="l.value"
          class="lic__opt"
          :class="{ 'lic__opt--on': form.licence === l.value }"
        >
          <input v-model="form.licence" type="radio" :value="l.value" name="licence" class="lic__input" />
          <span class="lic__label">{{ l.label }}</span>
          <span class="lic__note">{{ l.note }}</span>
        </label>
      </div>
    </fieldset>

    <label class="own">
      <input v-model="form.confirmsOwnWork" type="checkbox" class="own__box" />
      <span>
        This is my own work, and any third-party assets in it (HDRIs, textures,
        base meshes) permit this use.
      </span>
    </label>

    <div class="art__actions">
      <button type="button" class="btn" :disabled="!ready || busy" @click="send">
        {{ busy ? "Sending…" : "Offer this piece" }}
      </button>
      <span v-if="!ready" class="mono art__gate">
        Name, email, title, a https link and the confirmation are all needed.
      </span>
    </div>

    <p v-if="result" class="note" :class="result.ok ? 'note--ok' : 'note--bad'">
      {{ result.message }}
    </p>
  </section>
</template>

<style scoped>
.art {
  padding: 26px 26px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.art__kicker {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--blue-deep);
}
.art__title {
  font-size: clamp(20px, 2.4vw, 25px);
}
.art__lede {
  font-size: 14.5px;
  line-height: 1.55;
  color: var(--color-neutral-800);
  max-width: 58ch;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
.field__label {
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-700);
  padding: 0;
}
.row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.input {
  font: inherit;
  font-size: 14.5px;
  padding: 10px 12px;
  background: var(--paper);
  color: var(--ink);
  border: var(--rule) solid var(--color-neutral-400);
  border-radius: var(--radius-md);
  width: 100%;
}
.input:focus-visible {
  border-color: var(--color-accent);
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}
.hint {
  font-size: 12px;
  color: var(--color-neutral-700);
}

.lic {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.lic__opt {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 11px 12px;
  background: var(--paper);
  border: var(--rule) solid var(--color-neutral-400);
  border-radius: var(--radius-md);
  cursor: pointer;
}
.lic__opt--on {
  border-color: var(--blue);
  background: color-mix(in srgb, var(--blue) 9%, transparent);
}
.lic__opt:focus-within {
  outline: 2px solid var(--blue);
  outline-offset: 2px;
}
.lic__input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.lic__label {
  font-weight: 600;
  font-size: 14px;
}
.lic__note {
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--color-neutral-700);
}

.own {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 13.5px;
  line-height: 1.5;
  max-width: 62ch;
  cursor: pointer;
}
.own__box {
  margin-top: 3px;
  width: 17px;
  height: 17px;
  accent-color: var(--color-accent);
  flex: none;
}

.art__actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.btn {
  display: inline-flex;
  align-items: center;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 14.5px;
  padding: 12px 20px;
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  box-shadow: var(--lift-1);
  background: var(--blue);
  color: var(--paper-light);
  transition: transform 150ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
}
.btn:hover:not(:disabled) {
  transform: translate(-1px, -2px);
}
.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}
.art__gate {
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--color-neutral-600);
  text-transform: none;
}

.note {
  font-size: 13px;
  line-height: 1.5;
}
.note--ok {
  color: var(--blue-deep);
  font-weight: 600;
}
.note--bad {
  color: var(--alarm);
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  .btn,
  .btn:hover:not(:disabled) {
    transform: none;
  }
}
@media (max-width: 720px) {
  .row,
  .lic {
    grid-template-columns: 1fr;
  }
}
</style>
