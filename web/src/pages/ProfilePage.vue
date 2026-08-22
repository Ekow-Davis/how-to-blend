<script setup lang="ts">
/**
 * The profile. Everything personal lives here: who you are, what you have done,
 * whether you practised today, and the two things that reach outside the browser
 * — reminder emails and artwork submissions.
 *
 * No account. V1 identity is local (see useProfile), so this page works offline
 * and on a first visit without a sign-up wall in front of the roadmap.
 */
import { computed, ref } from "vue";
import { useProfile } from "@/composables/useProfile";
import { useStreak } from "@/composables/useStreak";
import { useProgress } from "@/composables/useProgress";
import StreakCalendar from "@/components/profile/StreakCalendar.vue";
import ReminderOptIn from "@/components/profile/ReminderOptIn.vue";
import ArtworkSubmit from "@/components/profile/ArtworkSubmit.vue";
import { TOTAL_CHECKABLE } from "@/content/generated";

const { profile, greeting, dailyMinutes } = useProfile();
const {
  currentStreak,
  longestStreak,
  totalDays,
  totalMinutes,
  practisedToday,
  restDaysUsed,
  logPractice
} = useStreak();
const { doneCount, pct, hoursRemaining } = useProgress();

const minutesToLog = ref<number | null>(null);

function logNow(): void {
  logPractice(minutesToLog.value ?? undefined);
  minutesToLog.value = null;
}

/** Weeks left at their stated pace. Rounded up — a partial week is still a week. */
const weeksLeft = computed(() =>
  profile.weeklyHours > 0 ? Math.ceil(hoursRemaining.value / profile.weeklyHours) : 0
);

const streakLine = computed(() => {
  if (currentStreak.value === 0) return "No streak running. One logged day starts one.";
  if (practisedToday.value) {
    return `${currentStreak.value} day${currentStreak.value === 1 ? "" : "s"} — today is logged.`;
  }
  return `${currentStreak.value} day${currentStreak.value === 1 ? "" : "s"} — today isn't logged yet.`;
});
</script>

<template>
  <div>
    <section class="head pad">
      <div class="mono head__kicker">Your profile</div>
      <h1 class="head__title">
        Hello, <span class="marked">{{ greeting }}</span>
      </h1>
      <div class="field head__name">
        <label class="mono field__label" for="p-name">What should the site call you?</label>
        <input
          id="p-name"
          v-model="profile.displayName"
          type="text"
          class="input"
          placeholder="Your name"
        />
      </div>
    </section>

    <hr class="rule" />

    <!-- streak -->
    <section class="streak pad">
      <div class="streak__head">
        <div>
          <div class="mono streak__kicker">Daily practice</div>
          <h2 class="streak__count">
            {{ currentStreak }}<span class="streak__unit">day{{ currentStreak === 1 ? "" : "s" }}</span>
          </h2>
          <p class="streak__line">{{ streakLine }}</p>
          <p v-if="restDaysUsed > 0" class="annot streak__rest">
            {{ restDaysUsed }} rest day{{ restDaysUsed === 1 ? "" : "s" }} used — still counts
          </p>
        </div>

        <div class="logger sheet-card">
          <div class="mono logger__kicker">Log today</div>
          <p v-if="practisedToday" class="logger__done">
            Today is already logged. Ticking anything on the roadmap logs it for you.
          </p>
          <template v-else>
            <p class="logger__note">
              Minutes are optional — the day counts either way.
            </p>
            <div class="logger__row">
              <input
                v-model.number="minutesToLog"
                type="number"
                min="1"
                max="600"
                placeholder="mins"
                class="input input--small"
                aria-label="Minutes practised today"
              />
              <button type="button" class="btn" @click="logNow">Log practice</button>
            </div>
          </template>
        </div>
      </div>

      <StreakCalendar :days="70" />

      <div class="tally">
        <div class="tally__cell">
          <div class="mono tally__label">Longest run</div>
          <div class="tally__value">{{ longestStreak }}</div>
        </div>
        <div class="tally__cell">
          <div class="mono tally__label">Days practised</div>
          <div class="tally__value">{{ totalDays }}</div>
        </div>
        <div class="tally__cell">
          <div class="mono tally__label">Minutes logged</div>
          <div class="tally__value">{{ totalMinutes }}</div>
        </div>
        <div class="tally__cell">
          <div class="mono tally__label">Roadmap done</div>
          <div class="tally__value">{{ pct }}<span class="tally__pct">%</span></div>
        </div>
      </div>

      <p class="tally__foot">
        {{ doneCount }} of {{ TOTAL_CHECKABLE }} items ticked · about
        {{ hoursRemaining }} hours left
        <template v-if="weeksLeft > 0">
          · roughly {{ weeksLeft }} week{{ weeksLeft === 1 ? "" : "s" }} at
          {{ profile.weeklyHours }}h a week
        </template>
      </p>

      <div class="field pace">
        <label class="mono field__label" for="p-hours">Hours a week you can give it</label>
        <input
          id="p-hours"
          v-model.number="profile.weeklyHours"
          type="number"
          min="1"
          max="60"
          class="input input--small"
        />
        <span class="pace__note">≈ {{ dailyMinutes }} minutes a day</span>
      </div>
    </section>

    <hr class="rule" />

    <!-- outward-facing: the two things that leave the browser -->
    <section class="cards pad">
      <ReminderOptIn />
      <ArtworkSubmit />
    </section>
  </div>
