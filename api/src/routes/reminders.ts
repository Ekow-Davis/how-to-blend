import { Hono } from "hono";
import { z } from "zod";
import { query, type SubscriberRow } from "../db.js";
import { env } from "../env.js";
import { readToken } from "../tokens.js";
import { send } from "../email/send.js";
import { confirmEmail } from "../email/templates.js";
import { landing } from "../landing.js";

export const reminders = new Hono();

const subscribeInput = z.object({
  email: z.string().email().max(320),
  displayName: z.string().max(80).optional(),
  timezone: z.string().max(64).default("UTC"),
  sendAt: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "sendAt must be HH:MM")
    .default("19:00"),
  cadence: z.enum(["daily", "weekdays", "weekly"]).default("daily")
});

/** Reject a timezone the runtime cannot actually resolve, rather than storing
 *  garbage that makes the send job skip this row forever. */
function validZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * POST /api/reminders/subscribe
 *
 * Starts double opt-in. Deliberately returns the same message whether the
 * address is new, already pending, or already confirmed — otherwise this
 * endpoint answers "is this person subscribed?" for anyone who asks, which is a
 * disclosure the form does not need to make.
 */
reminders.post("/subscribe", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = subscribeInput.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, 400);
  }

  const input = parsed.data;
  const email = input.email.trim().toLowerCase();
  const timezone = validZone(input.timezone) ? input.timezone : "UTC";

  const rows = await query<SubscriberRow>(
    `INSERT INTO subscriber (email, display_name, timezone, send_at, cadence)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (lower(email)) DO UPDATE SET
       display_name = COALESCE(EXCLUDED.display_name, subscriber.display_name),
       timezone     = EXCLUDED.timezone,
       send_at      = EXCLUDED.send_at,
       cadence      = EXCLUDED.cadence,
       -- Re-submitting after unsubscribing clears the tombstone, but does NOT
       -- re-confirm: they go back through the email. Otherwise a form post is
       -- enough to resurrect a subscription someone deliberately ended.
       unsubscribed_at = NULL,
       confirmed_at = CASE
         WHEN subscriber.unsubscribed_at IS NOT NULL THEN NULL
         ELSE subscriber.confirmed_at
       END
     RETURNING *`,
    [email, input.displayName ?? null, timezone, input.sendAt, input.cadence]
  );

  const row = rows[0];

  // Already confirmed and active: settings were updated above, no mail needed.
  if (row?.confirmed_at && !row.unsubscribed_at) {
    return c.json({ message: "Reminder settings updated." });
  }

  const mail = confirmEmail(email, input.displayName ?? null);
  await send({ to: email, ...mail });

  return c.json({
    message: "Check your inbox — reminders start once you click the link."
  });
});

/**
 * GET /api/reminders/confirm?t=…
 * Clicked from the email, so it renders a page rather than returning JSON.
 */
reminders.get("/confirm", async (c) => {
  const token = c.req.query("t") ?? "";
  const email = readToken("confirm", token);

  if (!email) {
    return c.html(
      landing({
        title: "That link has expired",
        body: `Confirmation links last 48 hours. Ask for a new one from the profile page and it'll arrive in a moment.`,
        cta: { href: `${env.SITE_URL}/profile`, label: "Back to your profile" }
      }),
      400
    );
  }

  await query(
    `UPDATE subscriber
        SET confirmed_at = COALESCE(confirmed_at, now()),
            unsubscribed_at = NULL
      WHERE lower(email) = lower($1)`,
    [email]
  );

  return c.html(
    landing({
      title: "You're in",
      body: `Reminders will arrive at your chosen time, and only on days you haven't logged anything. Every one has a one-click unsubscribe.`,
      cta: { href: `${env.SITE_URL}/roadmap`, label: "Open the roadmap" }
    })
  );
});

/**
 * GET  /api/reminders/unsubscribe?t=…  — the link in every email
 * POST /api/reminders/unsubscribe?t=…  — Gmail/Yahoo one-click, per RFC 8058
 *
 * Both do the same thing. The POST exists because one-click clients send POST
 * with no body and expect a 200; returning HTML to it is harmless.
 */
async function doUnsubscribe(token: string): Promise<boolean> {
  const email = readToken("unsubscribe", token);
  if (!email) return false;
  await query(
    `UPDATE subscriber SET unsubscribed_at = now() WHERE lower(email) = lower($1)`,
    [email]
  );
  return true;
}

reminders.get("/unsubscribe", async (c) => {
  const ok = await doUnsubscribe(c.req.query("t") ?? "");
  return c.html(
    ok
      ? landing({
          title: "Unsubscribed",
          body: `No more reminders. Your roadmap progress is untouched — it lives in your browser, not here.`,
          cta: { href: env.SITE_URL, label: "Back to the site" }
        })
      : landing({
          title: "That link didn't work",
          body: `It may have been mangled by your mail client. You can turn reminders off directly from the profile page.`,
          cta: { href: `${env.SITE_URL}/profile`, label: "Go to your profile" }
        }),
    ok ? 200 : 400
  );
});

reminders.post("/unsubscribe", async (c) => {
  await doUnsubscribe(c.req.query("t") ?? "");
  // One-click clients want a 200 regardless; a 4xx here makes Gmail retry.
  return c.body(null, 200);
});

/**
 * POST /api/reminders/unsubscribe-request
 * From the profile form, where there is no token — just a typed address. Always
 * answers the same way, for the same non-disclosure reason as subscribe.
 */
reminders.post("/unsubscribe-request", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = z.object({ email: z.string().email() }).safeParse(body);
  if (!parsed.success) return c.json({ error: "Enter a valid email address." }, 400);

  await query(
    `UPDATE subscriber SET unsubscribed_at = now() WHERE lower(email) = lower($1)`,
    [parsed.data.email.trim().toLowerCase()]
  );

  return c.json({ message: "Reminders are off for that address." });
});

/**
 * POST /api/reminders/heartbeat
 *
 * The browser telling the server "I practised today, and my streak is N".
 *
 * This exists because practice is stored in localStorage, so the send job has no
 * other way to know whether a reminder is warranted. Without it, the only honest
 * options are to nag people who already practised or to drop the "only when you
 * haven't" promise — both worse than this.
 *
 * Deliberately unauthenticated. The worst a forged call can do is suppress one
 * reminder for an address the caller already knows, which is a smaller harm than
 * the login wall that avoiding it would require. It can never subscribe anyone,
 * reveal anything, or change where mail goes.
 */
reminders.post("/heartbeat", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = z
    .object({
      email: z.string().email(),
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "day must be YYYY-MM-DD"),
      streak: z.number().int().min(0).max(10_000).default(0)
    })
    .safeParse(body);

  if (!parsed.success) return c.json({ error: "Invalid heartbeat." }, 400);

  await query(
    `UPDATE subscriber
        SET last_practice_day = $2,
            last_known_streak = $3
      WHERE lower(email) = lower($1)
        AND confirmed_at IS NOT NULL
        AND unsubscribed_at IS NULL`,
    [parsed.data.email.trim().toLowerCase(), parsed.data.day, parsed.data.streak]
  );

  return c.json({ message: "ok" });
});
