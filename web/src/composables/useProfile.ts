import { reactive, computed, watch } from "vue";

/**
 * The profile. V1 has no accounts — this is local identity: a display name, a
 * timezone, and the reminder preferences the email service needs.
 *
 * The email address is deliberately NOT the identity. It is stored here only so
 * the form can prefill, and the server holds its own copy keyed by a token it
 * issues on confirmation. That keeps unsubscribing a server-side fact rather
 * than something that breaks when localStorage is cleared.
 */

const STORAGE_KEY = "tdb.profile";

export type ReminderCadence = "daily" | "weekdays" | "weekly";

export interface Profile {
  displayName: string;
  /** IANA zone, detected on first run. Reminder send times are computed in it. */
  timezone: string;
  /** Local 24h time the reminder should arrive, "HH:MM". */
  sendAt: string;
  cadence: ReminderCadence;
  /** Last address the user typed. Not proof of subscription — the server decides. */
  email: string;
  /** Set once the server confirms a double opt-in. Cleared on unsubscribe. */
  subscribed: boolean;
  /** Their goal, in hours a week. Feeds the pace readout. */
  weeklyHours: number;
}

function detectZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function read(): Profile {
  const base: Profile = {
    displayName: "",
    timezone: detectZone(),
    sendAt: "19:00",
    cadence: "daily",
    email: "",
    subscribed: false,
    weeklyHours: 12
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    return { ...base, ...(JSON.parse(raw) as Partial<Profile>) };
  } catch {
    return base;
  }
}

const profile = reactive<Profile>(read());

watch(
  profile,
  () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      /* nothing to do — preferences just do not persist */
    }
  },
  { deep: true }
);

export function useProfile() {
  const greeting = computed(() =>
    profile.displayName.trim() ? profile.displayName.trim() : "you"
  );

  /** Weekly target in hours → a rough daily minutes figure for the nudge copy. */
  const dailyMinutes = computed(() => Math.round((profile.weeklyHours * 60) / 7));

  function reset(): void {
    Object.assign(profile, {
      displayName: "",
      timezone: detectZone(),
      sendAt: "19:00",
      cadence: "daily" as ReminderCadence,
      email: "",
      subscribed: false,
      weeklyHours: 12
    });
  }

  return { profile, greeting, dailyMinutes, reset };
}
