import { query, pool, type SubscriberRow } from "../db.js";
import { send } from "../email/send.js";
import { reminderEmail } from "../email/templates.js";

/**
 * The daily reminder sweep.
 *
 * Intended to run every 15 minutes rather than once a day. Subscribers pick a
 * local send time and live in any timezone, so "once a day" would either fire at
 * the wrong hour for most of them or require one cron per zone. A frequent sweep
 * that asks "is it past their time, in their zone, and have they been sent
 * today?" handles every zone with one schedule.
 *
 * Idempotent by `last_sent_day`: running it twice in the same local day sends
 * nothing the second time, so a retry or an overlapping run is harmless.
 */

interface LocalNow {
  day: string;
  minutes: number;
  weekday: number;
}

/**
 * Current local day, minute-of-day and weekday for a zone.
 *
 * Uses formatToParts rather than string parsing: toLocaleString output varies by
 * ICU version and locale, and a reminder system that silently misreads the hour
 * is worse than one that throws.
 */
function localNow(timeZone: string, at: Date = new Date()): LocalNow | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      weekday: "short"
    }).formatToParts(at);

    const get = (t: string): string => parts.find((p) => p.type === t)?.value ?? "";

    const year = get("year");
    const month = get("month");
    const day = get("day");
    const hour = Number(get("hour"));
    const minute = Number(get("minute"));
    if (!year || !month || !day || !Number.isFinite(hour)) return null;

    const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const weekday = names.indexOf(get("weekday"));

    return {
      day: `${year}-${month}-${day}`,
      minutes: hour * 60 + minute,
      weekday: weekday >= 0 ? weekday : 0
    };
  } catch {
    return null;
  }
}

function parseSendAt(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 19) * 60 + (m ?? 0);
}

function cadenceAllows(cadence: SubscriberRow["cadence"], weekday: number): boolean {
  if (cadence === "daily") return true;
  if (cadence === "weekdays") return weekday >= 1 && weekday <= 5;
  return weekday === 0; // weekly → Sunday
}

/**
 * How late a send may fire after its target time. A sweep that missed a window
 * (deploy, outage) should still deliver shortly after — but a reminder that
 * turns up six hours late is noise, so it is dropped instead.
 */
const GRACE_MINUTES = 90;

export interface SweepResult {
  considered: number;
  sent: number;
  skippedPractised: number;
  failed: number;
}

export async function sweep(now: Date = new Date()): Promise<SweepResult> {
  const rows = await query<SubscriberRow>(
    `SELECT * FROM subscriber
      WHERE confirmed_at IS NOT NULL
        AND unsubscribed_at IS NULL`
  );

  const result: SweepResult = {
    considered: rows.length,
    sent: 0,
    skippedPractised: 0,
    failed: 0
  };

  for (const row of rows) {
    const local = localNow(row.timezone, now);
    if (!local) {
      console.warn(`subscriber ${row.id}: unusable timezone "${row.timezone}", skipped`);
      continue;
    }

    if (row.last_sent_day === local.day) continue;
    if (!cadenceAllows(row.cadence, local.weekday)) continue;

    const target = parseSendAt(row.send_at);
    const late = local.minutes - target;
    if (late < 0 || late > GRACE_MINUTES) continue;

    // The whole promise of the feature: no email on a day they already worked.
    if (row.last_practice_day === local.day) {
      result.skippedPractised++;
      // Still stamp the day, so a later sweep does not reconsider them once the
      // clock passes their window.
      await query(`UPDATE subscriber SET last_sent_day = $2 WHERE id = $1`, [
        row.id,
        local.day
      ]);
      continue;
    }

    const mail = reminderEmail(row.email, row.display_name, row.last_known_streak);
    const ok = await send({ to: row.email, ...mail, unsubscribeFor: row.email });

    if (ok) {
      result.sent++;
      // Stamped only on success, so a transient Resend failure is retried by the
      // next sweep instead of being silently swallowed for the day.
      await query(`UPDATE subscriber SET last_sent_day = $2 WHERE id = $1`, [
        row.id,
        local.day
      ]);
    } else {
      result.failed++;
    }
  }

  return result;
}

/** CLI entry: `npm run send-reminders`. Also usable as a Railway cron command. */
const isDirect = process.argv[1]?.includes("send-reminders");
if (isDirect) {
  try {
    const r = await sweep();
    console.log(
      `sweep — considered ${r.considered}, sent ${r.sent}, ` +
        `skipped (already practised) ${r.skippedPractised}, failed ${r.failed}`
    );
  } catch (err) {
    console.error("sweep failed:", err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