</template>

<style scoped>
.head {
  padding-top: 56px;
  padding-bottom: 34px;
}
.head__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-neutral-700);
  margin-bottom: 12px;
}
.head__title {
  font-size: clamp(32px, 5vw, 52px);
  letter-spacing: -0.03em;
  margin-bottom: 22px;
}
.head__name {
  max-width: 380px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.field__label {
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-700);
}
.input {
  font: inherit;
  font-size: 15px;
  padding: 10px 12px;
  background: var(--paper-light);
  color: var(--ink);
  border: var(--rule) solid var(--color-neutral-400);
  border-radius: var(--radius-md);
  width: 100%;
}
.input--small {
  width: 104px;
}
.input:focus-visible {
  border-color: var(--color-accent);
  outline: 2px solid var(--color-accent);
  outline-offset: 1px;
}

.streak {
  padding-top: 44px;
  padding-bottom: 48px;
}
.streak__head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 340px);
  gap: 36px;
  align-items: start;
  margin-bottom: 30px;
}
.streak__kicker {
  font-size: 11px;
  letter-spacing: 0.2em;
  color: var(--color-accent-700);
  margin-bottom: 10px;
}
.streak__count {
  font-size: clamp(56px, 9vw, 96px);
  line-height: 0.92;
  letter-spacing: -0.05em;
  color: var(--color-accent);
}
.streak__unit {
  font-family: var(--font-body);
  font-size: 19px;
  font-weight: 600;
  letter-spacing: 0;
  color: var(--ink);
  margin-left: 12px;
}
.streak__line {
  font-size: 15px;
  margin-top: 12px;
  color: var(--color-neutral-900);
}
.streak__rest {
  font-size: 19px;
  margin-top: 8px;
}

.logger {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transform: rotate(var(--tilt-b));
}
.logger__kicker {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--color-neutral-700);
}
.logger__note,
.logger__done {
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--color-neutral-800);
}
.logger__row {
  display: flex;
  gap: 10px;
  align-items: center;
}
.btn {
  display: inline-flex;
  align-items: center;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 14px;
  padding: 11px 18px;
  border: var(--rule-hand) solid var(--ink);
  border-radius: var(--radius-card);
  background: var(--color-accent);
  color: var(--paper-light);
  box-shadow: var(--lift-1);
  transition: transform 150ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
}
.btn:hover {
  transform: translate(-1px, -2px);
}

.tally {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0;
  margin-top: 34px;
  border-top: var(--rule) solid var(--color-divider);
}
.tally__cell {
  padding: 18px 24px 18px 0;
  border-right: var(--rule) solid var(--color-divider);
}
.tally__cell:last-child {
  border-right: 0;
}
.tally__label {
  font-size: 10px;
  letter-spacing: 0.16em;
  color: var(--color-neutral-700);
}
.tally__value {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: clamp(26px, 3.4vw, 36px);
  letter-spacing: -0.03em;
  margin-top: 5px;
}
.tally__pct {
  font-size: 18px;
  color: var(--color-neutral-600);
}
.tally__foot {
  font-size: 13.5px;
  color: var(--color-neutral-700);
  margin-top: 16px;
}

.pace {
  flex-direction: row;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 26px;
}
.pace__note {
  font-size: 13px;
  color: var(--color-neutral-700);
}

.cards {
  padding-top: 46px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
  align-items: start;
}

@media (prefers-reduced-motion: reduce) {
  .btn:hover {
    transform: none;
  }
}
@media (max-width: 1080px) {
  .cards {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 860px) {
  .streak__head {
    grid-template-columns: 1fr;
  }
  .logger {
    transform: none;
  }
  .tally {
    grid-template-columns: 1fr 1fr;
  }
  .tally__cell:nth-child(2n) {
    border-right: 0;
  }
}
</style>
