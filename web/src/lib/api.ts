/**
 * Client for the small API service in `/api`. Everything here is best-effort:
 * the roadmap itself never needs the network, so a failure returns a message to
 * show rather than throwing into the page.
 *
 * Base URL comes from VITE_API_BASE. In dev it is empty and Vite proxies /api
 * to localhost:8787; in production it points at the Railway service.
 */

const BASE = import.meta.env.VITE_API_BASE ?? "";

export interface ApiResult<T = unknown> {
  ok: boolean;
  message: string;
  data?: T;
}

async function post<T>(path: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    let payload: { message?: string; error?: string; data?: T } = {};
    try {
      payload = await res.json();
    } catch {
      /* an empty or non-JSON body is handled by the status check below */
    }

    if (!res.ok) {
      return {
        ok: false,
        message:
          payload.error ??
          (res.status === 429
            ? "Too many attempts just now — try again in a few minutes."
            : "That didn't go through. Try again in a moment.")
      };
    }
    return { ok: true, message: payload.message ?? "Done.", data: payload.data };
  } catch {
    return {
      ok: false,
      message: "Couldn't reach the server. Your progress is saved locally either way."
    };
  }
}

export interface SubscribeInput {
  email: string;
  displayName?: string;
  timezone: string;
  sendAt: string;
  cadence: "daily" | "weekdays" | "weekly";
}

/** Starts double opt-in. The server sends a confirmation mail; nothing is live
 *  until the link in it is clicked. */
export function subscribeReminders(input: SubscribeInput): Promise<ApiResult> {
  return post("/api/reminders/subscribe", input);
}

export function unsubscribeReminders(email: string): Promise<ApiResult> {
  return post("/api/reminders/unsubscribe-request", { email });
}

export interface ArtworkInput {
  email: string;
  artistName: string;
  title: string;
  /** Where the image lives — the submitter hosts it; we never take an upload. */
  imageUrl: string;
  description?: string;
  /** Which roadmap domain it came out of, if any. */
  domainSlug?: string;
  /** Explicit, recorded, and required. */
  licence: "cc0" | "cc-by" | "permission-site-only";
  confirmsOwnWork: boolean;
}

export function submitArtwork(input: ArtworkInput): Promise<ApiResult> {
  return post("/api/artwork/submit", input);
}

/**
 * Tells the server the user practised today, so the reminder job can skip them.
 *
 * Fire-and-forget by design: it is called from a progress tick, and a tick must
 * never wait on the network or fail because of it. If the call is lost the only
 * consequence is one unnecessary reminder.
 */
export function sendHeartbeat(email: string, day: string, streak: number): void {
  if (!email) return;
  void post("/api/reminders/heartbeat", { email, day, streak });
}
