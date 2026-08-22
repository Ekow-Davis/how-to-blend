import { reactive, computed } from "vue";
import { sendHeartbeat } from "@/lib/api";

/**
 * Daily practice log and streak arithmetic.
 *
 * ── The timezone rule ──────────────────────────────────────────────────────
 * A practice day is a day in *the user's own local calendar*, not UTC. This is
 * the decision that is painful to change later, so it is stated once here and
 * everything else derives from it: days are stored as "YYYY-MM-DD" strings
 * produced from local time, never as timestamps. Someone practising at 23:40 in
 * Accra gets credit for that day, not the next one.
 *
 * The consequence to be aware of: if a user travels across the date line the
 * log follows their new local day. That is the correct behaviour for a habit
 * tracker — it should agree with the calendar on their wall.
 *
 * ── The rest-day rule ──────────────────────────────────────────────────────
 * A strict consecutive-day streak punishes one bad week by resetting months of
 * work, and a tracker that shames people stops being opened. So a single missed
 * day is forgiven once per six days of practice. Two missed days in a row
 * always breaks it — otherwise "streak" stops meaning anything.
 *
 * V1 is localStorage only, matching the progress store (docs/decisions.md §7).
 * The shape here is the shape the `practice_day` table will hold, so the
 * one-time migration on first login stays a straight copy.
 */

const STORAGE_KEY = "tdb.practice";
const REST_EARNED_EVERY = 6;

export interface PracticeState {
  /** Local-calendar day strings, "YYYY-MM-DD". Unordered on disk; sorted on read. */
  days: string[];
  /** Minutes logged per day, when the user gives a number. Optional throughout. */
  minutes: Record<string, number>;
}

function readState(): PracticeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { days: [], minutes: {} };
    const parsed = JSON.parse(raw) as Partial<PracticeState>;
    return {
      days: Array.isArray(parsed.days) ? parsed.days : [],
      minutes: parsed.minutes && typeof parsed.minutes === "object" ? parsed.minutes : {}
    };
  } catch {
    return { days: [], minutes: {} };
  }
}

const state = reactive<PracticeState>(readState());

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* private browsing or quota — the log simply does not survive the session */
  }
}

/** Local-calendar day key. Deliberately not toISOString(), which is UTC. */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Midday anchor, so DST transitions cannot shift a date across a boundary. */
function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function daysBetween(a: string, b: string): number {
  const ms = fromKey(b).getTime() - fromKey(a).getTime();
  return Math.round(ms / 86_400_000);
}

export function shiftDay(key: string, delta: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + delta);
  return dayKey(d);
}

/**
 * Walk the log forwards, maintaining the current run.
 *
 * Forwards, not backwards — walking back from today meant that when the loop
 * reached a one-day gap it had not yet counted the days *preceding* the gap, so
 * the rest-day allowance was always zero and never actually fired. The days that
 * earn a rest come earlier in the calendar, so they have to come earlier in the
 * iteration too.
 *
 * `earned` is the number of consecutive days practised since the last rest was
 * spent. Six of them buys one missed day. Two missed days in a row always
 * restarts the run, whatever the balance.
 *
 * Returns the longest run seen as well, so both figures come from one pass
 * rather than re-running this over every prefix of the log.
 */
function computeStreak(
  sorted: string[],
  today: string
): { length: number; rested: number; longest: number } {
  if (sorted.length === 0) return { length: 0, rested: 0, longest: 0 };

  let length = 1;
  let rested = 0;
  let earned = 1;
  let longest = 1;

  for (let i = 1; i < sorted.length; i++) {
    const gap = daysBetween(sorted[i - 1], sorted[i]);
    if (gap === 1) {
      length++;
      earned++;
    } else if (gap === 2 && earned >= REST_EARNED_EVERY) {
      length++;
      rested++;
      earned = 0;
    } else {
      length = 1;
      rested = 0;
      earned = 1;
    }
    if (length > longest) longest = length;
  }

  // The run above is only *current* if the last logged day is recent enough.
  // Today unlogged is fine; yesterday unlogged is the rest day being spent in
  // real time. Two clear days without a log ends it regardless of balance.
  const last = sorted[sorted.length - 1];
  const sinceLast = daysBetween(last, today);
  if (sinceLast > 2) return { length: 0, rested: 0, longest };
  if (sinceLast === 2 && earned < REST_EARNED_EVERY) {
    return { length: 0, rested: 0, longest };
  }

  return { length, rested, longest };
}

/**
 * The subscriber address, read straight from the profile store rather than
 * through useProfile — importing the composable here would make progress depend
 * on profile and profile depend on progress. Only a confirmed subscription
 * produces an address; an unconfirmed one has nothing to suppress.
 */
function readSubscriberEmail(): string | null {
  try {
    const raw = localStorage.getItem("tdb.profile");
    if (!raw) return null;
    const p = JSON.parse(raw) as { email?: string; subscribed?: boolean };
    return p.subscribed && p.email ? p.email : null;
  } catch {
    return null;
  }
}

export function useStreak() {
  const sortedDays = computed(() => [...new Set(state.days)].sort());

  const today = computed(() => dayKey());
  const practisedToday = computed(() => sortedDays.value.includes(today.value));

  const streak = computed(() => computeStreak(sortedDays.value, today.value));
  const currentStreak = computed(() => streak.value.length);
  const restDaysUsed = computed(() => streak.value.rested);

  /** Longest run ever recorded, under the same rest-day rule. */
  const longestStreak = computed(() => streak.value.longest);

  const totalDays = computed(() => sortedDays.value.length);

  const totalMinutes = computed(() =>
    Object.values(state.minutes).reduce((n, m) => n + m, 0)
  );

  /** True when the streak is alive but today is still unlogged — the nudge state. */
  const atRisk = computed(() => currentStreak.value > 0 && !practisedToday.value);

  /**
   * Record practice for a day. Called explicitly from the profile, and
   * automatically whenever a lesson or task is ticked — finishing a lesson *is*
   * practice, and making people log it twice is how logs stop being kept.
   */
  function logPractice(minutes?: number, key: string = dayKey()): void {
    const isNewDay = !state.days.includes(key);
    if (isNewDay) state.days.push(key);
    if (typeof minutes === "number" && minutes > 0) {
      state.minutes[key] = (state.minutes[key] ?? 0) + minutes;
    }
    persist();

    // Only on the first log of a day, and only for a confirmed subscriber —
    // there is nothing for the server to skip otherwise, and a heartbeat per
    // ticked lesson would be a request per checkbox.
    if (isNewDay && key === dayKey()) {
      const sub = readSubscriberEmail();
      if (sub) sendHeartbeat(sub, key, computeStreak([...new Set(state.days)].sort(), key).length);
    }
  }

  function unlogPractice(key: string): void {
    const i = state.days.indexOf(key);
    if (i >= 0) state.days.splice(i, 1);
    delete state.minutes[key];
    persist();
  }

  /** The last `n` local days, oldest first — the calendar strip's data. */
  function recentDays(n: number): { key: string; practised: boolean; minutes: number }[] {
    const out: { key: string; practised: boolean; minutes: number }[] = [];
    const set = new Set(sortedDays.value);
    for (let i = n - 1; i >= 0; i--) {
      const key = shiftDay(today.value, -i);
      out.push({ key, practised: set.has(key), minutes: state.minutes[key] ?? 0 });
    }
    return out;
  }

  return {
    state,
    sortedDays,
    today,
    practisedToday,
    currentStreak,
    longestStreak,
    restDaysUsed,
    totalDays,
    totalMinutes,
    atRisk,
    logPractice,
    unlogPractice,
    recentDays
  };
}
