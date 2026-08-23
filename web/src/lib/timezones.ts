/**
 * Timezone choices for the reminder form.
 *
 * Typing an IANA name into a text field is a bad ask: almost nobody knows
 * whether they want `Africa/Accra` or `Africa/Abidjan`, and a typo silently
 * sends the server a zone it cannot resolve. A picker labelled with the actual
 * GMT offset — "GMT+0 · Accra, Abidjan, Lagos" — is something a person can
 * answer from what their clock says.
 *
 * Offsets are computed live rather than hardcoded, because roughly half of
 * these observe daylight saving and a table baked at build time would be wrong
 * for months of the year.
 */

export interface ZoneOption {
  /** The IANA identifier actually stored and sent to the server. */
  value: string;
  /** What the user reads: "GMT+1 · Lagos, Algiers". */
  label: string;
  /** Minutes ahead of UTC right now, for sorting. */
  offsetMinutes: number;
}

/**
 * A deliberately short list. The full IANA database is nearly 600 entries, which
 * is worse to scan than it is complete — these cover the populated offsets, and
 * anything unusual is still reachable because the detected zone is added below
 * even when it is not in this list.
 */
const ZONES: [zone: string, cities: string][] = [
  ["Pacific/Midway", "Midway, Pago Pago"],
  ["Pacific/Honolulu", "Honolulu"],
  ["America/Anchorage", "Anchorage"],
  ["America/Los_Angeles", "Los Angeles, Vancouver"],
  ["America/Denver", "Denver, Calgary"],
  ["America/Mexico_City", "Mexico City"],
  ["America/Chicago", "Chicago, Winnipeg"],
  ["America/Bogota", "Bogotá, Lima"],
  ["America/New_York", "New York, Toronto"],
  ["America/Halifax", "Halifax"],
  ["America/Sao_Paulo", "São Paulo"],
  ["America/Argentina/Buenos_Aires", "Buenos Aires"],
  ["Atlantic/Cape_Verde", "Praia"],
  ["UTC", "Coordinated Universal Time"],
  ["Africa/Accra", "Accra, Abidjan"],
  ["Africa/Lagos", "Lagos, Kinshasa"],
  ["Europe/London", "London, Dublin, Lisbon"],
  ["Africa/Casablanca", "Casablanca"],
  ["Europe/Paris", "Paris, Berlin, Madrid"],
  ["Africa/Johannesburg", "Johannesburg, Harare"],
  ["Africa/Cairo", "Cairo"],
  ["Europe/Athens", "Athens, Helsinki, Kyiv"],
  ["Africa/Nairobi", "Nairobi, Addis Ababa"],
  ["Europe/Moscow", "Moscow, Istanbul"],
  ["Asia/Dubai", "Dubai, Baku"],
  ["Asia/Karachi", "Karachi, Tashkent"],
  ["Asia/Kolkata", "Mumbai, Delhi, Colombo"],
  ["Asia/Kathmandu", "Kathmandu"],
  ["Asia/Dhaka", "Dhaka, Almaty"],
  ["Asia/Yangon", "Yangon"],
  ["Asia/Bangkok", "Bangkok, Jakarta, Hanoi"],
  ["Asia/Shanghai", "Beijing, Singapore, Perth"],
  ["Asia/Tokyo", "Tokyo, Seoul"],
  ["Australia/Adelaide", "Adelaide, Darwin"],
  ["Australia/Sydney", "Sydney, Brisbane"],
  ["Pacific/Auckland", "Auckland, Fiji"],
  ["Pacific/Apia", "Apia, Tongatapu"]
];

/**
 * Minutes ahead of UTC for a zone, right now.
 *
 * Uses `formatToParts` with the `longOffset` style rather than arithmetic on two
 * Date objects — the arithmetic version is off by an hour on the days either
 * side of a daylight-saving transition, which is exactly when a reminder
 * arriving at the wrong time would be noticed.
 */
export function offsetMinutes(timeZone: string, at: Date = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "longOffset"
    }).formatToParts(at);
    const name = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    // "GMT+05:30", "GMT-08:00", or bare "GMT" for UTC itself.
    const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
    if (!m) return 0;
    const sign = m[1] === "-" ? -1 : 1;
    return sign * (Number(m[2]) * 60 + Number(m[3]));
  } catch {
    return 0;
  }
}

/** "GMT+5:30", "GMT-8", "GMT+0" — the shape people recognise from a clock app. */
export function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `GMT${sign}${h}` : `GMT${sign}${h}:${String(m).padStart(2, "0")}`;
}

/** The browser's own guess, used as the default selection. */
export function detectZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/**
 * The picker's options, sorted west to east and labelled with live offsets.
 *
 * `include` is the user's currently stored zone. If it is not one of the listed
 * ones it gets appended rather than dropped — otherwise opening the form would
 * silently reassign someone in an unlisted zone to whatever happened to be
 * first, and their reminders would start arriving at the wrong hour.
 */
export function zoneOptions(include?: string): ZoneOption[] {
  const now = new Date();
  const seen = new Set<string>();
  const out: ZoneOption[] = [];

  for (const [value, cities] of ZONES) {
    if (seen.has(value)) continue;
    seen.add(value);
    const off = offsetMinutes(value, now);
    out.push({ value, offsetMinutes: off, label: `${formatOffset(off)} · ${cities}` });
  }

  if (include && !seen.has(include)) {
    const off = offsetMinutes(include, now);
    out.push({
      value: include,
      offsetMinutes: off,
      label: `${formatOffset(off)} · ${include.replace(/_/g, " ")}`
    });
  }

  return out.sort((a, b) => a.offsetMinutes - b.offsetMinutes);
}
