import { reactive, computed } from "vue";
import { DOMAINS, TOTAL_CHECKABLE } from "@/content/generated";
import { useStreak } from "@/composables/useStreak";

/**
 * V1 progress: localStorage only, no backend on the critical path (SPEC §16).
 * Keys are `{topicId}.l{lessonIndex}` for lessons and `{domainId}.t{taskIndex}`
 * for proof-ladder tasks — the same shape the V2 `progress` table stores, so the
 * one-time migration on first login is a straight copy.
 */

const STORAGE_KEY = "tdb.progress";

function read(): Record<string, true> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, true>) : {};
  } catch {
    return {};
  }
}

const done = reactive<Record<string, true>>(read());

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
  } catch {
    /* private browsing, quota — progress simply does not survive the session */
  }
}

export const lessonKey = (topicId: string, i: number): string => `${topicId}.l${i}`;
export const taskKey = (domainId: string, i: number): string => `${domainId}.t${i}`;

export function useProgress() {
  const { logPractice } = useStreak();

  const isDone = (key: string): boolean => done[key] === true;

  function toggle(key: string): void {
    const wasDone = done[key] === true;
    if (wasDone) delete done[key];
    else done[key] = true;
    persist();

    // Completing something is practice. Logging it separately would mean asking
    // people to record the same session twice, which is how practice logs stop
    // being kept. Unticking never removes the day — the work still happened.
    if (!wasDone) logPractice();
  }

  const doneCount = computed(() => Object.keys(done).length);
  const totalCount = TOTAL_CHECKABLE;
  const pct = computed(() =>
    totalCount === 0 ? 0 : Math.round((doneCount.value / totalCount) * 100)
  );

  /** Completion rolls up from leaves only — parents are never directly checkable. */
  function domainProgress(domainId: string): { done: number; total: number; pct: number } {
    const d = DOMAINS.find((x) => x.id === domainId);
    if (!d) return { done: 0, total: 0, pct: 0 };
    let total = 0;
    let n = 0;
    for (const t of d.topics) {
      t.lessons.forEach((_, i) => {
        total++;
        if (isDone(lessonKey(t.id, i))) n++;
      });
    }
    d.tasks.forEach((_, i) => {
      total++;
      if (isDone(taskKey(d.id, i))) n++;
    });
    return { done: n, total, pct: total ? Math.round((n / total) * 100) : 0 };
  }

  function topicStarted(topicId: string): boolean {
    const d = DOMAINS.find((x) => x.topics.some((t) => t.id === topicId));
    const t = d?.topics.find((x) => x.id === topicId);
    if (!t) return false;
    return t.lessons.some((_, i) => isDone(lessonKey(topicId, i)));
  }

  /** Hours remaining, excluding fully-completed topics. Feeds the pace readout. */
  const hoursRemaining = computed(() => {
    let remaining = 0;
    for (const d of DOMAINS) {
      for (const t of d.topics) {
        const complete = t.lessons.every((_, i) => isDone(lessonKey(t.id, i)));
        if (!complete) remaining += t.hours;
      }
    }
    return remaining;
  });

  return {
    done,
    isDone,
    toggle,
    doneCount,
    totalCount,
    pct,
    domainProgress,
    topicStarted,
    hoursRemaining
  };
}
