<script setup lang="ts">
/**
 * Email reminder opt-in.
 *
 * Double opt-in by design: this form only asks the server to send a
 * confirmation mail. Nothing is subscribed until the link in that mail is
 * clicked. It costs one extra step and it is what keeps a practice reminder
 * from becoming something someone else signed you up for.
 */
import { ref, computed } from "vue";
import { useProfile } from "@/composables/useProfile";
import { subscribeReminders, unsubscribeReminders } from "@/lib/api";
import { zoneOptions, offsetMinutes, formatOffset, detectZone } from "@/lib/timezones";

const { profile } = useProfile();

const busy = ref(false);
const result = ref<{ ok: boolean; message: string } | null>(null);

const emailLooksValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim()));

/** Options include the stored zone even if it is not one of the listed ones. */
const zones = computed(() => zoneOptions(profile.timezone));

/** What the reminder time means in plain terms, under the picker. */
const zoneNote = computed(() => {
  const off = offsetMinutes(profile.timezone);
  const detected = detectZone();
  const same = detected === profile.timezone;
  return same
    ? `${formatOffset(off)} — matches this device.`
    : `${formatOffset(off)} — your device says ${detected.replace(/_/g, " ")}.`;
});

function useDeviceZone(): void {
  profile.timezone = detectZone();
}

const CADENCES: { value: "daily" | "weekdays" | "weekly"; label: string; note: string }[] = [
  { value: "daily", label: "Every day", note: "One nudge a day" },
  { value: "weekdays", label: "Weekdays", note: "Monday to Friday only" },
  { value: "weekly", label: "Once a week", note: "A single Sunday summary" }
];

async function subscribe(): Promise<void> {
  if (!emailLooksValid.value || busy.value) return;
  busy.value = true;
  result.value = null;
  const res = await subscribeReminders({
    email: profile.email.trim(),
    displayName: profile.displayName.trim() || undefined,
    timezone: profile.timezone,
    sendAt: profile.sendAt,
    cadence: profile.cadence
  });
  result.value = res;
  busy.value = false;
}

async function unsubscribe(): Promise<void> {
  if (!emailLooksValid.value || busy.value) return;
  busy.value = true;
  result.value = null;
  const res = await unsubscribeReminders(profile.email.trim());
  if (res.ok) profile.subscribed = false;
  result.value = res;
  busy.value = false;
}
</script>

<template>
  <section class="opt sheet-card">
    <div class="mono opt__kicker">Practice reminders</div>
    <h3 class="opt__title">Get a nudge when you haven't practised</h3>
    <p class="opt__lede">
      One short email, sent in your own timezone, only on days you haven't logged
      anything. Every message carries an unsubscribe link, and you can turn it off
      here at any time.
    </p>

    <div class="field">
      <label class="mono field__label" for="rem-email">Email</label>
      <input
        id="rem-email"
        v-model="profile.email"
        type="email"
        inputmode="email"
        autocomplete="email"
        placeholder="you@example.com"
        class="input"
      />
    </div>

    <div class="row">
      <div class="field">
        <label class="mono field__label" for="rem-time">Send at</label>
        <input id="rem-time" v-model="profile.sendAt" type="time" class="input" />
      </div>
      <div class="field">
        <label class="mono field__label" for="rem-tz">Timezone</label>
        <select id="rem-tz" v-model="profile.timezone" class="input">
          <option v-for="z in zones" :key="z.value" :value="z.value">
            {{ z.label }}
          </option>
        </select>
      </div>
    </div>

    <p class="tznote">
      {{ zoneNote }}
      <button
        v-if="profile.timezone !== detectZone()"
        type="button"
        class="tznote__fix"
        @click="useDeviceZone"
      >
        Use this device's timezone
      </button>
    </p>

    <fieldset class="field">
      <legend class="mono field__label">How often</legend>
      <div class="cadence">
        <label v-for="c in CADENCES" :key="c.value" class="cad" :class="{ 'cad--on': profile.cadence === c.value }">
          <input
            v-model="profile.cadence"
            type="radio"
            :value="c.value"
            name="cadence"
            class="cad__input"
          />
          <span class="cad__label">{{ c.label }}</span>
          <span class="cad__note">{{ c.note }}</span>
        </label>
      </div>
    </fieldset>

    <div class="opt__actions">
      <button
        type="button"
        class="btn btn--primary"
        :disabled="!emailLooksValid || busy"
        @click="subscribe"
      >
        {{ busy ? "Sending…" : "Send me a confirmation link" }}
      </button>
      <button type="button" class="mono opt__off" :disabled="!emailLooksValid || busy" @click="unsubscribe">
        Turn reminders off
      </button>
    </div>

    <p v-if="result" class="note" :class="result.ok ? 'note--ok' : 'note--bad'">
      {{ result.message }}
    </p>
    <p v-else class="note note--quiet">
      Nothing is subscribed until you click the link in the confirmation email.
    </p>
  </section>
</template>

<style scoped>
.opt {
  padding: 26px 26px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: stretch;
}
.opt__kicker {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--color-accent-700);
}
.opt__title {
  font-size: clamp(20px, 2.4vw, 25px);
}
.opt__lede {
  font-size: 14.5px;
  line-height: 1.55;
  color: var(--color-neutral-800);
  max-width: 56ch;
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
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 14px;
}

.tznote {
  margin-top: -6px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--color-neutral-700);
}
.tznote__fix {
  margin-left: 6px;
  font-size: 12.5px;
  color: var(--color-accent-700);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.tznote__fix:hover {
  color: var(--color-accent);
}

/* Native select needs the arrow room and the same chrome as the text inputs. */
select.input {
  appearance: none;
  padding-right: 34px;
  background-image: linear-gradient(45deg, transparent 50%, currentColor 50%),
    linear-gradient(135deg, currentColor 50%, transparent 50%);
  background-position: calc(100% - 18px) calc(50% + 2px), calc(100% - 13px) calc(50% + 2px);
  background-size: 5px 5px, 5px 5px;
  background-repeat: no-repeat;
  cursor: pointer;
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

.cadence {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.cad {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 11px 12px;
  background: var(--paper);
  border: var(--rule) solid var(--color-neutral-400);
  border-radius: var(--radius-md);
  cursor: pointer;
}
.cad--on {
  border-color: var(--color-accent);
  background: var(--color-accent-100);
}
.cad__input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.cad:focus-within {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}
.cad__label {
  font-weight: 600;
  font-size: 14px;
}
.cad__note {
  font-size: 11.5px;
  color: var(--color-neutral-700);
}

.opt__actions {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-top: 4px;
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
  background: var(--color-accent);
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
.opt__off {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--color-neutral-700);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.opt__off:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.note {
  font-size: 13px;
  line-height: 1.5;
}
.note--quiet {
  color: var(--color-neutral-600);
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
@media (max-width: 640px) {
  .row,
  .cadence {
    grid-template-columns: 1fr;
  }
}
</style>
