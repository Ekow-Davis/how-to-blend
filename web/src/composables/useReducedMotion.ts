import { ref, onMounted, onUnmounted } from "vue";

/**
 * SPEC §15: reduce disables all decorative animation and bypasses signature
 * effects entirely — a full skip to the static state, never a reduced version.
 *
 * Read once synchronously so the first render is already correct; the listener
 * only handles a user changing the setting mid-session.
 */
const QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia(QUERY).matches
    : false;
}

/** SPEC §5: respect Save-Data — skip 3D, serve the fallback. */
export function prefersSaveData(): boolean {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return conn?.saveData === true;
}

export function useReducedMotion() {
  const reduced = ref(prefersReducedMotion());
  let mq: MediaQueryList | null = null;
  const onChange = (e: MediaQueryListEvent): void => {
    reduced.value = e.matches;
  };

  onMounted(() => {
    if (!window.matchMedia) return;
    mq = window.matchMedia(QUERY);
    mq.addEventListener("change", onChange);
  });
  onUnmounted(() => mq?.removeEventListener("change", onChange));

  return { reduced };
}
